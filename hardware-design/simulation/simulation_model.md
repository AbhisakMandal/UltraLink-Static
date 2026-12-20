# UltraLink Interactive Simulation — Model Architecture

The browser-based simulation (`src/hardware/simulationEngine.ts`) implements **5 coupled analytical / behavioral modes** entirely client-side with zero backend calls:

1. **Mode 1 — Digital Communication:** Reuses existing pure TS `src/core/packet.ts`, `src/core/crc.ts` (`CRC-16/CCITT-FALSE`, `"123456789" → 0x29B1`), and `src/core/fragmentation.ts` (Unicode-safe `≤ 64 B` hardware packetization, never truncating).
2. **Mode 2 — Transmitter Signal:** Generates `D9 (OC1A)`, `D10 (OC1B)`, and differential `V_XD1 = TX_A − TX_B` waveforms for OOK bursts with exact Timer1 period/cycle calculations.
3. **Mode 3 — Receiver Detection:** Behavioral chain: attenuated 40 kHz sine burst + Gaussian noise → 2-stage `MCP6022` gain/BPF roll-off (`|H_HP|·|H_LP|`) → `BAT85` clamped doubler envelope (`τ = R_env·C_env`) → `LM393P` Schmitt comparator (`V_TH`, hysteresis `ΔV_H`) → majority-sampled bit recovery → frame decode & CRC check.
4. **Mode 4 — Complete TX–Channel–RX:** Connects Modes 1–3 sequentially end-to-end (step-by-step / play / pause / resume / stop / reset) with optional injected noise, bit errors, packet loss, and timing jitter. Strictly one-way (`TRANSMISSION COMPLETE — RECEIVER STATUS UNKNOWN` on TX side; independent decode status on RX side).
5. **Mode 5 — Power & Thermal Calculator:** Analytical calculations for `NCP1117ST50T3G` (`P_D`, `T_J`, headroom), `TC4427AEPA` (`I_pk`, `I_1,rms`, `P_cap`, `ΔT`), and `R10`/`R11` normal vs dead-short dissipation.

Every numeric output carries an explicit provenance tag: `SIMULATED`, `ANALYTICAL ESTIMATE`, `DATASHEET-BASED`, `USER-DEFINED`, `HARDWARE-MEASURED` (never emitted by software!), or `NOT AVAILABLE`.
