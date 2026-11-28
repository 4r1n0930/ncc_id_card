type HomeProps = {
  onAdmin: () => void;
  onScan: () => void;
};

export default function Home({ onAdmin, onScan }: HomeProps) {
  return (
    <main className="page home">
      <div className="card">
        <header className="header">
          <h1>NCC Cadet ID</h1>
          <p>Choose an option to continue.</p>
        </header>

        <div className="home-grid">
          <button type="button" className="home-tile" onClick={onAdmin}>
            <span className="home-icon">
              <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span className="home-title">Admin Access</span>
            <span className="home-text">Register cadets, import a CSV, and manage records.</span>
          </button>

          <button type="button" className="home-tile" onClick={onScan}>
            <span className="home-icon">
              <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
                <rect x="7" y="7" width="4" height="4" rx="0.5" />
                <rect x="13" y="7" width="4" height="4" rx="0.5" />
                <rect x="7" y="13" width="4" height="4" rx="0.5" />
                <path d="M14 14h2v2h-2zM17 17h1v1h-1z" />
              </svg>
            </span>
            <span className="home-title">Scan QR</span>
            <span className="home-text">Scan a cadet QR code to view their details.</span>
          </button>
        </div>
      </div>
    </main>
  );
}
