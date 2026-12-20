# UltraLink Receiver (RX) — Bill of Materials (BOM)

> **Status:** `REV 1.0` — **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`**.  
> **Key:** **Verified (DS)** = datasheet checked · **Calculated** = derived from verified specs · **Proposed** = engineering choice · **CONFIRM** = verify physical batch before power-up.

| RefDes | Qty | Part / Value | Key Specifications | Status | Notes / Datasheet |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`U_R1`** | 1 | **Arduino UNO R3** (ATmega328P) | 5 V, 16 MHz, 2 KB SRAM, `NCP1117ST50T3G` (`R_θJA` = 160°C/W min. pad, `V_IN` ≤ 20 V) | **Verified (DS)** | Dedicated RX board (separate from TX). |
| **`XD_R1`** | 1 | **`TCT40-16R`** 16 mm 40 kHz Receiver | 40.0 ± 1.0 kHz, `C_0` ≈ 2200–2500 pF ±30% (@ 1 kHz), Sens. ≥ −65 dB (`0 dB = 1 V/Pa`), beam ~60–80° | **CONFIRM PDF / shell** | Confirm physical can stamp **`R`**, shell continuity (tie shell to `GND_RX` for shielding), and exact vendor PDF. |
| **`U_R2`** | 1 | **`MCP6022-I/P`** (Microchip, DIP-8) | Dual CMOS RRIO op-amp, `V_DD` 2.5–5.5 V, `GBW` = 10 MHz, `SR` = 7 V/µs, `e_n` = 8.7 nV/√Hz, `I_q` ≈ 1 mA/ch (1.35 mA max), `PM` = 65°, `I_SC` ≈ ±30 mA | **Verified (DS)** | Microchip DS20001685. Selected over `LM358` (1 MHz GBW insufficient @ 40 kHz) and `TL072` (needs higher rail). |
| **`U_R3`** | 1 | **`LM393P`** (TI, DIP-8) | Dual open-collector comparator, `V_CC` 2–36 V, `V_ICR` = `0..V_CC − 1.5 V` typ (`−2.0 V` = **0–3.0 V** over temp @ 5 V!), `I_CC` = 0.4 mA typ, `V_IO` ±2 mV typ (±5 mV max), `I_IB` 25 nA typ, `t_resp` 1.3 µs typ, `V_OL` 250–400 mV @ 4 mA | **Verified (DS)** | TI SLCS005. Mandatory external pull-up (`R_R13`). Unused Ch. B terminated. |
| **`DS_R1`** | 1 | **16×2 Character LCD** (HD44780-compat.) | 5 V, 4-bit mode, `I_DD` 1–2 mA typ (≤ 4 mA max) | **Verified (DS) / CONFIRM BL** | Confirm Pins 15/16 polarity & backlight `V_F`/onboard resistor. |
| **`SW1`–`SW3`** | 3 | **Tactile Pushbuttons** (NO, SPST) | 6×6 mm PCB tactile switch (`PREV`, `NEXT`, `CLEAR`) | **Proposed** | Active-LOW to `GND_RX` with ATmega328P `INPUT_PULLUP`. |
| **`J_R1`** | 1 | **DC Barrel Jack** 2.1 × 5.5 mm | Center-positive, ≥ 0.5 A @ 9 V DC | **Proposed** | Pair with **regulated 9 V DC, ≥ 0.5 A** adapter. |
| **`F_R1`** | 1 | **PTC Resettable Fuse** (`MF-R050` / `RXEF050` / `RHEF050`) | `I_hold` = 0.50 A, `I_trip` = 0.90–1.00 A, `V_max` = 30–72 VDC | **Verified (DS)** | Same verified P/Ns as TX `REV 1.1`. |
| **`D_R5`** | 1 | **`1N5819`** Schottky Diode (DO-41) | 40 V, 1 A, `V_F` ≈ 0.45–0.60 V | **Verified (DS)** | Reverse-polarity protection upstream of `U_R1 VIN`. |
| **`D_R1`, `D_R2`** | 2 | **`1N4148`** Switching Diode (DO-35) | Antiparallel input clamp (~±0.6–0.7 V), low `C_j` | **Proposed** | Protects `U_R2A` from piezo tap/ESD spikes without clipping µV–mV echoes. |
| **`D_R3`, `D_R4`** | 2 | **`BAT85`** Schottky Diode (DO-35) | `V_RRM` = 30 V, `I_F` = 200 mA, `V_F` ≈ 0.24 V @ 0.1 mA / 0.32 V @ 1 mA, `C_d` ≤ 10 pF, `t_rr` ~4–5 ns | **Verified (DS)** | Vishay BAT85 datasheet. Clamped voltage-doubler envelope detector eliminates DC baseline wander on long `'1'` runs. |
| **`RV_R1`** | 1 | **10 kΩ Linear Trim Pot** (3-pin) | Threshold adjust (paired with `R_R10 = 10 kΩ` top dropper → **`0–2.50 V`** max) | **Calculated** | Prevents turning `V_TH` above `LM393`'s `3.0 V` guaranteed `V_ICR`. |
| **`RV_R2`** | 1 | **10 kΩ Linear Trim Pot** (3-pin) | `DS_R1` LCD contrast (`VO`) | **Proposed** | Adjust for crisp characters. |
| **`R_R1`, `R_R2`** | 2 | **100 kΩ**, 1/4 W, ±1% | Piezo DC bleed (`R_R1`) & AC bias to `VREF_2V5` (`R_R2`) | **Calculated** | `f_HP` w/ `C_R1` = `159 Hz`. |
| **`R_P1`** | 1 | **1 kΩ**, 1/4 W, ±1% | Input fault current limiter | **Proposed** | Limits spike current into `D_R1`/`D_R2`. |
| **`R_R4`** | 1 | **1 kΩ**, 1/4 W, ±1% | Stage 1 gain bottom resistor (`G1 = 1 + 20k/1k = +21`) | **Calculated** | AC-coupled via `C_R2` (DC gain = 1). |
| **`R_R5`** | 1 | **20 kΩ**, 1/4 W, ±1% | Stage 1 feedback resistor (`+26.4 dB`) | **Calculated** | Confirm stability on bench (`loop gain ≈ 11.9 @ 40 kHz`). |
| **`R_R6`** | 1 | **2.2 kΩ**, 1/4 W, ±1% | Stage 2 input resistor (`f_HP ≈ 21.9 kHz` w/ `C_R3`) | **Calculated** | Low Johnson noise. |
| **`R_R7`** | 1 | **33 kΩ**, 1/4 W, ±1% | Stage 2 feedback resistor (`\|G2\| = 33k/2.2k = 15`, `+23.5 dB`) | **Calculated** | Total nominal gain `315 V/V` (`+50 dB`); eff. @ 40 kHz `~240 V/V` (`+47.6 dB`). |
| **`R_R8`** | 1 | **47 kΩ**, 1/4 W, ±1% | Envelope discharge resistor | **Calculated** | `τ_env = 47k × 10n = 470 µs` (`18.8` carrier cycles). |
| **`R_R10`** | 1 | **10 kΩ**, 1/4 W, ±1% | Threshold top dropper (`0–2.50 V` clamp) | **Calculated** | Guarantees `LM393` `V_ICR` safety. |
| **`R_R11`** | 1 | **10 kΩ**, 1/4 W, ±1% | Hysteresis input resistor (`IN1+`) | **Calculated** | Sets `ΔV_H ≈ 103 mV` w/ `R_R12`. |
| **`R_R12`** | 1 | **470 kΩ**, 1/4 W, ±1% | Positive-feedback hysteresis (`OUT1 → IN1+`) | **Calculated** | Suppresses noise chatter near `V_TH`. |
| **`R_R13`** | 1 | **4.7 kΩ**, 1/4 W, ±1% | `LM393` open-collector pull-up to `+5V` | **Calculated** | `I_sink ≈ 1.06 mA`, `V_OL ≈ 0.15 V`. |
| **`R_R14`** | 1 | **220 Ω**, 1/4 W, ±5% | `DS_R1` LCD backlight current limiter | **Proposed / CONFIRM** | Caps LED current to `≤ 10 mA`. |
| **`R_R15`** | 1 | **10 Ω**, 1/4 W, ±1% | `+5V` → `+5V_ANA` RC low-pass filter resistor | **Proposed** | Isolates analog rail from LCD digital switching (`f_c ≈ 1.6 kHz` w/ `10 µF`). |
| **`R_B1`, `R_B2`** | 2 | **10 kΩ**, 1/4 W, ±1% | `VREF_2V5` mid-rail divider (`+5V_ANA` → `2.50 V`) | **Calculated** | Pair with `C_B1` (10 µF) for stiff AC ground. |
| **`C_R1`, `C_R6`** | 2 | **10 nF**, 50 V C0G/X7R | Input coupling (`C_R1`) & envelope cap (`C_R6`) | **Calculated** | Low-loss film or C0G preferred for `C_R6`. |
| **`C_R2`** | 1 | **1 µF**, 16 V ceramic/film | Stage 1 DC-block (`f_HP = 159 Hz`) | **Calculated** | Keeps Stage 1 DC output at `2.50 V`. |
| **`C_R3`** | 1 | **3.3 nF**, 50 V C0G/film | Inter-stage HPF (`f_HP = 21.9 kHz` w/ `2.2 kΩ`) | **Calculated** | Rejects audio/mains noise. |
| **`C_R4`** | 1 | **68 pF**, 50 V C0G | Stage 2 LPF (`f_LP = 70.9 kHz` w/ `33 kΩ`) | **Calculated** | Rejects harmonics & EMI > 71 kHz. |
| **`C_R5`, `C_R8`, `C_R11`** | 3 | **100 nF**, 50 V X7R | Envelope input coupling (`C_R5`), LCD & analog decoupling | **Proposed** | Place `C_R11` directly at `U_R2`/`U_R3` supply pins. |
| **`C_R9`** | 1 | **100 µF**, 25 V electrolytic | `+V_RX` bulk reservoir | **Proposed** | Reserve ≥ 2× voltage margin. |
| **`C_R10`, `C_B1`** | 2 | **10 µF**, 16 V electrolytic | `+5V_ANA` filter cap & `VREF_2V5` bypass | **Proposed** | Observe polarity. |
| **`TP_R1`–`TP_R4`** | 4 | Test-point pins | `Stage1`, `Stage2`, `ENV`, `RX_DIG` | **Proposed** | Oscilloscope verification points. |

**External Items:** Regulated `9 V DC ≥ 0.5 A` adapter (separate from TX), 2× DIP-8 sockets, non-metallic/shielded RX transducer mount (tie shell to `GND_RX` if connected to pin), USB cable (flash/debug only).

**Total Board Components:** 45 (excluding adapter, sockets, headers, enclosure).
