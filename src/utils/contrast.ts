import type { QrStyleConfig, ScannabilityReport } from '../types/kyur';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexToRgb(hexA));
  const l2 = relativeLuminance(hexToRgb(hexB));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function evaluateScannability(
  style: QrStyleConfig,
  moduleCount: number
): ScannabilityReport {
  const bgRef = style.bgTransparent ? '#ffffff' : style.bgColor;
  const fgRatio1 = getContrastRatio(style.fgColor, bgRef);
  const fgRatio2 =
    style.colorMode === 'solid' ? fgRatio1 : getContrastRatio(style.fgColor2, bgRef);

  const eyeOuterRatio = style.eyeColorMatch
    ? fgRatio1
    : getContrastRatio(style.eyeOuterColor, bgRef);
  const eyeInnerRatio = style.eyeColorMatch
    ? fgRatio1
    : getContrastRatio(style.eyeInnerColor, bgRef);

  const minStopContrast = Math.min(fgRatio1, fgRatio2, eyeOuterRatio, eyeInnerRatio);
  const avgContrast = style.colorMode === 'solid' ? fgRatio1 : (fgRatio1 + fgRatio2) / 2;

  const issues: ScannabilityReport['issues'] = [];
  if (minStopContrast < 2.2) {
    issues.push('critical-contrast');
  } else if (minStopContrast < 3.6) {
    issues.push('low-contrast');
  }

  const eccWarning = Boolean(style.logoDataUrl && (style.ecc === 'L' || style.ecc === 'M'));
  if (eccWarning) {
    issues.push('logo-ecc');
  }

  const highDensity = moduleCount >= 53;
  if (highDensity) {
    issues.push('high-density');
  }

  if (style.bgTransparent) {
    issues.push('transparent-bg');
  }

  let status: ScannabilityReport['status'] = 'safe';
  if (issues.includes('critical-contrast') || highDensity) {
    status = 'dense';
  } else if (issues.includes('low-contrast') || eccWarning) {
    status = 'warn';
  }

  return {
    status,
    contrastRatio: Math.round(avgContrast * 10) / 10,
    minStopContrast: Math.round(minStopContrast * 10) / 10,
    moduleCount,
    eccWarning,
    issues,
  };
}
