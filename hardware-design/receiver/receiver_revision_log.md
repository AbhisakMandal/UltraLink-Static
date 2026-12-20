# UltraLink Receiver (RX) — Revision Log

| Revision | Date | Verdict | Summary |
| :---: | :---: | :--- | :--- |
| **`REV 1.0`** | 2026-12-20 | `APPROVED FOR SIMULATION` / `NOT APPROVED FOR POWER-UP` | Initial complete standalone RX design: `TCT40-16R` → `1N4148` clamp → 2-stage `MCP6022-I/P` (~47.6 dB @ 40 kHz, ~22–71 kHz BPF) → `BAT85` clamped voltage-doubler envelope (`τ = 470 µs`) → `LM393P` Schmitt (`0–2.50 V` `V_TH`, `ΔV_H ≈ 103 mV`, `4.7 kΩ` pull-up) → `U_R1` (`D2 INT0`) → `DS_R1` 16×2 LCD + `SW1–SW3` nav buttons. |
