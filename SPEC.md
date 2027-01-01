# `SPEC.md` — Offline QR Studio & Safe Scanner PWA

> **Brand:** BP Atelier (`bp-atelier.github.io`)
> **Architecture:** 100% client-side, zero backend, zero login, zero ads, offline-first PWA
> **Stack:** React, TypeScript, Vite, local `IndexedDB` + `localStorage`
> **Localization:** English (`en`) and Hindi (`hi`) toggle
> **Themes:** Clean Light Mode and Classy Dark Mode (matching BP Atelier storefront styling)

---

## 1. Product Goal & Scope

Build a fast, trustworthy, offline Progressive Web App with two core modes:

1. **Scanner (Reader):** Live camera decoding with corner-bounding overlay, conversion animation, and a "View First" safety sheet before opening links or acting on payloads.
2. **Studio (Customizable QR Maker):** Real-time split-screen editor inspired by QR Code Monkey (module shapes, finder/eye shapes, gradients, center logos, contrast/scannability guardrails, PNG/SVG export, and saved local presets).

### Explicitly Out of Scope (v1)

* Mascot rigs, 3D shaders, sprite atlases, or character voice packs.
* Server-side dynamic QR redirects, accounts, analytics, or cloud sync.
* Native mobile wrappers required for baseline use (keep optional Android APK supporter packaging outside the core spec).

---

## 2. Information Architecture & Layout

### Top Bar

* Mode switcher: **Scan** | **Create** | **History**
* Quick toggles: **EN / HI** language switch, **Light / Dark** theme toggle, offline-ready badge.

### Mobile Split-Screen Layout (Vertical Viewports)

* **Create Mode:**
* **Sticky Preview Zone (~35–40% height):** Live QR preview on a neutral/contrasting pad, scannability status pill (`Safe`, `Check Contrast`, `High Density`), and quick **PNG / SVG / Copy** actions.
* **Scrollable Controls Zone (~60–65% height):** Sub-tabs for **Content**, **Modules & Eyes**, **Colors & Gradients**, and **Logo**.


* **Scan Mode:**
* Full-bleed camera viewport with torch toggle (when supported), camera flip, and **Upload Image** fallback.
* Floating corner-bracket overlay that tracks detected QR coordinates and runs a brief lock-and-convert animation.



### Desktop Layout

* Two-column workspace (left preview + export bar; right tabbed customization controls) with identical state and history drawers.

---

## 3. Functional Requirements

### 3.1 QR Scanner & Safety Sheet

* **Detection Engine:** Prefer native `BarcodeDetector` when available; fall back cleanly to a client-side JS decoder (`jsQR` or `@zxing/browser`) for cross-browser offline support.
* **Image File Scan:** Support PNG/JPG/WebP upload so users can decode screenshots offline.
* **Bounding Overlay & Animation:**
* Render detected corner points on an aligned `<canvas>`/SVG overlay.
* On lock: pause frame briefly, pulse corners inward (~200–300 ms), play a subtle conversion state, and trigger `navigator.vibrate?.(30)` (with a mute/haptic toggle).


* **"View First" Safety Sheet (No Auto-Open):**
* Display raw decoded text immediately.
* **URLs:** Parse and highlight the **root/registrable domain** separately from path/query params; show a concise verification tip (e.g., check spelling, sender, and payment/login context before opening).
* **UPI / Payment URIs:** Parse VPA, payee name, and amount (if present); provide Copy UPI ID and warning to verify recipient.
* **Wi-Fi (`WIFI:`):** Parse SSID, security type, and password with one-tap copy.
* **Contacts (`BEGIN:VCARD`) / Plain Text:** Copy or download `.vcf` / `.txt`.
* Actions: **Copy**, **Open in Browser** (URLs only, after confirmation), **Save to History**, **Dismiss / Scan Again**.



### 3.2 Customizable QR Maker

* **Payload Types:** URL, Plain Text, Wi-Fi, UPI Payment, Email, SMS, vCard.
* **Matrix Generation:** Deterministic client-side QR matrix builder supporting Error Correction Levels `L`, `M`, `Q`, `H`.
* **Visual Customization:**
* **Body / Module Shapes:** Square, rounded, dots, class-rounded, horizontal/vertical bars.
* **Outer Finder Frame & Inner Eye Shapes:** Independent shape presets.
* **Color & Gradients:** Solid foreground, linear gradient, radial gradient (with angle/stop controls), transparent or solid background.
* **Center Logo:** Upload local image (auto-scaled, optional circular/rounded cutout mask, padding halo). When a logo is active, automatically nudge error correction toward `Q`/`H`.


* **Live Scannability Guardrail:**
* Compute luminance contrast between foreground/gradient stops and background/logo halo.
* Surface non-blocking `Safe` / `Low Contrast` / `Dense` guidance; allow override with an explicit warning.


* **Self-Test Decode:** Optional one-click or automatic background decode check on the rendered canvas to catch unreadable styles before export.

### 3.3 Export & Local Persistence

* **Exports:**
* **SVG:** Clean vector output preserving custom module/eye paths and gradients where feasible.
* **PNG:** Export at selectable resolutions (`512px`, `1024px`, `2048px`).
* **Clipboard:** Copy rendered PNG via `ClipboardItem` when supported, with download fallback.


* **Local Storage (`IndexedDB` + `localStorage`):**
* `scans`: Recent decoded payloads, type, timestamp, pinned flag.
* `presets`: Saved QR styles (shapes, colors, logo reference) and recent drafts.
* `settings`: Language (`en` | `hi`), theme (`light` | `dark`), haptics, default ECC, safety-tip visibility.
* Include **Clear History** and **Export/Import JSON backup** controls.



---

## 4. PWA, Performance & Security Requirements

* **Offline Cache:** Precaching app shell, fonts/icons, and decoder/generator assets via Vite PWA / Service Worker; instant cold start with zero flash of unstyled content.
* **Permissions Hygiene:** Request camera permission only when entering Scan mode or tapping Start Camera; explain why clearly in EN/HI.
* **Safe Link Handling:** Always use `rel="noopener noreferrer"` on external links; never execute embedded HTML/JS from scanned payloads.
* **Bundle Discipline:** Keep initial JS lean; lazy-load heavy image-upload decoder paths if needed.

---

## 5. Bilingual Copy & Edge Cases

* Complete `en` and `hi` string dictionaries (avoiding raw untranslated keys in UI).
* Handle empty inputs, oversized payloads (ECC capacity warnings), camera-denied states, non-QR barcodes (graceful "Not a QR code" message), and `prefers-reduced-motion` (shorten/disable lock pulse).

---

## 6. Phased Build Plan

1. **Scaffold & Design Tokens:** Vite + React + TS, EN/HI i18n, Light/Dark themes, PWA manifest & service worker.
2. **QR Engine & Split-Screen Studio:** Matrix builder, module/eye/gradient/logo renderer, contrast checker, PNG/SVG export.
3. **Scanner & Safety Sheet:** Camera stream, `BarcodeDetector` + JS fallback, corner overlay, conversion animation, payload parsers.
4. **Persistence & Polish:** `IndexedDB` history/presets, self-test decode verification, accessibility, mobile layout QA.

---