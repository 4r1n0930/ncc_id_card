import { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader, type IScannerControls } from '@zxing/browser';

export default function QrScanner({ onDetected }: { onDetected: (code: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Starting camera...');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const video = document.createElement('video');
    video.className = 'scanner-video';
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    container.appendChild(video);

    let active = true;
    let done = false;
    let controls: IScannerControls | null = null;
    const reader = new BrowserQRCodeReader();

    void reader
      .decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' } } },
        video,
        (result, _error, scannerControls) => {
          if (!active || done || !result) return;
          done = true;
          controls = scannerControls;
          scannerControls.stop();
          setStatus(`Scanned: ${result.getText()}`);
          onDetected(result.getText());
        },
      )
      .then((scannerControls) => {
        controls = scannerControls;
        if (!active) scannerControls.stop();
      })
      .catch((error: unknown) => {
        if (!active) return;
        setStatus(
          error instanceof Error
            ? `Camera error: ${error.message}`
            : 'Could not start the camera. Allow camera access and use HTTPS or localhost.',
        );
      });

    return () => {
      active = false;
      controls?.stop();
      video.remove();
    };
  }, [onDetected]);

  return (
    <div className="card">
      <header className="header">
        <h1>Scan Cadet QR</h1>
        <p>Point your camera at a cadet QR code.</p>
      </header>
      <div className="form">
        <div ref={containerRef} className="scanner-frame" />
        <div className="alert alert-info">{status}</div>
      </div>
    </div>
  );
}
