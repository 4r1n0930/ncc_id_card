import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './components/Home';

const AdminPage = lazy(() => import('./pages/AdminPage'));
const ScanPage = lazy(() => import('./pages/ScanPage'));
const ScanResultPage = lazy(() => import('./pages/ScanResultPage'));

export default function App() {
  return (
    <Suspense fallback={<main className="page"><div className="card"><div className="form"><p className="hint">Loading page...</p></div></div></main>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/scan" element={<ScanPage />} />
        <Route path="/scan/result/:code" element={<ScanResultPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
