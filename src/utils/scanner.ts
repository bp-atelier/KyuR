import type { Point, ScanResult } from '../types/kyur';

interface NativeBarcode {
  rawValue: string;
  format: string;
  cornerPoints?: Array<{ x: number; y: number }>;
}

interface NativeBarcodeDetector {
  detect: (source: ImageBitmapSource) => Promise<NativeBarcode[]>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
}

function getBarcodeDetectorCtor(): BarcodeDetectorCtor | null {
  const w = window as unknown as { BarcodeDetector?: BarcodeDetectorCtor };
  return typeof w.BarcodeDetector === 'function' ? w.BarcodeDetector : null;
}

let cachedDetector: NativeBarcodeDetector | null | undefined;
let jsQrModulePromise: Promise<typeof import('jsqr').default> | null = null;

async function getJsQr() {
  if (!jsQrModulePromise) {
    jsQrModulePromise = import('jsqr').then((m) => m.default);
  }
  return jsQrModulePromise;
}

export async function getNativeQrDetector(): Promise<NativeBarcodeDetector | null> {
  if (cachedDetector !== undefined) return cachedDetector;
  const Ctor = getBarcodeDetectorCtor();
  if (!Ctor) {
    cachedDetector = null;
    return null;
  }
  try {
    if (Ctor.getSupportedFormats) {
      const formats = await Ctor.getSupportedFormats();
      if (!formats.includes('qr_code')) {
        cachedDetector = null;
        return null;
      }
    }
    cachedDetector = new Ctor({ formats: ['qr_code'] });
  } catch {
    cachedDetector = null;
  }
  return cachedDetector;
}

export interface DecodeOutcome {
  result: ScanResult | null;
  nonQrDetected?: boolean;
}

export async function decodeCanvasFrame(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
): Promise<DecodeOutcome> {
  const detector = await getNativeQrDetector();
  if (detector) {
    try {
      const found = await detector.detect(canvas);
      const qr = found.find((f) => f.rawValue);
      if (qr) {
        const points: Point[] = (qr.cornerPoints ?? []).map((p) => ({ x: p.x, y: p.y }));
        return {
          result: {
            raw: qr.rawValue,
            points,
            engine: 'barcode-detector',
          },
        };
      }
    } catch {
      // Fall back to jsQR if native detection throws on this frame
    }
  }

  const jsQR = await getJsQr();
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(imgData.data, imgData.width, imgData.height, {
    inversionAttempts: 'attemptBoth',
  });
  if (code && code.data) {
    const loc = code.location;
    const points: Point[] = [
      { x: loc.topLeftCorner.x, y: loc.topLeftCorner.y },
      { x: loc.topRightCorner.x, y: loc.topRightCorner.y },
      { x: loc.bottomRightCorner.x, y: loc.bottomRightCorner.y },
      { x: loc.bottomLeftCorner.x, y: loc.bottomLeftCorner.y },
    ];
    return {
      result: {
        raw: code.data,
        points,
        engine: 'jsqr',
      },
    };
  }

  return { result: null };
}

export async function decodeImageFile(file: File): Promise<DecodeOutcome> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = url;
    });

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { result: null };
    // White backdrop so transparent PNG QR codes do not turn into solid black
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    // Check if non-QR barcode exists when native BarcodeDetector is available
    const Ctor = getBarcodeDetectorCtor();
    let nonQrDetected = false;
    if (Ctor) {
      try {
        const allDetector = new Ctor();
        const foundAll = await allDetector.detect(canvas);
        const qr = foundAll.find((f) => f.format === 'qr_code' && f.rawValue);
        if (qr) {
          return {
            result: {
              raw: qr.rawValue,
              points: (qr.cornerPoints ?? []).map((p) => ({ x: p.x, y: p.y })),
              engine: 'barcode-detector',
            },
          };
        }
        if (foundAll.length > 0) {
          nonQrDetected = true;
        }
      } catch {
        // Ignore and proceed to jsQR fallback
      }
    }

    const outcome = await decodeCanvasFrame(canvas, ctx);
    if (!outcome.result && nonQrDetected) {
      return { result: null, nonQrDetected: true };
    }
    return outcome;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface SelfTestResult {
  ok: boolean;
  reason: 'pass' | 'contrast' | 'camera-blur' | 'mismatch' | 'unreadable';
  decoded?: string;
}

function downscaleCanvas(src: HTMLCanvasElement, size: number): HTMLCanvasElement {
  const dst = document.createElement('canvas');
  dst.width = size;
  dst.height = size;
  const ctx = dst.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, size, size);
  }
  return dst;
}

/**
 * Deterministic, cross-browser Self-Test using pure jsQR (avoiding inconsistent
 * OS-level BarcodeDetector quirks) with strict expected-payload matching,
 * contrast gating, and a downscaled camera-simulation pass.
 */
export async function runQrSelfTest(
  canvas: HTMLCanvasElement,
  expectedText: string,
  minContrast: number,
  moduleCount?: number
): Promise<SelfTestResult> {
  // 1. Real-world cameras struggle heavily below ~2.2:1 contrast even if a lossless bitmap decodes
  if (minContrast < 2.2) {
    return { ok: false, reason: 'contrast' };
  }

  const jsQR = await getJsQr();

  // 2. Full-size strict decode (always check exact payload match)
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { ok: false, reason: 'unreadable' };
  const fullData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const fullCode = jsQR(fullData.data, fullData.width, fullData.height, {
    inversionAttempts: 'attemptBoth',
  });

  if (!fullCode || !fullCode.data) {
    return { ok: false, reason: 'unreadable' };
  }

  if (fullCode.data !== expectedText) {
    return { ok: false, reason: 'mismatch', decoded: fullCode.data };
  }

  // 3. Downscaled pass to catch overly thin dots, tiny modules, or fragile logos.
  // Scale proportionally for dense matrices so valid dense QRs aren't unfairly blurred out.
  const simSize = moduleCount ? Math.min(360, Math.max(240, moduleCount * 6)) : 240;
  const smallCanvas = downscaleCanvas(canvas, simSize);
  const smallCtx = smallCanvas.getContext('2d', { willReadFrequently: true });
  if (smallCtx) {
    const smallData = smallCtx.getImageData(0, 0, simSize, simSize);
    const smallCode = jsQR(smallData.data, smallData.width, smallData.height, {
      inversionAttempts: 'attemptBoth',
    });
    if (!smallCode || smallCode.data !== expectedText) {
      return { ok: false, reason: 'camera-blur' };
    }
  }

  return { ok: true, reason: 'pass', decoded: fullCode.data };
}
