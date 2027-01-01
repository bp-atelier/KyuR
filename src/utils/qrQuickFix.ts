import type { QrStyleConfig } from '../types/kyur';
import { evaluateScannability, getContrastRatio } from './contrast';
import type { QrMatrixData } from './qrMatrix';
import { renderQrToCanvas } from './qrRenderer';
import { runQrSelfTest, type SelfTestResult } from './scanner';

export type QuickFixChange =
  | 'margin'
  | 'size'
  | 'length'
  | 'density'
  | 'colors'
  | 'ecc'
  | 'logo';

export interface QuickFixSuggestion {
  patch: Partial<QrStyleConfig>;
  changes: QuickFixChange[];
  result: SelfTestResult;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  const c = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
}

/**
 * Nudges a foreground color darker (for light backgrounds) or lighter (for dark backgrounds)
 * while preserving its hue, until it reaches at least `targetContrast` against `bgHex`.
 */
function ensureContrastColor(fgHex: string, bgHex: string, targetContrast = 4.5): string {
  if (getContrastRatio(fgHex, bgHex) >= targetContrast) return fgHex;

  const isDarkBg = luminance(bgHex) < 0.4;
  const target: [number, number, number] = isDarkBg ? [248, 250, 252] : [15, 23, 42];
  const [r, g, b] = hexToRgb(fgHex);

  for (let step = 1; step <= 10; step++) {
    const t = step / 10;
    const candidate = rgbToHex(
      r + (target[0] - r) * t,
      g + (target[1] - g) * t,
      b + (target[2] - b) * t
    );
    if (getContrastRatio(candidate, bgHex) >= targetContrast) {
      return candidate;
    }
  }
  return rgbToHex(target[0], target[1], target[2]);
}

function buildContrastPatch(style: QrStyleConfig): Partial<QrStyleConfig> {
  const bgRef = style.bgTransparent ? '#ffffff' : style.bgColor;
  const patch: Partial<QrStyleConfig> = {};

  const fg1 = ensureContrastColor(style.fgColor, bgRef, 4.6);
  if (fg1 !== style.fgColor) patch.fgColor = fg1;

  if (style.colorMode !== 'solid') {
    const fg2 = ensureContrastColor(style.fgColor2, bgRef, 4.6);
    if (fg2 !== style.fgColor2) patch.fgColor2 = fg2;
  }

  if (!style.eyeColorMatch) {
    const eo = ensureContrastColor(style.eyeOuterColor, bgRef, 4.6);
    if (eo !== style.eyeOuterColor) patch.eyeOuterColor = eo;

    const ei = ensureContrastColor(style.eyeInnerColor, bgRef, 4.6);
    if (ei !== style.eyeInnerColor) patch.eyeInnerColor = ei;
  }

  return patch;
}

function diffChanges(base: QrStyleConfig, patch: Partial<QrStyleConfig>): QuickFixChange[] {
  const changes: QuickFixChange[] = [];
  if (patch.quietZone !== undefined && patch.quietZone !== base.quietZone) changes.push('margin');
  if (patch.moduleSize !== undefined && patch.moduleSize !== base.moduleSize) changes.push('size');
  if (patch.moduleLength !== undefined && patch.moduleLength !== base.moduleLength) changes.push('length');
  if (patch.moduleDensity !== undefined && patch.moduleDensity !== base.moduleDensity) changes.push('density');
  if (
    (patch.fgColor !== undefined && patch.fgColor !== base.fgColor) ||
    (patch.fgColor2 !== undefined && patch.fgColor2 !== base.fgColor2) ||
    (patch.eyeOuterColor !== undefined && patch.eyeOuterColor !== base.eyeOuterColor) ||
    (patch.eyeInnerColor !== undefined && patch.eyeInnerColor !== base.eyeInnerColor)
  ) {
    changes.push('colors');
  }
  if (patch.ecc !== undefined && patch.ecc !== base.ecc) changes.push('ecc');
  if (
    (patch.logoScale !== undefined && patch.logoScale !== base.logoScale) ||
    (patch.logoPadding !== undefined && patch.logoPadding !== base.logoPadding)
  ) {
    changes.push('logo');
  }
  return changes;
}

/**
 * Finds the smallest targeted style adjustment that passes `runQrSelfTest`
 * while preserving the user's content, outer finder frame, inner finder eye, and body shape.
 */
export async function findQuickFix(
  matrix: QrMatrixData,
  style: QrStyleConfig,
  expectedText: string
): Promise<QuickFixSuggestion | null> {
  const marginPatch: Partial<QrStyleConfig> =
    style.quietZone < 4 ? { quietZone: 4 } : {};

  const sliderPatch: Partial<QrStyleConfig> = {};
  if ((style.moduleSize ?? 1) < 0.96) sliderPatch.moduleSize = 0.96;
  const len = style.moduleLength ?? 1;
  if (len < 0.96 || len > 1.04) sliderPatch.moduleLength = 1.0;
  if ((style.moduleDensity ?? 1) < 1.0) sliderPatch.moduleDensity = 1.0;

  const fullSliderPatch: Partial<QrStyleConfig> = {};
  if ((style.moduleSize ?? 1) < 1.0) fullSliderPatch.moduleSize = 1.0;
  if ((style.moduleLength ?? 1) !== 1.0) fullSliderPatch.moduleLength = 1.0;
  if ((style.moduleDensity ?? 1) < 1.0) fullSliderPatch.moduleDensity = 1.0;

  const colorPatch = buildContrastPatch(style);

  const logoPatch: Partial<QrStyleConfig> = {};
  if (style.logoDataUrl) {
    if (style.ecc === 'L' || style.ecc === 'M') logoPatch.ecc = 'H';
    if (style.logoScale > 0.18) logoPatch.logoScale = 0.18;
    if (style.logoPadding > 6) logoPatch.logoPadding = 6;
  }

  // Ordered from least visually intrusive to most thorough.
  // Outer frame, inner eye, and body module shape are ALWAYS preserved.
  const candidates: Array<Partial<QrStyleConfig>> = [
    marginPatch,
    sliderPatch,
    colorPatch,
    { ...marginPatch, ...sliderPatch },
    { ...marginPatch, ...colorPatch },
    { ...sliderPatch, ...colorPatch },
    { ...marginPatch, ...sliderPatch, ...colorPatch },
    { ...marginPatch, ...fullSliderPatch, ...colorPatch },
    { ...marginPatch, ...fullSliderPatch, ...logoPatch, ...colorPatch },
  ];

  const seen = new Set<string>();

  for (const patch of candidates) {
    const changes = diffChanges(style, patch);
    if (changes.length === 0) continue;

    const key = JSON.stringify(patch);
    if (seen.has(key)) continue;
    seen.add(key);

    const nextStyle: QrStyleConfig = { ...style, ...patch };
    const report = evaluateScannability(nextStyle, matrix.size);
    const canvas = await renderQrToCanvas(
      matrix,
      nextStyle,
      512,
      nextStyle.bgTransparent ? '#ffffff' : undefined
    );
    const res = await runQrSelfTest(canvas, expectedText, report.minStopContrast, matrix.size);
    if (res.ok) {
      return { patch, changes, result: res };
    }
  }

  return null;
}
