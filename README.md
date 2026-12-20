# UltraLink Static Showcase

Interactive, **100% browser-based** public demonstration of **UltraLink** — a strictly one-way ultrasonic digital text communication system (`TX → Ultrasonic Channel → RX`).

> **Notice:** *UltraLink Static Showcase — Interactive browser-based demonstration. Physical hardware communication is not connected in this hosted version.*

This repository is completely independent from the full **UltraLink** engineering/hardware workspace (Python + FastAPI + SQLite + PySide6 + Arduino UNO R3 firmware).

## Highlights

- **Zero backend required**: Runs entirely in the browser with no Python, FastAPI, SQLite, or localhost server.
- **All 14 modules interactive**: Dashboard, Live Messaging, Transmitter Monitor, Receiver Monitor, Message History, Packet Analyzer, Signal Analyzer, Error Analysis, Performance Monitor, Experiment Lab, Data Logger, Hardware Configuration, Documentation, and Settings.
- **Genuine TypeScript communication engine**: UTF-8 encoding, Phase 2 binary packet framing (`PREAMBLE | SYNC | LENGTH | SEQUENCE | PAYLOAD | CRC-16`), golden CRC-16/CCITT-FALSE (`"123456789" → 0x29B1`), Unicode-safe `<= 64 B` hardware fragmentation & reassembly, OOK/ASK/FSK modulation, FFT, SNR, and unsmoothed BER experiments.
- **Local browser persistence & exports**: Seeded deterministic `SIMULATED` demonstration dataset stored in `localStorage`, plus client-side Blob CSV/JSON downloads and a **Reset demonstration data** button in **Settings**.
- **Honest provenance**: Separates `SIMULATED`, `MANUAL`, `MOCK`, and `HARDWARE` (disconnected/unavailable) states. Never claims physical ultrasonic transmission has occurred or shows fake return ACKs.
- **Light & Dark themes**: Calm layered ivory Light mode (default) and softened charcoal Dark mode with muted lavender accents and `prefers-reduced-motion` support.

## Local Development

```bash
npm install
npm run dev
```

Vite serves locally at `http://127.0.0.1:5174/UltraLink-Static/`.

## Checks & Production Build

```bash
npm run typecheck
npm test -- --run
npm run build
npm run preview
```

## Deploy for Free on GitHub Pages

1. Create a new GitHub repository named **`UltraLink-Static`**.
2. Push this folder's contents to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial UltraLink Static Showcase"
   git branch -M main
   git remote add origin https://github.com/<your-username>/UltraLink-Static.git
   git push -u origin main
   ```
3. In GitHub, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
4. The included `.github/workflows/deploy.yml` runs `npm ci`, typecheck, tests, Vite build (`base: "/UltraLink-Static/"`), and deploys automatically to:
   `https://<your-username>.github.io/UltraLink-Static/`

## Honest Limitations

- Physical Arduino UNO R3 serial communication is unavailable in static GitHub Pages hosting.
- Acoustic path-loss calibration (`distance_vs_psr`) is intentionally blocked pending real bench data.
- Physical ultrasonic bench testing (Tests A–H) has **not** been performed in the full hardware project yet.
- Data is stored per-browser in `localStorage`; clearing browser site data resets custom runs back to the seeded demo dataset.
