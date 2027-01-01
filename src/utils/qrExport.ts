import type { QrStyleConfig } from '../types/kyur';
import type { QrMatrixData } from './qrMatrix';
import { buildQrSvg, renderQrToCanvas } from './qrRenderer';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvg(matrix: QrMatrixData, style: QrStyleConfig, filename = 'kyur-qr.svg'): void {
  const svg = buildQrSvg(matrix, style, 1024, true);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, filename);
}

export async function downloadPng(
  matrix: QrMatrixData,
  style: QrStyleConfig,
  size: 512 | 1024 | 2048,
  filename?: string
): Promise<void> {
  const canvas = await renderQrToCanvas(matrix, style, size);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
  });
  triggerDownload(blob, filename ?? `kyur-qr-${size}.png`);
}

export async function copyQrPngToClipboard(
  matrix: QrMatrixData,
  style: QrStyleConfig,
  size: 512 | 1024 | 2048
): Promise<'copied' | 'fallback-downloaded'> {
  const canvas = await renderQrToCanvas(matrix, style, size);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
  });

  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return 'copied';
    } catch {
      // Fallback below
    }
  }

  triggerDownload(blob, `kyur-qr-${size}.png`);
  return 'fallback-downloaded';
}

export function downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  triggerDownload(blob, filename);
}
