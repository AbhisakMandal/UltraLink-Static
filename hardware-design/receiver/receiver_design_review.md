# UltraLink Receiver (RX) — Engineering Design Review

- **Date:** 2026-12-20 | **Revision:** `REV 1.0` | **Verdict:** **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`**

## Key Review Checks
1. **Why Not `LM393` Directly?** Verified: `LM393` has `±5 mV` max offset and no linear gain stability. Added 2-stage `MCP6022-I/P` (`+47.6 dB` eff. @ 40 kHz).
2. **`MCP6022` vs `LM358`:** `LM358` fails at 40 kHz (`GBW ≈ 1 MHz`). `MCP6022` (`10 MHz`, `7 V/µs`, `5 V` RRIO) maintains `> 21 dB` loop gain per stage.
3. **`LM393` Common-Mode Trap:** On single `5 V`, TI SLCS005 limits `V_ICR` to `0..3.0 V` over temp. Mitigated structurally via `R_R10 = 10 kΩ` top dropper (`V_TH ≤ 2.50 V`).
4. **Envelope Baseline Wander:** Half-wave detector without DC-restore wanders during long `'1'` runs. Mitigated via `D_R3` + `D_R4` (`BAT85`) clamped voltage doubler.
5. **Wide-Band Filter Risk:** `22–71 kHz` passive-corner BPF is simple and insensitive to tolerances for a student prototype, **but** offers less noise selectivity than a narrow-band (`Q ≥ 10`) active Sallen-Key/MFB stage. Logged as `R-Q2` for bench evaluation.
6. **One-Way Discipline:** Verified zero transmit or ACK paths exist on `U_R1`.
