import { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader, type IScannerControls } from '@zxing/browser';

export default function QrScanner({ onDetected }: { onDetected: (code: string) => void }) {
  const videoHostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Starting camera...');

  useEffect(() => {
    const host = videoHostRef.current;
    if (!host) return;

    const video = document.createElement('video');
    video.className = 'scanner-video';
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    host.appendChild(video);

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
        <div className="scanner-frame">
          <div ref={videoHostRef} className="scanner-video-host" />
          <div className="scanner-guide" aria-hidden="true">
            <span className="scan-corner scan-corner-tl" />
            <span className="scan-corner scan-corner-tr" />
            <span className="scan-corner scan-corner-bl" />
            <span className="scan-corner scan-corner-br" />
            <span className="scan-line" />
          </div>
        </div>
        <div className="alert alert-info">{status}</div>
      </div>
    </div>
  );
}
