import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Flashlight,
  FlashlightOff,
  ImageUp,
  RefreshCw,
  Vibrate,
} from 'lucide-react';
import type { Dict } from '../i18n';
import type { Point } from '../types/kyur';
import { isHapticsSupported, triggerHaptic } from '../utils/haptics';
import { decodeCanvasFrame, decodeImageFile, getNativeQrDetector } from '../utils/scanner';

interface ScannerViewProps {
  haptics: boolean;
  onToggleHaptics: () => void;
  onDetected: (raw: string) => void;
  isSheetOpen: boolean;
  t: Dict;
}

export function ScannerView({
  haptics,
  onToggleHaptics,
  onDetected,
  isSheetOpen,
  t,
}: ScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDecodeRef = useRef<number>(0);
  const lockedRef = useRef<boolean>(false);

  const [active, setActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [locking, setLocking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>('');
  const hapticsAvailable = isHapticsSupported();

  const clearOverlay = useCallback(() => {
    const ov = overlayRef.current;
    if (!ov) return;
    const ctx = ov.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, ov.width, ov.height);
  }, []);

  const drawCorners = useCallback(
    (points: Point[], frameW: number, frameH: number, isLocking: boolean) => {
      const ov = overlayRef.current;
      if (!ov || points.length < 4) return;
      const rect = ov.getBoundingClientRect();
      ov.width = rect.width;
      ov.height = rect.height;
      const ctx = ov.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, ov.width, ov.height);

      // Compute cover-fit transform from video frame to overlay box
      const scale = Math.max(rect.width / frameW, rect.height / frameH);
      const offsetX = (rect.width - frameW * scale) / 2;
      const offsetY = (rect.height - frameH * scale) / 2;

      const mapped = points.map((p) => ({
        x: p.x * scale + offsetX,
        y: p.y * scale + offsetY,
      }));

      ctx.strokeStyle = isLocking ? '#14b8a6' : '#f8fafc';
      ctx.lineWidth = isLocking ? 5 : 3.5;
      ctx.lineJoin = 'round';
      ctx.fillStyle = isLocking ? 'rgba(20, 184, 166, 0.22)' : 'rgba(20, 184, 166, 0.1)';

      ctx.beginPath();
      ctx.moveTo(mapped[0].x, mapped[0].y);
      for (let i = 1; i < mapped.length; i++) ctx.lineTo(mapped[i].x, mapped[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    []
  );

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActive(false);
    setTorchOn(false);
    setTorchSupported(false);
    setLocking(false);
    lockedRef.current = false;
    clearOverlay();
  }, [clearOverlay]);

  const handleLock = useCallback(
    (raw: string, points: Point[], frameW: number, frameH: number) => {
      if (lockedRef.current) return;
      lockedRef.current = true;
      setLocking(true);
      drawCorners(points, frameW, frameH, true);

      if (haptics) {
        triggerHaptic([45, 30, 45]);
      }

      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const delay = reducedMotion ? 60 : 260;
      window.setTimeout(() => {
        setLocking(false);
        clearOverlay();
        onDetected(raw);
      }, delay);
    },
    [clearOverlay, drawCorners, haptics, onDetected]
  );

  const startCamera = useCallback(
    async (facing: 'environment' | 'user' = facingMode) => {
      setErrorMsg(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg(t.scanErrorNoCamera);
        return;
      }

      stopCamera();
      try {
        const native = await getNativeQrDetector();
        setEngineLabel(native ? 'BarcodeDetector' : 'jsQR (offline)');

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const track = stream.getVideoTracks()[0];
        const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined;
        setTorchSupported(Boolean(caps?.torch));
        setActive(true);
      } catch (err) {
        const name = (err as { name?: string })?.name;
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMsg(t.scanErrorDenied);
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMsg(t.scanErrorNoCamera);
        } else {
          setErrorMsg(t.scanErrorDenied);
        }
      }
    },
    [facingMode, stopCamera, t.scanErrorDenied, t.scanErrorNoCamera]
  );

  useEffect(() => {
    if (!active || isSheetOpen) {
      if (isSheetOpen) lockedRef.current = true;
      return;
    }
    lockedRef.current = false;

    const tick = async (now: number) => {
      if (!streamRef.current) return;
      if (now - lastDecodeRef.current >= 140 && !lockedRef.current) {
        lastDecodeRef.current = now;
        const video = videoRef.current;
        const canvas = workCanvasRef.current;
        if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
          const maxDim = 720;
          const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
          const w = Math.max(1, Math.round(video.videoWidth * scale));
          const h = Math.max(1, Math.round(video.videoHeight * scale));
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, w, h);
            const outcome = await decodeCanvasFrame(canvas, ctx);
            if (outcome.result && !lockedRef.current) {
              setEngineLabel(outcome.result.engine === 'barcode-detector' ? 'BarcodeDetector' : 'jsQR (offline)');
              handleLock(outcome.result.raw, outcome.result.points, w, h);
            }
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [active, isSheetOpen, handleLock]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleFlip = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (active) {
      void startCamera(next);
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    try {
      const outcome = await decodeImageFile(file);
      if (outcome.result) {
        setEngineLabel(outcome.result.engine === 'barcode-detector' ? 'BarcodeDetector' : 'jsQR (offline)');
        onDetected(outcome.result.raw);
      } else if (outcome.nonQrDetected) {
        setErrorMsg(t.scanErrorNotQr);
      } else {
        setErrorMsg(t.scanErrorUnreadable);
      }
    } catch {
      setErrorMsg(t.scanErrorUnreadable);
    }
  };

  return (
    <div className="scanner-page">
      <div className="scanner-stage">
        <video
          ref={videoRef}
          className="scanner-video"
          playsInline
          muted
          style={{ display: active ? 'block' : 'none' }}
        />
        <canvas ref={workCanvasRef} hidden />
        <canvas ref={overlayRef} className="scanner-overlay" />

        {active && (
          <div
            className={`scanner-reticle ${locking ? 'locking lock-pulse' : ''}`}
            aria-hidden="true"
          />
        )}

        {!active && (
          <div className="scanner-placeholder">
            <Camera size={40} strokeWidth={1.6} color="#14b8a6" />
            <p>{t.scanPrivacyNote}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary" onClick={() => void startCamera()}>
                <Camera size={15} />
                <span>{t.scanStart}</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImageUp size={15} />
                <span>{t.scanUpload}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="callout danger" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="scanner-controls">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {active ? (
            <button type="button" className="btn btn-danger" onClick={stopCamera}>
              <CameraOff size={15} />
              <span>{t.scanStop}</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => void startCamera()}>
              <Camera size={15} />
              <span>{t.scanStart}</span>
            </button>
          )}

          {active && (
            <button type="button" className="btn" onClick={handleFlip}>
              <RefreshCw size={15} />
              <span>{t.scanFlip}</span>
            </button>
          )}

          {active && torchSupported && (
            <button type="button" className="btn" onClick={() => void toggleTorch()}>
              {torchOn ? <FlashlightOff size={15} /> : <Flashlight size={15} />}
              <span>{t.scanTorch}</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              void handleFileUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
            <ImageUp size={15} />
            <span>{t.scanUpload}</span>
          </button>

          <button
            type="button"
            className="btn"
            disabled={!hapticsAvailable}
            title={hapticsAvailable ? t.settingsHapticsHint : t.scanHapticsUnsupported}
            aria-pressed={haptics && hapticsAvailable}
            onClick={() => {
              const turningOn = !haptics;
              onToggleHaptics();
              if (turningOn) triggerHaptic([30]);
            }}
            style={
              haptics && hapticsAvailable
                ? { borderColor: 'var(--accent)', color: 'var(--accent)', background: 'var(--accent-soft)' }
                : undefined
            }
          >
            <Vibrate size={15} />
            <span>{t.scanHaptics}</span>
          </button>
        </div>

        {engineLabel && <span className="scanner-engine-tag">{engineLabel}</span>}
      </div>

      <p className="contrast-meta" style={{ margin: 0 }}>
        {t.scanTip}
      </p>
    </div>
  );
}
