import { useRef, useState, type ChangeEvent } from 'react';
import { getAccessCodes, seedCadets } from '../lib/db';
import { CSV_HEADERS, CSV_TEMPLATE, parseCadetCsv, type CsvParseError } from '../lib/csv';
import { checkFormPassword, isFormPasswordConfigured } from '../lib/formPassword';
import type { CadetModel } from '../models/cadet';

type MessageType = 'info' | 'success' | 'error';

export default function CsvImport({ onImported }: { onImported: () => void | Promise<void> }) {
  const [fileName, setFileName] = useState('');
  const [records, setRecords] = useState<CadetModel[]>([]);
  const [errors, setErrors] = useState<CsvParseError[]>([]);
  const [replace, setReplace] = useState(false);
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<MessageType>('info');
  const [seeding, setSeeding] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setRecords([]);
    setErrors([]);
    setMessage('');
    try {
      const parsed = parseCadetCsv(await file.text());
      setRecords(parsed.records);
      setErrors(parsed.errors);
      setMessage(
        `Parsed ${parsed.records.length} valid row(s)` +
          (parsed.errors.length > 0 ? `, ${parsed.errors.length} error(s)` : '') +
          '.',
      );
      setMessageType(parsed.errors.length > 0 ? 'error' : 'info');
    } catch {
      setMessage('Could not read the CSV file.');
      setMessageType('error');
    }
  };

  const onSeed = async () => {
    if (records.length === 0) return;
    if (!isFormPasswordConfigured()) {
      setMessage('Form password is not configured.');
      setMessageType('error');
      return;
    }
    if (!checkFormPassword(password)) {
      setMessage('Incorrect password.');
      setMessageType('error');
      return;
    }

    setSeeding(true);
    try {
      const cadets = records;
      const result = await seedCadets(cadets, replace);
      setRecords([]);
      setErrors([]);
      setFileName('');
      setPassword('');
      if (fileRef.current) fileRef.current.value = '';
      await onImported();
      try {
        const codes = await getAccessCodes(cadets.map((cadet) => cadet.regimentalNumber));
        const { downloadBulkQrPdf } = await import('../lib/qrPdf');
        await downloadBulkQrPdf(cadets, codes);
        setMessage(`Seeded: ${result.inserted} inserted, ${result.skipped} skipped. Encrypted QR PDF downloaded.`);
        setMessageType('success');
      } catch {
        setMessage(`Seeded: ${result.inserted} inserted, ${result.skipped} skipped. QR PDF could not be generated.`);
        setMessageType('success');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not seed the database.');
      setMessageType('error');
    } finally {
      setSeeding(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cadet-import-template.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="card">
      <header className="header">
        <h1>Import Cadets from CSV</h1>
        <p>Upload a CSV to seed the database and generate a QR PDF. Duplicate regimental numbers are skipped.</p>
      </header>

      <div className="form">
        <section className="section">
          <div className="grid">
            <div className="field full">
              <label htmlFor="csv-file">CSV file</label>
              <input ref={fileRef} id="csv-file" type="file" accept=".csv,text/csv" onChange={onFile} />
              {fileName && <div className="hint">Selected: {fileName}</div>}
            </div>
            <div className="field full">
              <label htmlFor="csv-password">Form Password *</label>
              <input
                id="csv-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="off"
                placeholder="Enter the form password"
              />
            </div>
            <div className="field full">
              <label className="checkbox">
                <input type="checkbox" checked={replace} onChange={(event) => setReplace(event.target.checked)} />
                Replace existing records
              </label>
            </div>
          </div>

          <div className="hint">Columns: {CSV_HEADERS.join(', ')}</div>

          {message && <div className={`alert alert-${messageType}`}>{message}</div>}

          {errors.length > 0 && (
            <ul className="error-list">
              {errors.slice(0, 8).map((error) => (
                <li key={`${error.row}-${error.message}`}>Row {error.row}: {error.message}</li>
              ))}
              {errors.length > 8 && <li>...and {errors.length - 8} more error(s).</li>}
            </ul>
          )}

          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={onSeed} disabled={records.length === 0 || seeding}>
              {seeding ? 'Generating...' : 'Generate bulk QR'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={downloadTemplate}>
              Download CSV Template
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
