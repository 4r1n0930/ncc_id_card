import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getCadetByAccessCode } from '../lib/db';
import type { CadetRecord } from '../types/cadet';

function formatDate(value: string | null): string {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function toCardData(record: CadetRecord) {
  return {
    ...record,
    validFrom: formatDate(record.validFrom),
    validTill: formatDate(record.validTill),
    dateOfBirth: formatDate(record.dateOfBirth),
  };
}

export default function ScanResultPage() {
  const { code = '' } = useParams();
  return <ResultView key={code} code={code} />;
}

function ResultView({ code }: { code: string }) {
  const navigate = useNavigate();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [record, setRecord] = useState<CadetRecord | null>(null);
  const [loading, setLoading] = useState(Boolean(code));
  const [error, setError] = useState(code ? '' : 'No QR code was scanned.');
  const [height, setHeight] = useState(900);

  useEffect(() => {
    if (!code) return;

    let active = true;
    getCadetByAccessCode(code)
      .then((cadet) => {
        if (!active) return;
        setRecord(cadet);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setError(error instanceof Error ? error.message : 'Could not look up cadet.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [code]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: unknown; height?: unknown };
      if (data?.type !== 'ncc-id-card:height' || typeof data.height !== 'number') return;
      setHeight(Math.max(520, Math.min(data.height, 1600)));
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const postCadet = useCallback(() => {
    if (!record) return;
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'ncc-id-card:data', cadet: toCardData(record) },
      window.location.origin,
    );
  }, [record]);

  useEffect(() => {
    postCadet();
  }, [postCadet]);

  return (
    <main className="page">
      <div className="stack">
        <div className="topbar">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/scan')}>← Scan Again</button>
          <Link to="/" className="btn btn-secondary">Home</Link>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        {loading && <div className="card"><div className="form"><p className="hint">Fetching cadet details...</p></div></div>}
        {record && (
          <iframe
            ref={iframeRef}
            className="id-card-frame"
            title="NCC Cadet ID Card"
            src="/ncc-id-card.html"
            style={{ height: `${height}px` }}
            onLoad={postCadet}
          />
        )}
      </div>
    </main>
  );
}
