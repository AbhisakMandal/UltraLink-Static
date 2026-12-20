# UltraLink Receiver (RX) — Validation & Bench Test Plan

> **Status:** `REV 1.0` — **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`**.  
> **No physical assembly, SPICE run, or acoustic testing has been performed yet.**

## 1. Static / Datasheet Verification Matrix
| # | Check | Result | Basis |
| :-: | :--- | :---: | :--- |
| 1 | Zero `U_R1` pin conflicts (`D2` INT0, `D3–D8` LCD, `A0–A2` buttons) | **PASS** | `D9–D12`, `A4–A5` spare; matches provisional `D2` RX map. |
| 2 | Amplifier suitability (`MCP6022-I/P` @ 40 kHz, 5 V) | **PASS** | `GBW = 10 MHz` (`A_OL ≈ 250`), `SR = 7 V/µs`, RRIO (`2.5–5.5 V`). |
| 3 | `LM393P` common-mode safety (`V_ICR`) | **PASS** | `R_R10` + `RV_R1` hard-clamps `V_TH ∈ [0, 2.50 V] < 3.0 V` (`V_CC − 2.0 V`). |
| 4 | Open-collector pull-up (`R_R13 = 4.7 kΩ`) | **PASS** | `I_sink = 1.06 mA`, `V_OL ≈ 0.15 V` (`< 1.5 V` `V_IL max`), `V_OH = 5.0 V`. |
| 5 | Unused `LM393P` Ch. B terminated | **PASS** | `IN2+ = GND`, `IN2− = VREF_2V5`, `OUT2 = NC`. |
| 6 | Envelope decay vs `100 bps` bit period | **PASS** | `τ = 470 µs`, `5τ = 2.35 ms < 10 ms` bit period. |
| 7 | `NCP1117` thermal @ `9 V` reg. (`65 mA`) | **PASS** | `0.23 W` → `T_J ≈ 77°C` @ `40°C` amb. (`160°C/W` min. pad). |
| 8 | Strictly one-way (zero TX/ACK path) | **PASS** | No driver or TX transducer present. |

## 2. Unresolved Items Requiring Confirmation
- **R-Q1:** Exact `TCT40-16R` vendor datasheet, sensitivity curve, `C_0`, and shell continuity.
- **R-Q2:** Real ambient 40 kHz noise floor (SMPS supplies, fluorescent ballasts, lab equipment) — verify whether `22–71 kHz` BPF gives enough rejection or needs a narrower active BPF.
- **R-Q3:** Actual `BAT85` forward-drop behavior at `< 1 mVrms` input & optimal `RV_R1` threshold setting.
- **R-Q4:** Stability/oscillation check of `MCP6022` on breadboard (keep bypass `C_R11` and `C_R4 = 68 pF` leads short!).
- **R-Q5:** Exact `DS_R1` backlight `V_F` / polarity (`R_R14 = 220 Ω`).
- **R-Q6:** Acoustic ringing + `τ_env = 470 µs` interaction at actual target bit rate.

## 3. Physical Bench Test Plan (`RX-T1` to `RX-T8` — ALL NOT RUN)
| Step | Test | Method | Pass Criterion | Status |
| :-: | :--- | :--- | :--- | :---: |
| `RX-T1` | Continuity & shorts | Unpowered DMM check | No `+V_RX`/`+5V`/`+5V_ANA`/`GND` shorts. | NOT RUN |
| `RX-T2` | Power & `VREF_2V5` | `9 V` PSU (limit `120 mA`) | `+5V ≈ 5.0 V`, `+5V_ANA ≈ 4.95 V`, `VREF_2V5 ≈ 2.50 V`. | NOT RUN |
| `RX-T3` | Amplifier gain sweep | Function gen `1 mVrms` @ `20–80 kHz` into `C_R1` (transducer off) | `TP_R2 ≈ 200–280 mVrms @ 40 kHz`; roll-off outside `22–71 kHz`. | NOT RUN |
| `RX-T4` | Noise floor | `XD_R1` connected, silent room | Measure `TP_R2` & `TP_R3` RMS/pk-pk; verify `V_TH` sits safely above noise. | NOT RUN |
| `RX-T5` | Envelope & Schmitt | Gated `40 kHz` `100 bps` burst from gen | Clean `0–5 V` pulses at `TP_R4` (`D2`), zero edge chatter. | NOT RUN |
| `RX-T6` | LCD & buttons | Power `U_R1` + `DS_R1` + `SW1–SW3` | Crisp display; `PREV`/`NEXT`/`CLEAR` work cleanly. | NOT RUN |
| `RX-T7` | Acoustic link test | Coaxial TX (`20–50 cm`), record SNR & errors | Clean decoded text; record actual max reliable distance (do not extrapolate). | NOT RUN |
| `RX-T8` | CRC rejection test | Inject corrupted/partial burst | LCD flags `CRC ERR` and rejects bad payload; `"123456789" → 0x29B1` passes. | NOT RUN |
