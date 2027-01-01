import QRCode from 'qrcode';
import type { ErrorCorrectionLevel } from '../types/kyur';

export interface QrMatrixData {
  size: number;
  get: (row: number, col: number) => boolean;
}

export function buildQrMatrix(text: string, ecc: ErrorCorrectionLevel): QrMatrixData | null {
  if (!text) return null;
  const qr = QRCode.create(text, { errorCorrectionLevel: ecc });
  const size = qr.modules.size;
  const data = qr.modules.data;
  return {
    size,
    get: (row: number, col: number) => {
      if (row < 0 || col < 0 || row >= size || col >= size) return false;
      return Boolean(data[row * size + col]);
    },
  };
}

export function isFinderRegion(row: number, col: number, size: number): boolean {
  const inTL = row < 7 && col < 7;
  const inTR = row < 7 && col >= size - 7;
  const inBL = row >= size - 7 && col < 7;
  return inTL || inTR || inBL;
}
