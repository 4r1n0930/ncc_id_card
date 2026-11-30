import { useState } from 'react';
import { regimentalKey } from '../shared/cadet';
import { deleteCadet, updateCadet } from '../lib/db';
import { fromCadetRecord, type CadetModel } from '../models/cadet';
import type { CadetRecord } from '../types/cadet';

const FIELDS: { key: keyof CadetModel; label: string; full?: boolean; date?: boolean }[] = [
  { key: 'unit', label: 'Unit', full: true },
  { key: 'purposeOfIssue', label: 'Purpose of Issue', full: true },
  { key: 'rank', label: 'Rank' },
  { key: 'bloodGroup', label: 'Blood Group' },
  { key: 'name', label: 'Name', full: true },
  { key: 'regimentalNumber', label: 'Regimental Number', full: true },
  { key: 'validFrom', label: 'Valid From', date: true },
  { key: 'validTill', label: 'Valid Till', date: true },
  { key: 'fatherGuardianName', label: "Father's / Guardian's Name", full: true },
  { key: 'dateOfBirth', label: 'Date of Birth', date: true },
  { key: 'photoName', label: 'Photo Name' },
  { key: 'photoUrl', label: 'Photo URL', full: true },
  { key: 'photoPublicId', label: 'Photo Public ID', full: true },
  { key: 'contactNo', label: 'Contact No.' },
  { key: 'emergencyContact', label: 'Emergency Contact' },
  { key: 'residentialAddress', label: 'Residential Address', full: true },
];

type Message = { type: 'info' | 'success' | 'error'; text: string };

export default function CadetLookup({ records, onChanged }: {
  records: CadetRecord[];
  onChanged: () => void | Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<CadetRecord | null>(null);
  const [draft, setDraft] = useState<CadetModel | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);

  const onSearch = () => {
    const found = records.find(
      (record) => regimentalKey(record.regimentalNumber) === regimentalKey(query),
    ) ?? null;
    setSelected(found);
    setDraft(found ? fromCadetRecord(found) : null);
    setMessage(found ? null : { type: 'error', text: 'No cadet found for that regimental number.' });
  };

  const onSave = async () => {
    if (!selected || !draft) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await updateCadet(regimentalKey(selected.regimentalNumber), draft);
      if (!result.ok) {
        setMessage({ type: 'error', text: result.error });
        return;
      }
      setSelected(result.record);
      setDraft(fromCadetRecord(result.record));
      setMessage({ type: 'success', text: 'Cadet updated.' });
      await onChanged();
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Could not update cadet.' });
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async () => {
    if (!selected) return;
    if (!window.confirm(`Delete ${selected.name}?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      await deleteCadet(regimentalKey(selected.regimentalNumber));
      setSelected(null);
      setDraft(null);
      setQuery('');
      setMessage({ type: 'success', text: 'Cadet deleted.' });
      await onChanged();
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Could not delete cadet.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <header className="header">
        <h1>Modify or Delete Cadet</h1>
        <p>Search by regimental number to edit a cadet's details or remove the entry.</p>
      </header>

      <div className="form">
        <div className="search-row">
          <div className="field">
            <label htmlFor="cadet-search">Regimental Number</label>
            <input
              id="cadet-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. MP2024SDIA3460188"
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={onSearch} disabled={!query.trim()}>
            Search
          </button>
        </div>

        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

        {draft && (
          <>
            <section className="section">
              <h2>Edit Details</h2>
              <div className="grid">
                {FIELDS.map(({ key, label, full, date }) => (
                  <div className={`field ${full ? 'full' : ''}`.trim()} key={key}>
                    <label htmlFor={`edit-${key}`}>{label}</label>
                    <input
                      id={`edit-${key}`}
                      type={date ? 'date' : 'text'}
                      value={draft[key] ?? ''}
                      onChange={(event) => {
                        const value = event.target.value;
                        setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
                      }}
                    />
                  </div>
                ))}
              </div>
            </section>

            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={onSave} disabled={busy}>
                {busy ? 'Saving...' : 'Save Changes'}
              </button>
              <button type="button" className="btn btn-danger" onClick={onDelete} disabled={busy}>
                Delete Entry
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
