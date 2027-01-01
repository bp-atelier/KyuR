import type {
  InnerEyeShape,
  ModuleShape,
  OuterEyeShape,
  QrStyleConfig,
} from '../types/kyur';
import { isFinderRegion, type QrMatrixData } from './qrMatrix';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function roundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h / 2);
  return `M${x + rr},${y}h${w - 2 * rr}a${rr},${rr} 0 0 1 ${rr},${rr}v${h - 2 * rr}a${rr},${rr} 0 0 1 -${rr},${rr}h-${w - 2 * rr}a${rr},${rr} 0 0 1 -${rr},-${rr}v-${h - 2 * rr}a${rr},${rr} 0 0 1 ${rr},-${rr}z`;
}

function modulePath(
  x: number,
  y: number,
  shape: ModuleShape,
  hasTop: boolean,
  hasRight: boolean,
  hasBottom: boolean,
  hasLeft: boolean,
  moduleSize: number,
  moduleLength: number
): string {
  const s = clamp(moduleSize, 0.55, 1.0);
  const len = clamp(moduleLength, 0.55, 1.2);
  const cx = x + 0.5;
  const cy = y + 0.5;

  switch (shape) {
    case 'dots': {
      const baseR = 0.44 * s;
      // When length != 1, subtly elongate along connected axis (or horizontally if isolated)
      const rx = clamp(baseR * (hasLeft || hasRight || (!hasTop && !hasBottom) ? len : 1), 0.2, 0.6);
      const ry = clamp(baseR * (hasTop || hasBottom ? len : 1), 0.2, 0.6);
      return `M${(cx - rx).toFixed(3)},${cy.toFixed(3)}a${rx.toFixed(3)},${ry.toFixed(3)} 0 1,0 ${(rx * 2).toFixed(3)},0a${rx.toFixed(3)},${ry.toFixed(3)} 0 1,0 -${(rx * 2).toFixed(3)},0z`;
    }
    case 'rounded': {
      const baseW = 0.88 * s;
      const baseH = 0.88 * s;
      const stretchH = hasLeft || hasRight || (!hasTop && !hasBottom);
      const stretchV = hasTop || hasBottom;
      const w = clamp(baseW * (stretchH ? len : 1), 0.36, 1.08);
      const h = clamp(baseH * (stretchV ? len : 1), 0.36, 1.08);
      return roundedRectPath(cx - w / 2, cy - h / 2, w, h, 0.28 * Math.min(w, h) / 0.88);
    }
    case 'classy-rounded': {
      const base = s;
      const w = clamp(base * (hasLeft || hasRight || (!hasTop && !hasBottom) ? len : 1), 0.42, 1.06);
      const h = clamp(base * (hasTop || hasBottom ? len : 1), 0.42, 1.06);
      const mx = cx - w / 2;
      const my = cy - h / 2;
      const rBase = 0.36 * Math.min(w, h);
      const tl = !hasTop && !hasLeft ? rBase : 0;
      const tr = !hasTop && !hasRight ? rBase : 0;
      const br = !hasBottom && !hasRight ? rBase : 0;
      const bl = !hasBottom && !hasLeft ? rBase : 0;
      return (
        `M${(mx + tl).toFixed(3)},${my.toFixed(3)}` +
        `L${(mx + w - tr).toFixed(3)},${my.toFixed(3)}` +
        (tr ? `Q${(mx + w).toFixed(3)},${my.toFixed(3)} ${(mx + w).toFixed(3)},${(my + tr).toFixed(3)}` : '') +
        `L${(mx + w).toFixed(3)},${(my + h - br).toFixed(3)}` +
        (br ? `Q${(mx + w).toFixed(3)},${(my + h).toFixed(3)} ${(mx + w - br).toFixed(3)},${(my + h).toFixed(3)}` : '') +
        `L${(mx + bl).toFixed(3)},${(my + h).toFixed(3)}` +
        (bl ? `Q${mx.toFixed(3)},${(my + h).toFixed(3)} ${mx.toFixed(3)},${(my + h - bl).toFixed(3)}` : '') +
        `L${mx.toFixed(3)},${(my + tl).toFixed(3)}` +
        (tl ? `Q${mx.toFixed(3)},${my.toFixed(3)} ${(mx + tl).toFixed(3)},${my.toFixed(3)}` : '') +
        'Z'
      );
    }
    case 'bars-h': {
      const h = clamp(0.72 * s, 0.34, 0.94);
      const w = clamp(1.0 * len, 0.55, 1.2);
      return roundedRectPath(cx - w / 2, cy - h / 2, w, h, Math.min(h / 2, 0.32));
    }
    case 'bars-v': {
      const w = clamp(0.72 * s, 0.34, 0.94);
      const h = clamp(1.0 * len, 0.55, 1.2);
      return roundedRectPath(cx - w / 2, cy - h / 2, w, h, Math.min(w / 2, 0.32));
    }
    case 'square':
    default: {
      const w = clamp(s * (hasLeft || hasRight || (!hasTop && !hasBottom) ? len : 1), 0.45, 1.06);
      const h = clamp(s * (hasTop || hasBottom ? len : 1), 0.45, 1.06);
      return `M${(cx - w / 2).toFixed(3)},${(cy - h / 2).toFixed(3)}h${w.toFixed(3)}v${h.toFixed(3)}h-${w.toFixed(3)}z`;
    }
  }
}

function outerEyePath(x: number, y: number, shape: OuterEyeShape): string {
  // 7x7 outer ring with 5x5 inner hole (evenodd)
  switch (shape) {
    case 'circle': {
      const cx = x + 3.5;
      const cy = y + 3.5;
      const outer = `M${cx - 3.5},${cy}a3.5,3.5 0 1,0 7,0a3.5,3.5 0 1,0 -7,0z`;
      const inner = `M${cx - 2.5},${cy}a2.5,2.5 0 1,0 5,0a2.5,2.5 0 1,0 -5,0z`;
      return `${outer}${inner}`;
    }
    case 'rounded':
      return `${roundedRectPath(x, y, 7, 7, 1.8)}${roundedRectPath(x + 1, y + 1, 5, 5, 1.1)}`;
    case 'leaf': {
      const outer =
        `M${x + 2.2},${y}L${x + 7},${y}L${x + 7},${y + 4.8}` +
        `Q${x + 7},${y + 7} ${x + 4.8},${y + 7}L${x},${y + 7}L${x},${y + 2.2}` +
        `Q${x},${y} ${x + 2.2},${y}Z`;
      const inner =
        `M${x + 2.4},${y + 1}L${x + 6},${y + 1}L${x + 6},${y + 4.6}` +
        `Q${x + 6},${y + 6} ${x + 4.6},${y + 6}L${x + 1},${y + 6}L${x + 1},${y + 2.4}` +
        `Q${x + 1},${y + 1} ${x + 2.4},${y + 1}Z`;
      return `${outer}${inner}`;
    }
    case 'leaf-rev': {
      const outer =
        `M${x},${y}L${x + 4.8},${y}Q${x + 7},${y} ${x + 7},${y + 2.2}` +
        `L${x + 7},${y + 7}L${x + 2.2},${y + 7}Q${x},${y + 7} ${x},${y + 4.8}Z`;
      const inner =
        `M${x + 1},${y + 1}L${x + 4.6},${y + 1}Q${x + 6},${y + 1} ${x + 6},${y + 2.4}` +
        `L${x + 6},${y + 6}L${x + 2.4},${y + 6}Q${x + 1},${y + 6} ${x + 1},${y + 4.6}Z`;
      return `${outer}${inner}`;
    }
    case 'cut-corner': {
      const c = 1.65;
      const ic = 1.25;
      const outer =
        `M${x + c},${y}L${x + 7 - c},${y}L${x + 7},${y + c}L${x + 7},${y + 7 - c}` +
        `L${x + 7 - c},${y + 7}L${x + c},${y + 7}L${x},${y + 7 - c}L${x},${y + c}Z`;
      const inner =
        `M${x + 1 + ic},${y + 1}L${x + 6 - ic},${y + 1}L${x + 6},${y + 1 + ic}L${x + 6},${y + 6 - ic}` +
        `L${x + 6 - ic},${y + 6}L${x + 1 + ic},${y + 6}L${x + 1},${y + 6 - ic}L${x + 1},${y + 1 + ic}Z`;
      return `${outer}${inner}`;
    }
    case 'shield': {
      const outer =
        `M${x + 0.8},${y}L${x + 6.2},${y}Q${x + 7},${y} ${x + 7},${y + 0.8}` +
        `L${x + 7},${y + 3.6}Q${x + 7},${y + 7} ${x + 3.5},${y + 7}` +
        `Q${x},${y + 7} ${x},${y + 3.6}L${x},${y + 0.8}Q${x},${y} ${x + 0.8},${y}Z`;
      const inner =
        `M${x + 1.5},${y + 1}L${x + 5.5},${y + 1}Q${x + 6},${y + 1} ${x + 6},${y + 1.5}` +
        `L${x + 6},${y + 3.5}Q${x + 6},${y + 6} ${x + 3.5},${y + 6}` +
        `Q${x + 1},${y + 6} ${x + 1},${y + 3.5}L${x + 1},${y + 1.5}Q${x + 1},${y + 1} ${x + 1.5},${y + 1}Z`;
      return `${outer}${inner}`;
    }
    case 'bracket': {
      // 4 crisp corner L-brackets forming a sleek modern finder frame
      const tl = `M${x},${y}h2.7v1h-1.7v1.7h-1z`;
      const tr = `M${x + 4.3},${y}h2.7v2.7h-1v-1.7h-1.7z`;
      const br = `M${x + 6},${y + 4.3}h1v2.7h-2.7v-1h1.7z`;
      const bl = `M${x},${y + 4.3}h1v1.7h1.7v1h-2.7z`;
      return `${tl}${tr}${br}${bl}`;
    }
    case 'square':
    default:
      return `M${x},${y}h7v7h-7zM${x + 1},${y + 1}h5v5h-5z`;
  }
}

function innerEyePath(x: number, y: number, shape: InnerEyeShape): string {
  // 3x3 eye centered at (x+2, y+2)
  const ix = x + 2;
  const iy = y + 2;
  const cx = ix + 1.5;
  const cy = iy + 1.5;
  switch (shape) {
    case 'circle':
      return `M${cx - 1.5},${cy}a1.5,1.5 0 1,0 3,0a1.5,1.5 0 1,0 -3,0z`;
    case 'rounded':
      return roundedRectPath(ix, iy, 3, 3, 0.85);
    case 'diamond':
      return `M${cx},${iy - 0.15}L${ix + 3.15},${cy}L${cx},${iy + 3.15}L${ix - 0.15},${cy}Z`;
    case 'leaf':
      return (
        `M${ix + 1.2},${iy}L${ix + 3},${iy}L${ix + 3},${iy + 1.8}` +
        `Q${ix + 3},${iy + 3} ${ix + 1.8},${iy + 3}L${ix},${iy + 3}L${ix},${iy + 1.2}` +
        `Q${ix},${iy} ${ix + 1.2},${iy}Z`
      );
    case 'octagon': {
      const c = 0.88;
      return (
        `M${ix + c},${iy}L${ix + 3 - c},${iy}L${ix + 3},${iy + c}L${ix + 3},${iy + 3 - c}` +
        `L${ix + 3 - c},${iy + 3}L${ix + c},${iy + 3}L${ix},${iy + 3 - c}L${ix},${iy + c}Z`
      );
    }
    case 'star':
      // Bold curved 4-point sparkle keeping center solid for scanning
      return (
        `M${cx},${iy - 0.1}` +
        `Q${cx + 0.45},${cy - 0.45} ${ix + 3.1},${cy}` +
        `Q${cx + 0.45},${cy + 0.45} ${cx},${iy + 3.1}` +
        `Q${cx - 0.45},${cy + 0.45} ${ix - 0.1},${cy}` +
        `Q${cx - 0.45},${cy - 0.45} ${cx},${iy - 0.1}Z`
      );
    case 'teardrop':
      return (
        `M${ix},${iy}L${ix + 1.5},${iy}Q${ix + 3},${iy} ${ix + 3},${iy + 1.5}` +
        `Q${ix + 3},${iy + 3} ${ix + 1.5},${iy + 3}Q${ix},${iy + 3} ${ix},${iy + 1.5}Z`
      );
    case 'square':
    default:
      return `M${ix},${iy}h3v3h-3z`;
  }
}

function buildGradientDef(style: QrStyleConfig, total: number, gradId: string): string {
  if (style.colorMode === 'solid') return '';
  if (style.colorMode === 'radial') {
    const c = total / 2;
    return `
      <radialGradient id="${gradId}" cx="${c}" cy="${c}" r="${c}" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${style.fgColor}" />
        <stop offset="100%" stop-color="${style.fgColor2}" />
      </radialGradient>`;
  }
  const rad = (style.gradientAngle * Math.PI) / 180;
  const x1 = 50 - Math.cos(rad) * 50;
  const y1 = 50 - Math.sin(rad) * 50;
  const x2 = 50 + Math.cos(rad) * 50;
  const y2 = 50 + Math.sin(rad) * 50;
  return `
    <linearGradient id="${gradId}" x1="${x1.toFixed(1)}%" y1="${y1.toFixed(1)}%" x2="${x2.toFixed(1)}%" y2="${y2.toFixed(1)}%">
      <stop offset="0%" stop-color="${style.fgColor}" />
      <stop offset="100%" stop-color="${style.fgColor2}" />
    </linearGradient>`;
}

export function buildQrSvg(
  matrix: QrMatrixData,
  style: QrStyleConfig,
  pixelSize = 512,
  includeLogo = true
): string {
  const qz = Math.max(1, Math.min(8, style.quietZone));
  const total = matrix.size + qz * 2;
  const gradId = 'kyur-fg-grad';
  const clipId = 'kyur-logo-clip';
  const fgFill = style.colorMode === 'solid' ? style.fgColor : `url(#${gradId})`;
  const outerEyeFill = style.eyeColorMatch ? fgFill : style.eyeOuterColor;
  const innerEyeFill = style.eyeColorMatch ? fgFill : style.eyeInnerColor;

  // Logo exclusion bounding box in module coordinates
  const logoSize = includeLogo && style.logoDataUrl ? matrix.size * style.logoScale : 0;
  const padModules = logoSize * (style.logoPadding / 100);
  const logoCenter = total / 2;
  const clearHalf = logoSize / 2 + padModules;

  const paths: string[] = [];
  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (!matrix.get(r, c)) continue;
      if (isFinderRegion(r, c, matrix.size)) continue;
      const mx = c + qz;
      const my = r + qz;

      if (logoSize > 0) {
        const cx = mx + 0.5;
        const cy = my + 0.5;
        if (Math.abs(cx - logoCenter) < clearHalf && Math.abs(cy - logoCenter) < clearHalf) {
          continue;
        }
      }

      paths.push(
        modulePath(
          mx,
          my,
          style.moduleShape,
          matrix.get(r - 1, c),
          matrix.get(r, c + 1),
          matrix.get(r + 1, c),
          matrix.get(r, c - 1),
          style.moduleSize ?? 1,
          style.moduleLength ?? 1
        )
      );
    }
  }

  const eyeOrigins: Array<[number, number]> = [
    [qz, qz],
    [qz + matrix.size - 7, qz],
    [qz, qz + matrix.size - 7],
  ];

  const outerPaths = eyeOrigins.map(([x, y]) => outerEyePath(x, y, style.outerEyeShape)).join('');
  const innerPaths = eyeOrigins.map(([x, y]) => innerEyePath(x, y, style.innerEyeShape)).join('');

  let logoDef = '';
  let logoMarkup = '';
  if (includeLogo && style.logoDataUrl && logoSize > 0) {
    const lx = logoCenter - logoSize / 2;
    const ly = logoCenter - logoSize / 2;
    const haloX = logoCenter - clearHalf;
    const haloY = logoCenter - clearHalf;
    const haloSize = clearHalf * 2;

    const haloRadius =
      style.logoMask === 'circle' ? haloSize / 2 : style.logoMask === 'rounded' ? haloSize * 0.2 : 0;
    const logoRadius =
      style.logoMask === 'circle' ? logoSize / 2 : style.logoMask === 'rounded' ? logoSize * 0.18 : 0;

    if (style.logoMask === 'circle') {
      logoDef = `<clipPath id="${clipId}"><circle cx="${logoCenter}" cy="${logoCenter}" r="${logoSize / 2}" /></clipPath>`;
    } else {
      logoDef = `<clipPath id="${clipId}"><rect x="${lx}" y="${ly}" width="${logoSize}" height="${logoSize}" rx="${logoRadius}" ry="${logoRadius}" /></clipPath>`;
    }

    const haloEl =
      style.logoMask === 'circle'
        ? `<circle cx="${logoCenter}" cy="${logoCenter}" r="${haloSize / 2}" fill="${style.logoHaloColor}" />`
        : `<rect x="${haloX}" y="${haloY}" width="${haloSize}" height="${haloSize}" rx="${haloRadius}" ry="${haloRadius}" fill="${style.logoHaloColor}" />`;

    logoMarkup = `${haloEl}<image href="${style.logoDataUrl}" x="${lx}" y="${ly}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})" />`;
  }

  const defs = `${buildGradientDef(style, total, gradId)}${logoDef}`;
  const bgRect = style.bgTransparent
    ? ''
    : `<rect x="0" y="0" width="${total}" height="${total}" fill="${style.bgColor}" />`;

  const density = clamp(style.moduleDensity ?? 1, 0.55, 1);
  const densityAttr = density < 0.999 ? ` fill-opacity="${density.toFixed(2)}"` : '';

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="geometricPrecision">` +
    (defs ? `<defs>${defs}</defs>` : '') +
    bgRect +
    `<path d="${paths.join('')}" fill="${fgFill}"${densityAttr} />` +
    `<path d="${outerPaths}" fill="${outerEyeFill}" fill-rule="evenodd" />` +
    `<path d="${innerPaths}" fill="${innerEyeFill}" />` +
    logoMarkup +
    `</svg>`
  );
}

export async function renderQrToCanvas(
  matrix: QrMatrixData,
  style: QrStyleConfig,
  size: number,
  forceOpaqueBg?: string
): Promise<HTMLCanvasElement> {
  const effectiveStyle = forceOpaqueBg
    ? { ...style, bgTransparent: false, bgColor: style.bgTransparent ? forceOpaqueBg : style.bgColor }
    : style;
  const svgString = buildQrSvg(matrix, effectiveStyle, size, true);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to render QR SVG to image'));
      img.src = url;
    });
    if (typeof img.decode === 'function') {
      try {
        await img.decode();
      } catch {
        // Already loaded via onload
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    if (forceOpaqueBg) {
      ctx.fillStyle = effectiveStyle.bgColor;
      ctx.fillRect(0, 0, size, size);
    } else if (!style.bgTransparent) {
      ctx.fillStyle = style.bgColor;
      ctx.fillRect(0, 0, size, size);
    }
    ctx.drawImage(img, 0, 0, size, size);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
