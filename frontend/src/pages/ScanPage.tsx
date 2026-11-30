import { lazy, Suspense, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const QrScanner = lazy(() => import('../components/QrScanner'));

export default function ScanPage() {
  const navigate = useNavigate();

  const onDetected = useCallback((code: string) => {
    navigate(`/scan/result/${encodeURIComponent(code)}`);
  }, [navigate]);

  return (
    <main className="page">
      <div className="stack">
        <div className="topbar">
          <Link to="/" className="btn btn-secondary">← Home</Link>
        </div>
        <Suspense fallback={<div className="card"><div className="form"><p className="hint">Loading scanner...</p></div></div>}>
          <QrScanner onDetected={onDetected} />
        </Suspense>
      </div>
    </main>
  );
}
