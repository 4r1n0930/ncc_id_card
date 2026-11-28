import { useState } from 'react';
import { getAccessCode, getCadet } from '../lib/db';
import { fromCadetRecord } from '../models/cadet';
import type { CadetRecord } from '../types/cadet';

export default function QrGenerator() {
  const [query, setQuery] = useState('');
  const [record, setRecord] = useState<CadetRecord | null>(null);
  const [qr, setQr] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const onSearch = async () => {
    const key = query.trim();
    if (!key) return;
    setLoading(true);
    setRecord(null);
    setQr('');
    setCode('');
    setMessage(null);
    try {
      const found = await getCadet(key);
      if (!found) {
        setMessage({ type: 'error', text: 'No cadet found for that regimental number.' });
        return;
      }
      setRecord(found);
      const accessCode = await getAccessCode(found.regimentalNumber);
      setCode(accessCode);
      const QRCode = (await import('qrcode')).default;
      setQr(await QRCode.toDataURL(accessCode, { margin: 1, width: 320 }));
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not generate the QR code.',
      });
    } finally {
      setLoading(false);
    }
  };

  const onDownload = async () => {
    if (!record || !code) return;
    setDownloading(true);
    try {
      const { downloadCadetQrPdf } = await import('../lib/qrPdf');
      await downloadCadetQrPdf(fromCadetRecord(record), code);
    } catch {
      setMessage({ type: 'error', text: 'Could not generate the PDF.' });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="card">
      <header className="header">
        <h1>Get QR Code</h1>
        <p>Search by regimental number to view or download a cadet's QR code.</p>
      </header>

      <div className="form">
        <div className="search-row">
          <div className="field">
            <label htmlFor="qr-search">Regimental Number</label>
            <input
              id="qr-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. MP2024SDIA3460188"
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={onSearch} disabled={!query.trim() || loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

        {record && (
          <div className="qr-result">
            {qr ? (
              <img src={qr} alt={`QR code for ${record.regimentalNumber}`} />
            ) : (
              <p className="hint">Generating QR...</p>
            )}
            <strong>{record.name}</strong>
            <span className="hint">{record.regimentalNumber}</span>
            <button type="button" className="btn btn-primary" onClick={onDownload} disabled={downloading}>
              {downloading ? 'Downloading...' : 'Download PDF'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
