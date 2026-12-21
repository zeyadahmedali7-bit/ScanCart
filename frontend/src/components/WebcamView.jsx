import React, { useRef, useEffect, useCallback, useState } from 'react';

/**
 * WebcamView
 * ----------
 * - Opens webcam stream on mount.
 * - Displays live feed with an animated scan-frame overlay.
 * - Press SPACE (or click "Scan Item" button) to capture the current frame.
 * - Captured frame is sent upstream via onScan(base64String).
 */
export default function WebcamView({ onScan, scanStatus, scanLocked }) {
  const videoRef  = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraError, setCameraError] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);

  // ── Start webcam ──
  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width:       { ideal: 640 },
            height:      { ideal: 480 },
            facingMode:  'environment',
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraReady(true);
        setCameraError(null);
      } catch (err) {
        setCameraError(
          err.name === 'NotAllowedError'
            ? 'Camera access denied. Please allow camera permissions and refresh.'
            : `Camera error: ${err.message}`
        );
      }
    }
    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  // ── Capture current video frame and send upstream ──
  const captureAndScan = useCallback(() => {
    if (scanLocked || !cameraReady) return;
    if (!videoRef.current || !canvasRef.current) return;

    const video  = videoRef.current;
    const canvas = canvasRef.current;

    // Match canvas to actual video dimensions
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Encode as JPEG (quality 0.92) with data-URL prefix
    const base64 = canvas.toDataURL('image/jpeg', 0.92);
    onScan(base64);
  }, [scanLocked, cameraReady, onScan]);

  // ── SPACE key listener ──
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        captureAndScan();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [captureAndScan]);

  // ── Status-driven CSS class for scan-frame glow ──
  const frameClass = ['scan-frame', scanStatus !== 'idle' ? `scan-frame--${scanStatus}` : '']
    .join(' ')
    .trim();

  return (
    <div className="webcam-wrapper">
      <div className="webcam-label">
        <span className="webcam-label-icon">📷</span>
        Live Camera Feed
      </div>

      <div className={frameClass}>
        {cameraError ? (
          <div className="camera-error">
            <div className="camera-error-icon">📵</div>
            <div>{cameraError}</div>
          </div>
        ) : (
          <>
            {/* Live video */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="webcam-video"
              onLoadedMetadata={() => setCameraReady(true)}
            />

            {/* Hidden capture canvas */}
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Scan overlay */}
            <div className="scan-overlay">
              {/* Corner brackets */}
              <div className="corner corner--tl" />
              <div className="corner corner--tr" />
              <div className="corner corner--bl" />
              <div className="corner corner--br" />

              {/* Animated scan line */}
              {scanStatus === 'scanning' && (
                <div className="scan-line-anim" />
              )}

              {/* Status icon overlay */}
              {scanStatus === 'success' && (
                <div className="scan-result-overlay scan-result-overlay--success">✓</div>
              )}
              {scanStatus === 'unknown' && (
                <div className="scan-result-overlay scan-result-overlay--unknown">?</div>
              )}
              {scanStatus === 'error' && (
                <div className="scan-result-overlay scan-result-overlay--error">✗</div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Controls */}
      <div className="webcam-controls">
        <div className="webcam-hint">
          Press <kbd>SPACE</kbd> to scan
        </div>
        <button
          className={`btn-scan ${scanLocked ? 'btn-scan--disabled' : ''}`}
          onClick={captureAndScan}
          disabled={scanLocked || !cameraReady}
          title="Capture and classify current frame"
        >
          {scanStatus === 'scanning' ? (
            <>
              <span className="spinner" />
              Scanning…
            </>
          ) : (
            <>
              <span>📷</span>
              Scan Item
            </>
          )}
        </button>
      </div>
    </div>
  );
}
