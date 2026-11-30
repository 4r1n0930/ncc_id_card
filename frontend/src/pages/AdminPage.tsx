import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CadetForm from '../components/CadetForm';
import CadetLookup from '../components/CadetLookup';
import CsvImport from '../components/CsvImport';
import QrGenerator from '../components/QrGenerator';
import { listCadets } from '../lib/db';
import { checkFormPassword, isFormPasswordConfigured } from '../lib/formPassword';
import type { CadetRecord } from '../types/cadet';

export default function AdminPage() {
  const [records, setRecords] = useState<CadetRecord[]>([]);
  const [dbError, setDbError] = useState('');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const cadets = await listCadets();
      setRecords(cadets);
      setDbError('');
    } catch (error) {
      setDbError(error instanceof Error ? error.message : 'Could not load cadets.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    listCadets()
      .then((cadets) => {
        if (!active) return;
        setRecords(cadets);
        setDbError('');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setDbError(error instanceof Error ? error.message : 'Could not load cadets.');
      });
    return () => {
      active = false;
    };
  }, []);

  const unlockAdmin = () => {
    if (!isFormPasswordConfigured()) {
      setAdminError('Form password is not configured.');
      return;
    }
    if (!checkFormPassword(adminPassword)) {
      setAdminError('Incorrect password.');
      return;
    }
    setAdminError('');
    setAdminPassword('');
    setAdminUnlocked(true);
  };

  return (
    <main className="page">
      <div className="stack">
        <div className="topbar">
          <Link to="/" className="btn btn-secondary">← Home</Link>
        </div>

        {dbError && (
          <div className="alert alert-error">
            {dbError}
            {import.meta.env.DEV && ' Make sure the API server is running (npm run dev).'}
          </div>
        )}

        {adminUnlocked ? (
          <>
            <CadetForm onSaved={refresh} />
            <CsvImport onImported={refresh} />
            <CadetLookup records={records} onChanged={refresh} />
            <QrGenerator />
          </>
        ) : (
          <div className="card">
            <header className="header">
              <h1>Admin Access</h1>
              <p>Enter the form password to manage cadet records.</p>
            </header>
            <div className="form">
              {adminError && <div className="alert alert-error">{adminError}</div>}
              <div className="field">
                <label htmlFor="admin-password">Password</label>
                <input
                  id="admin-password"
                  type="password"
                  value={adminPassword}
                  onChange={(event) => setAdminPassword(event.target.value)}
                  autoComplete="off"
                  placeholder="Enter form password"
                />
              </div>
              <div className="actions">
                <button type="button" className="btn btn-primary" onClick={unlockAdmin} disabled={!adminPassword.trim()}>
                  Unlock
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
