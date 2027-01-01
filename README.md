# KyuR — Offline QR Studio & Safe Scanner PWA

> **Brand:** BP Atelier (`bp-atelier.github.io`)  
> **Architecture:** 100% client-side, zero backend, zero login, zero ads, offline-first PWA

## Features

- **Customizable QR Studio (`Create`):**
  - Sticky live preview on mobile (~35–40% height) with scrollable tabs (`Content`, `Shapes`, `Colors`, `Logo`).
  - Payload builders: **URL**, **Plain Text**, **Wi-Fi**, **UPI Payment**, **Email**, **SMS**, and **vCard**.
  - Custom body module shapes (`square`, `rounded`, `dots`, `classy-rounded`, `bars-h`, `bars-v`) and independent outer/inner finder eye shapes (`square`, `rounded`, `circle`, `leaf` / `diamond`).
  - Solid, linear, and radial gradients, transparent background option, and quick palettes.
  - Local center logo upload with mask shape, padding halo, and automatic Error Correction (`Q`/`H`) guidance.
  - Live WCAG luminance contrast & density scannability indicator.
  - One-click **Self-Test** decode check before export.
  - Export **PNG** (`512px`, `1024px`, `2048px`), **SVG**, and **Clipboard PNG** (with automatic download fallback).

- **Safe Offline Scanner (`Scan`):**
  - Native `BarcodeDetector` when supported, with lazy-loaded `jsQR` fallback for cross-browser offline scanning.
  - Offline image-upload decoding for screenshots (PNG/JPG/WebP).
  - Corner-bounding overlay canvas, brief lock-and-convert animation (respects `prefers-reduced-motion`), and optional haptics.
  - **View First** safety sheet that never auto-opens links, highlights the **root domain** for URLs, parses UPI/Wi-Fi/vCard details, and shows a verification tip.

- **Local Persistence (`History`):**
  - `IndexedDB` stores scan history (pin, search, delete, clear unpinned) and saved QR presets.
  - `localStorage` stores theme, language (`en` / `hi`), haptics, and default ECC.
  - JSON backup export/import.

## Design Trade-offs

- **Offline Root-Domain Extraction:** Uses a compact built-in list of common two-part public suffixes (e.g., `.co.in`, `.co.uk`, `.com.au`) rather than bundling the full Public Suffix List to keep the PWA payload lean.
- **Lazy-loaded JS Fallback Decoder:** `jsqr` is dynamically imported only when native `BarcodeDetector` is unavailable or fails, keeping the initial bundle fast.
- **SVG-to-Canvas Rasterization:** PNG export and Self-Test render the exact same custom SVG string to `<canvas>`, guaranteeing visual parity between preview and exported files.
- **PWA Icons:** Crisp vector SVG icons are used for fast caching and sharp rendering across densities.

## Development

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

Configured with Vite `base: '/KyuR/'` and `.github/workflows/deploy.yml` for GitHub Pages deployment.
