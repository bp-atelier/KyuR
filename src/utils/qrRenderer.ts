import type {
  InnerEyeShape,
  ModuleShape,
  OuterEyeShape,
  QrStyleConfig,
} from '../types/kyur';
import { isFinderRegion, type QrMatrixData } from './qrMatrix';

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
  hasLeft: boolean
): string {
  switch (shape) {
    case 'dots': {
      const cx = x + 0.5;
      const cy = y + 0.5;
      const r = 0.44;
      return `M${cx - r},${cy}a${r},${r} 0 1,0 ${r * 2},0a${r},${r} 0 1,0 -${r * 2},0z`;
    }
    case 'rounded':
      return roundedRectPath(x + 0.06, y + 0.06, 0.88, 0.88, 0.28);
    case 'classy-rounded': {
      const tl = !hasTop && !hasLeft ? 0.36 : 0;
      const tr = !hasTop && !hasRight ? 0.36 : 0;
      const br = !hasBottom && !hasRight ? 0.36 : 0;
      const bl = !hasBottom && !hasLeft ? 0.36 : 0;
      return (
        `M${x + tl},${y}` +
        `L${x + 1 - tr},${y}` +
        (tr ? `Q${x + 1},${y} ${x + 1},${y + tr}` : '') +
        `L${x + 1},${y + 1 - br}` +
        (br ? `Q${x + 1},${y + 1} ${x + 1 - br},${y + 1}` : '') +
        `L${x + bl},${y + 1}` +
        (bl ? `Q${x},${y + 1} ${x},${y + 1 - bl}` : '') +
        `L${x},${y + tl}` +
        (tl ? `Q${x},${y} ${x + tl},${y}` : '') +
        'Z'
      );
    }
    case 'bars-h':
      return roundedRectPath(x, y + 0.14, 1.0, 0.72, 0.32);
    case 'bars-v':
      return roundedRectPath(x + 0.14, y, 0.72, 1.0, 0.32);
    case 'square':
    default:
      return `M${x},${y}h1v1h-1z`;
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
    case 'square':
    default:
      return `M${x},${y}h7v7h-7zM${x + 1},${y + 1}h5v5h-5z`;
  }
}

function innerEyePath(x: number, y: number, shape: InnerEyeShape): string {
  // 3x3 eye centered at (x+2, y+2)
  const ix = x + 2;
  const iy = y + 2;
  switch (shape) {
    case 'circle': {
      const cx = ix + 1.5;
      const cy = iy + 1.5;
      return `M${cx - 1.5},${cy}a1.5,1.5 0 1,0 3,0a1.5,1.5 0 1,0 -3,0z`;
    }
    case 'rounded':
      return roundedRectPath(ix, iy, 3, 3, 0.85);
    case 'diamond': {
      const cx = ix + 1.5;
      const cy = iy + 1.5;
      return `M${cx},${iy - 0.15}L${ix + 3.15},${cy}L${cx},${iy + 3.15}L${ix - 0.15},${cy}Z`;
    }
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
          matrix.get(r, c - 1)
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

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="geometricPrecision">` +
    (defs ? `<defs>${defs}</defs>` : '') +
    bgRect +
    `<path d="${paths.join('')}" fill="${fgFill}" />` +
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
