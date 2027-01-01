# KyuR — QR codes that look sharp and scan safely.

Most free QR sites want your email, slap a tracker behind your link, or spit out a fuzzy black-and-white square that fails the moment you print it. **KyuR** flips that script: it's an offline QR studio and a "view first" scanner that runs completely inside your browser, with zero accounts and zero servers watching what you encode.

## Why It Hits Different

Open KyuR and you're straight into a live preview—no landing page, no signup wall. Pick a shape, tweak a gradient, drop in a logo, and watch every pixel update instantly at full crispness. Switch to the **Scan** tab and it never ambushes you by auto-opening a sketchy link: you always see the **root domain** or parsed payment details first.

It feels less like a throwaway web utility and more like a pocket workshop that respects your eyes and your privacy.

## What's Inside

- **7 Built-in Payload Builders:** Generate QR codes for **URL**, **Plain Text**, **Wi-Fi**, **UPI Payment**, **Email**, **SMS**, and **vCard** contacts—no manual string formatting.
- **18 Curated Design Presets:** Start with one tap from palettes like *Teal Atelier*, *Indigo Dusk*, *Midnight Boba*, *Emerald Grove*, *Obsidian Night*, and *Pine Darkroom*, then tweak anything you want.
- **Deep Shape Customization:** Mix **6 body module styles** (`square`, `rounded`, `dots`, `classy-rounded`, `bars-h`, `bars-v`) with **8 outer finder frames** and **8 inner finder eyes**, plus fine sliders for **Module Size**, **Module Length**, and **Ink Density**.
- **Color & Gradient Control:** Solid colors, linear and radial gradients, independent finder eye colors, transparent backgrounds, and quick palettes—all paired with live **WCAG contrast ratio** checks.
- **Local Center Logos:** Drop in a brand mark or icon straight from your device. Choose cutout mask shape and halo padding, and KyuR automatically nudges Error Correction up to **H (30%)** so scanners recover obscured modules.
- **Self-Test & One-Click Quick-Fix:** Test your styled QR right before exporting. If contrast or camera distance trips up the decoder, **Quick-Fix** finds the smallest adjustment (margin, slider tweak, hue-preserving contrast nudge, or logo sizing) that passes—while keeping your content, frame, eye, and body shape intact.
- **Crisp Vector & Raster Exports:** Download **SVG** or **PNG** (`512px`, `1024px`, `2048px`), or copy the PNG straight to your clipboard.
- **View First Safe Scanner:** Uses native `BarcodeDetector` with a lazy-loaded `jsQR` fallback for cross-browser offline scanning. Supports live camera (with flip & torch where available) and **image upload** for screenshots. URLs highlight the **root domain**, UPI/Wi-Fi/vCard payloads are parsed cleanly, and unsafe URI schemes are blocked.
- **Local History & Backup:** Pin, search, and manage scans and saved presets in `IndexedDB`. Export or import everything as a plain JSON backup anytime.

### Little Details You'll Notice

- **Zero-flash Dark & Light Mode:** Theme loads before React hydrates, so switching tabs never blinds you.
- **Bilingual UI:** Flip between **English** and **Hindi** anytime from Settings.
- **Tactile Feedback:** Optional gentle haptic pulse when locking onto a QR code, plus `prefers-reduced-motion` support.
- **Same-SVG Export Parity:** What you see in the live preview is the exact SVG rasterized for PNG export and Self-Test—no surprises after downloading.

## Zero-Friction Trust

- **100% Offline-First:** Cached on your device with zero runtime network caching.
- **No Login, No Ads, No Tracking:** Zero backend, zero analytics, zero link shorteners.
- **Local-Only Data:** Logos, scan history, presets, and settings never leave your device.
- **Installable PWA:** Add to your home screen for an app-like experience in seconds.

## Made For Moments Like This

- **Setting up a shop counter or freelancer card:** Build a clean, branded UPI or vCard QR with your logo, run Self-Test, and export a print-ready `2048px` PNG or SVG.
- **Sharing home Wi-Fi with guests:** Generate a scannable Wi-Fi QR in seconds instead of reading a 16-character password across the room.
- **Checking a random table QR before trusting it:** Scan it in KyuR (or upload a screenshot) to inspect the real root domain or UPI ID before tapping open.

## Screenshot Walkthrough

![KyuR Create studio in light mode with a live styled QR preview](./01-hero.png)

![UPI payment builder updating the live QR code instantly](./02-core-flow.png)

![Custom body modules, finder eye shapes, and live scannability Self-Test](./03-standout-feature.png)

![Dark mode with curated Obsidian Night preset styling](./04-theme-or-customization.png)

![Privacy-first offline scanner keeping camera processing strictly on-device](./05-payoff.png)
