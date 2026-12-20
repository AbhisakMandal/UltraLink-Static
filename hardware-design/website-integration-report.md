# UltraLink — Hardware Design Website Integration Report

> **Date:** 2026-12-20  
> **Repository:** `D:\MEGA PROJECT\UltraLink-Static`  
> **Original Full Project (`D:\MEGA PROJECT\Digital Communication`):** **Untouched (never accessed or modified).**  
> **Physical Verification Status:** **NONE PERFORMED — NOT APPROVED FOR POWER-UP.**

---

## 1. Phase 1 Audit Findings

- **Frontend Stack:** React 18.3.1, TypeScript 5.6.3, Vite 6.4.6 (`base: "/UltraLink-Static/"`, hash routing `#/<moduleKey>`), Tailwind CSS 3.4.17, Recharts 2.15.0, Lucide icons, Vitest 4.1.12.
- **Actual files discovered in `hardware-design/`:** 22 Markdown documents + 8 schematic assets (4 SVGs + 4 PNGs across `transmitter/` [`REV 1.0` & `REV 1.1`], `receiver/` [`REV 1.0`], `system/` [`REV 1.0`], `simulation/`, and `shared/`).
- **Audit fix applied:** Removed dangling mention of non-existent `simulation_parameters.md` — `src/hardware/docRegistry.ts` now maps strictly to the **22 real `.md` files** present on disk, enforced by automated test `src/test/hardwareDocs.test.ts`.
- **Static asset sync:** All 8 SVG/PNG schematics are synced to `public/hardware-design/` and all 22 `.md` documents are synced to `public/hardware-design/docs/` so every asset resolves cleanly under GitHub Pages `/UltraLink-Static/` subpath with zero backend dependency.

---

## 2. Pages Created & Integrated (`HARDWARE DESIGN` Nav Group)

1. **`Hardware Overview` (`#/hw-overview`)** — `src/pages/HardwareOverviewPage.tsx`: Project architecture, light/dark-compatible inline SVG one-way block diagram (`TX → Ultrasonic Channel → RX`), main component overview table, honest verification status, and navigation cards to all sections.
2. **`Transmitter Design` (`#/tx-circuit`)** — `src/pages/HardwareCircuitPage.tsx`: Latest `REV 1.1` schematic + **`Compare REV 1.0`** toggle (preserving `REV 1.0`!), zoom/pan/fullscreen SVG+PNG viewer, clickable component inspector, plus live rendered Markdown tabs (`BOM`, `Pin Mapping`, `Design Notes`, `Engineering Review`, `Revision Log`, `Validation`).
3. **`Receiver Design` (`#/rx-circuit`)** — `src/pages/HardwareCircuitPage.tsx`: Complete standalone `REV 1.0` RX schematic, inspector, and live Markdown tabs (`BOM`, `Pin Mapping`, `Design Notes`, `Engineering Review`, `Revision Log`, `Validation`).
4. **`Complete System Design` (`#/system-circuit`)** — `src/pages/HardwareCircuitPage.tsx`: Two electrically independent UNO R3 stations across an air-only acoustic channel (explicit `NO ACK` barrier), plus tabs for `Architecture`, `Signal Flow`, `System BOM`, and `Validation`.
5. **`Simulation Lab` (`#/hw-simulation`)** — `src/pages/HardwareSimulationPage.tsx`: 3-column interactive workbench (Left: categorized parameters + feasibility badges + explanation modals; Centre: 5 modes, playback controls, presets, profiles, TX/RX/BPF waveforms, `"Why can't this parameter be changed?"` panel, fragmentation table; Right: calculated metrics with formulas/provenance, warnings, CSV/JSON export).
6. **`Component Reference` (`#/hw-components`)** — `src/pages/ComponentReferencePage.tsx`: Searchable datasheet ratings table across TX, RX, and shared components.
7. **`Engineering Notes & Docs` (`#/hw-notes`)** — `src/pages/EngineeringNotesPage.tsx`: Interactive Markdown Document Viewer covering all 22 real `.md` files with download buttons, atomic Timer1 `REV 1.1` snippet, and manual pre-power-up checklist.

---

## 3. Existing Files Modified (Minimal, Non-Breaking)
- `src/types/navigation.ts` — added `Hardware Design` category and 7 `ModuleKey` entries (`hw-overview`, `tx-circuit`, `rx-circuit`, `system-circuit`, `hw-simulation`, `hw-components`, `hw-notes`).
- `src/services/moduleRegistry.ts` — registered the 7 modules while keeping all 14 existing modules unchanged.
- `src/components/Sidebar.tsx` — added `HARDWARE DESIGN` nav group with icons.
- `src/App.tsx` — wired routes to the new pages.

---

## 4. New Reusable Components & Modules
- `src/components/CircuitViewer.tsx` — zoom/pan/fit/fullscreen schematic viewer, SVG/PNG downloads, `REV 1.0` comparison toggle, clickable RefDes hotspots, component inspector panel.
- `src/components/DocumentViewer.tsx` — dependency-free, XSS-safe React Markdown renderer (headings, GFM tables, fenced code blocks, blockquotes, lists, hr, inline formatting, links), revision/date/status metadata badges, untested warnings, and `.md` download button.
- `src/hardware/types.ts`, `src/hardware/docRegistry.ts`, `src/hardware/circuitData.ts`, `src/hardware/parameterCatalog.ts`, `src/hardware/simulationEngine.ts`.

---

## 5. Simulation Parameters, Locked Items & Equations

- **Implemented adjustable parameters (5 categories):**
  - *Communication:* UTF-8 payload text (fragments > 64 B, never truncates), modulation method (`OOK` hardware baseline; `ASK`/`FSK` simulation-only), carrier frequency (35–45 kHz), bit rate (10–2000 bps), preamble length (1–8 B), CRC error injection demo, inter-bit guard (0–5 ms), inter-packet delay (0–200 ms), OOK duty (20–100%).
  - *TX Electrical:* `+V_DRV` (4.5–18 V), damping `R10=R11` (0–220 Ω), resistor power rating (0.125–1 W), `C_0` (1500–3500 pF), assumed `R_m` (300–2500 Ω), supply ripple assumption (0–500 mV).
  - *RX Electrical:* Direct echo amplitude (0.05–20 mVrms), nominal 2-stage gain (10–500×), `C_R1` (1–100 nF), `f_HP` (1–35 kHz), `f_LP` (45–150 kHz), `V_TH` (0.05–3.5 V, flags `> 2.50 V` / `> 3.0 V`), hysteresis `ΔV_H` (10–400 mV), pull-up `R_R13` (1–47 kΩ), noise `σ` (0–5 mVrms), oversampling (4–32 S/bit).
  - *Acoustic Channel:* Path-loss toggle, distance (0.05–5.0 m), attenuation (0.2–10 dB/m), ambient noise, beam alignment (0.1–1.0), bit error prob, packet loss prob, timing jitter.
  - *Power & Thermal:* Adapter voltage (6–20 V), `+5V` load (30–250 mA), ambient temp (0–60°C), `NCP1117 R_θJA` (60–180 °C/W).
- **Locked / non-adjustable parameters (`"Why can't this parameter be changed?"`):**
  - `D9`/`D10`/`D2` hardware pin assignments (`FIXED BY HARDWARE`).
  - Sync word `0xD391` & `64 B` hardware payload cap (`FIXED BY HARDWARE`).
  - `VREF_2V5` mid-rail divider & `NCP1117` `5.0 V` fixed output (`FIXED BY HARDWARE`).
  - `F1` `MF-R050/RXEF050` hold current `500 mA` (`FIXED BY HARDWARE`).
  - `TCT40-16T` max continuous voltage & `±30%` `C_0` tolerance (`REQUIRES PHYSICAL MEASUREMENT`).
  - Full SPICE transient ripple & room multipath acoustics (`NOT SIMULATABLE IN THIS ENVIRONMENT`).
- **Equations implemented:** Timer1 CTC `f_c = 16 MHz / (2·(1 + OCR1A))`, framing/airtime/throughput, CRC-16/CCITT-FALSE (`"123456789" → 0x29B1`), differential fundamental `V1,rms = (4/π)·V_DRV/√2`, BVD `|Z_XD1| = ((1/R_m)² + (1/X_C0)²)^(-1/2)`, `I_pk`, `P_cap = 4·C_0·V²·f`, `R10/R11` normal & dead-short power, `NCP1117` `P_D` & `T_J`, `TC4427A` `P_D` & `T_J`, 1st-order RC BPF Bode magnitude `10–100 kHz`, `τ_env = R_8·C_6 = 470 µs`, non-coherent AWGN OOK BER estimate `Pe ≈ 0.5·exp(-SNR_lin/4)`, and free-field illustrative path loss.

---

## 6. Verification & Test Results
- **TypeScript (`npm.cmd run typecheck`):** **PASS** (0 errors).
- **Vitest (`npm.cmd test -- --run`):** **PASS** — **6 test files, 23/23 tests passed** (`hardwareDocs.test.ts` [1], `hardwareSimulation.test.ts` [6], `communicationEngine.test.ts` [5], `phase3SignalAnalysis.test.ts` [4], `App.test.tsx` [2], `staticShowcase.test.tsx` [5]).
- **Production Build (`npm.cmd run build`):** **PASS** (`dist/index.html` = `0.87 kB`, CSS = `37.79 kB`, JS = `930.21 kB` gzip `254.31 kB`, `DIST_MD_COUNT = 22`, `DIST_SCHEM_COUNT = 8`).
- **Live Preview HTTP Probe (`vite preview` under `/UltraLink-Static/`):** **PASS** — index HTML, all schematics (`TX REV 1.0`, `TX REV 1.1`, `RX REV 1.0`, `System REV 1.0` SVGs/PNGs), and sampled `.md` docs returned **HTTP 200**.
- **Not Executed:** Full interactive Chromium DevTools click-through / mobile visual audit / console trace across live hosted GitHub Pages was not executed in this offline sandbox.

---

## 7. Known Limitations & Remaining Engineering Risks
- **Physical verification:** ZERO physical hardware assembly, oscilloscope captures, or acoustic measurements have been performed. No item is marked `PHYSICALLY TESTED`.
- **TX Blocker `F-01`:** Verify physical aluminum can stamp (`TCT40-16T` vs `TCT40-16R`), vendor PDF, `C_0`, and shell-to-pin isolation before any power-up.
- **RX Risks:** Ambient 40 kHz noise floor and `22–71 kHz` BPF selectivity are unverified on the bench; no communication range is claimed.
- **Software Limitations:** Behavioral simulation is not SPICE; Recharts logs expected `width(0)/height(0)` warnings in `jsdom`; Vite emits a non-fatal single-chunk size warning (> 500 kB); manual interactive browser visual check in Dark/Light & mobile breakpoints is recommended when deploying live to GitHub Pages.
