# Screen Check

Live site: [https://peterkuo.github.io/screen-check/](https://peterkuo.github.io/screen-check/)
Directory: [More apps by TaiOne](https://peterkuo.github.io/webApps/)

A minimalist, precision-colorimeter display inspection lightboard built for checking new or second-hand screens. Zero external runtime dependencies, 100% offline-ready, zero uploads, and no accounts or ads.

## Inspection Patterns

1. **Pure White (`#FFFFFF`)** — Uniformity, tint shift, dust, and bright spots.
2. **Pure Black (`#000000`)** — Backlight bleed, IPS glow, clouding, and stuck bright pixels.
3. **Pure Red (`#FF0000`)** — Red subpixel integrity and dead/stuck dots.
4. **Pure Green (`#00FF00`)** — Green subpixel integrity and dead pixels.
5. **Pure Blue (`#0000FF`)** — Blue subpixel integrity and emitter wear.
6. **256-Step Grayscale & Uniform Gray** — True integer 0–255 luminance steps (`H` / `V`) for banding and black crush, plus uniform `50%` mid-gray (burn-in / DSE) and `5%` dark-gray (OLED mura / uniformity).
7. **Checkerboard Contrast** — High-precision `8×8`, `16×16`, or native `1px` physical-pixel checkerboard for ANSI contrast, sharpness, and inversion crosstalk.
8. **Geometry Grid** — Exact 1px edge border, centered crosshair, concentric aspect-ratio circles, and corner brackets (dark or light polarity).

Focused strictly on display hardware inspection (no color-blindness or vision-acuity tests).

## Controls & Shortcuts

- **Swipe left / right** on the inspection surface (or use `←` / `→` / `1`–`8`) to switch patterns.
- **Tap the open surface** (or press `H` / `Space` / `Esc`) to toggle the floating translucent HUD for 100% unobstructed edge-to-edge inspection.
- **Fullscreen** button (`F`) expands to full display where supported.
- **Sub-options** (`O`) cycle Grayscale modes (`H` / `V` / `50%` / `5%`), Checkerboard density (`8×8` / `16×16` / `1px`), and Geometry Grid polarity (`Dark` / `Light`).
- **Share** lives inside **?** Help (keeps the inspection canvas minimal).
- **Keep screen awake** preference inside **?** Help uses the standard Screen Wake Lock API (no silent audio).
- Optional URL fragment deep-link: `#mode=white|black|red|green|blue|gray|checker|grid`.

## Page Views & Privacy

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/screen-check/` using a fixed title and random cache buster. URL parameters, fragments, preferences, and user actions are excluded. Local previews, offline launches, and downloaded HTML files skip counting. No camera, microphone, or personal data is collected.

## Updates, Offline Use & Installation

Browser tabs check for updates when opened or reloaded. Installed home-screen apps maintain an isolated copy and update only when you choose **? → Check for updates and install**.

With the page focused, press `Ctrl+S` / `⌘S` or select **? → Download offline HTML** to save a standalone single-file copy that never updates itself even online.

- **iPhone / iPad**: In Safari, tap Share → Add to Home Screen → Add.
- **Android**: In Chrome, open the ⋮ menu and choose Install or Add to Home screen.

Supports 18 languages (Automatic uses the browser’s primary language, falling back to English if unsupported). Only language choice and display pattern preferences are stored locally in `localStorage`.

## Version History

Open **?** and expand **Version history** while online to open or download earlier releases in isolated tabs without affecting the current app.

## Development

Requires Node.js 22.15+ (or 24+) and Git.

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author & License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
