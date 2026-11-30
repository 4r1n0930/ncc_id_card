import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import CadetDetails from './components/CadetDetails';
import CadetForm from './components/CadetForm';
import CadetLookup from './components/CadetLookup';
import CsvImport from './components/CsvImport';
import Home from './components/Home';
import QrGenerator from './components/QrGenerator';
import { getCadetByAccessCode, listCadets } from './lib/db';
import { checkFormPassword, isFormPasswordConfigured } from './lib/formPassword';
import type { CadetRecord } from './types/cadet';

type View = 'home' | 'admin' | 'scan';

const QrScanner = lazy(() => import('./components/QrScanner'));

export default function App() {
  const [view, setView] = useState<View>('home');
  const [records, setRecords] = useState<CadetRecord[]>([]);
  const [dbError, setDbError] = useState('');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [scanCode, setScanCode] = useState('');
  const [scanned, setScanned] = useState<CadetRecord | null>(null);
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanKey, setScanKey] = useState(0);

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

  const onDetected = useCallback(async (code: string) => {
    setScanCode(code);
    setScanError('');
    setScanLoading(true);
    setScanned(null);
    try {
      setScanned(await getCadetByAccessCode(code));
    } catch (error) {
      setScanError(error instanceof Error ? error.message : 'Could not look up cadet.');
    } finally {
      setScanLoading(false);
    }
  }, []);

  const scanAgain = () => {
    setScanCode('');
    setScanned(null);
    setScanError('');
    setScanKey((key) => key + 1);
  };

  const goHome = () => {
    setView('home');
    setAdminError('');
    setScanError('');
  };

  if (view === 'home') {
    return <Home onAdmin={() => setView('admin')} onScan={() => setView('scan')} />;
  }

  return (
    <main className="page">
      <div className="stack">
        <div className="topbar">
          <button type="button" className="btn btn-secondary" onClick={goHome}>← Home</button>
        </div>

        {dbError && (
          <div className="alert alert-error">
            {dbError}
            {import.meta.env.DEV && ' Make sure the API server is running (npm run dev).'}
          </div>
        )}

        {view === 'admin' && (
          adminUnlocked ? (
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
          )
        )}

        {view === 'scan' && (
          <>
            <Suspense fallback={<div className="card"><div className="form"><p className="hint">Loading scanner...</p></div></div>}>
              <QrScanner key={scanKey} onDetected={onDetected} />
            </Suspense>
            {scanError && <div className="alert alert-error">{scanError}</div>}
            {scanCode && (
              <CadetDetails
                record={scanned}
                code={scanCode}
                loading={scanLoading}
                onScanAgain={scanAgain}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
