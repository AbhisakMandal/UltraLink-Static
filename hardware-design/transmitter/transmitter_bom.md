# UltraLink Transmitter (TX) — Bill of Materials (BOM)

> **Status:** `REV 1.1` — **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`** (pending physical transducer ID & bench tests). Prices are omitted intentionally (region/vendor-dependent).  
> **Honesty Key:**  
> - **Verified (DS):** Value/rating confirmed from manufacturer datasheet cited in Notes.  
> - **Proposed Design Choice:** Engineering selection calculated from verified specs (may be tuned during bench validation).  
> - **CONFIRM:** Must be confirmed against the exact physical component batch/datasheet before final build or high-voltage drive.

| RefDes | Qty | Component / Part Number | Key Specification | Status / Basis | Notes & Verification Requirement |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`U1`** | 1 | **Arduino UNO R3** (ATmega328P, DIP-28) | 5 V logic, 16 MHz ceramic resonator, 32 KB Flash, 2 KB SRAM, `VIN` 7–12 V rec. (20 V abs. max), onboard `NCP1117ST50T3G` (`R_θJA` = 160°C/W min. pad, `V_DO` ≤ 1.2 V @ 800 mA, `T_J` ≤ 125°C cont.) + `M7` diode | **Verified (DS)** | Official Arduino UNO R3 spec, ATmega328P DS40002061B, onsemi `NCP1117` datasheet. **Prefer 9 V DC regulated** (12 V marginal @ 40°C / high BL). **CONFIRM** clone regulator/current draw. |
| **`DS1`** | 1 | **16×2 Character LCD Module** (HD44780-compatible, 5 V) | 16 pins, 4-bit parallel mode, logic `I_DD` 1–2 mA typ. (≤ 4 mA max), `V_IH` ≥ 2.2 V, `V_IL` ≤ 0.6 V | **Verified (DS)** | Hitachi HD44780U specs. **CONFIRM** exact module backlight `V_F` (yellow-green ~3.8–4.2 V vs white/blue ~3.0–3.2 V), whether an onboard series resistor exists, and Pins 15/16 polarity (`A`/`K`). |
| **`K1`** | 1 | **4×4 Membrane Matrix Keypad** (8-pin FPC / 2.54 mm header) | 16 momentary switches, max 24 VDC / 30 mA, contact `R` < 100 Ω, insulation > 100 MΩ, bounce ≤ 5 ms | **Verified (DS)** | Passive matrix; **CONFIRM** pin 1–8 row/column order with DMM continuity (some batches are mirrored). |
| **`XD1`** | 1 | **Ultrasonic Transducer, 16 mm, 40 kHz** — **`TCT40-16T*`** *(project docs say `TCT40-16R`!)* | 40.0 kHz (`±0.5 kHz` T / `±1.0 kHz` R), `C_0` ≈ 2000–2500 pF ±30% (@ 1 kHz, < 1 V), `T`: SPL ≥ 117 dB, max 80 Vpp (`~20 Vrms` some variants only); `R`: Sens. ≥ −65 dB | **BLOCKER — `NOT APPROVED FOR POWER-UP`** | **CRITICAL:** Standard datasheets assign **`TCT40-16T`** = **Transmitter** and **`TCT40-16R`** = **Receiver** (no TX SPL/drive rating published for `-16R`). Inspect physical can stamp (`T` vs `R`), obtain vendor PDF, measure `C_0` & shell continuity before power-up. |
| **`U2`** | 1 | **TC4427AEPA** (Microchip, DIP-8) | Dual non-inverting 1.5 A MOSFET driver, `V_DD` 4.5–18 V (22 V abs.), `V_IH` ≥ 2.4 V, `V_IL` ≤ 0.8 V, `R_O` 7 Ω typ. (`10 Ω` max 0–70°C / `11 Ω` max −40–85°C / `12 Ω` max −40–125°C @ 18 V, 10 mA), `t_R`/`t_F` ~25 ns typ. (@ 1 nF), **`θ_JA` = 89.3 °C/W**, `P_D` max 730 mW (`T_A ≤ 70°C`), `I_Q` 0.1 mA (low) / 1 mA (high) | **Verified (DS)** | Microchip DS20001423. Use an **8-pin DIP socket**. Do not substitute `TC4427` (non-A) without re-checking input thresholds. |
| **`J1`** | 1 | **DC Barrel Jack**, 2.1 × 5.5 mm, center-positive (panel/PCB mount) | Rated ≥ 1 A @ 12 V DC | **Proposed Design Choice** | Paired with an external **regulated 9 V DC or 12 V DC, ≥ 1 A** center-positive wall adapter (sold separately — see below). |
| **`F1`** | 1 | **PTC Resettable Fuse**, **Bourns `MF-R050`** (60 VDC) or **Littelfuse `RXEF050`** (72 VDC) / **`RHEF050`** (30 VDC) | `I_hold` = 0.50 A, `I_trip` = 1.00 A (`0.90–0.92 A` `RHEF`), `R_min–R_max` = 0.41–0.77 Ω (`MF-R050`) / 0.50–0.77 Ω (`RXEF050`), `R_1max` = 1.17 Ω | **Verified (DS) / CONFIRM selection** | **`REV 1.1` fix:** Replaced non-existent `RUEF050` example from `REV 1.0`. Select one exact P/N and verify thermal derating at max ambient. |
| **`D1`** | 1 | **1N5819** Schottky Diode (DO-41) | `V_RRM` = 40 V, `I_F` = 1 A, `V_F` ≈ 0.45–0.50 V typ. (0.60 V max @ 1 A, 25°C) | **Verified (DS)** | Vishay 1N5819 datasheet. Reverse-polarity protection upstream of both `U1 VIN` and `U2 VDD`. |
| **`D2`** | 1 | **P6KE15A** Unidirectional TVS Diode (DO-15, *optional*) | 600 W peak pulse, `V_WM` = 12.8 V, `V_BR` = 14.3–15.8 V (@ 1 mA), `V_C` = **21.2 V max** (@ 28.3 A, 10/1000 µs) | **Verified (DS) — Note `21.2 V` vs `20 V`** | Vishay P6KE15A datasheet. `V_C` exceeds `NCP1117` `V_IN max` (20 V) by `+1.2 V` at full rated surge (still `< 22 V` `U2` abs. max); `V_WM = 12.8 V` gives tight `0.2 V` margin on `12.6 V` (+5%) adapter at `J1`. Best paired with regulated `9.0–12.0 V DC`. |
| **`RV1`** | 1 | **10 kΩ Linear Potentiometer** (3-pin trimmer, e.g., 3296W / breadboard trim pot) | 10 kΩ ±10–20%, ≥ 0.1 W (actual dissipation = 2.5 mW @ 5 V) | **Proposed Design Choice** | LCD `VO` contrast adjustment. Adjust after power-up until characters are crisp without dark background blocks. |
| **`C1`** | 1 | **100 nF Ceramic Capacitor**, ≥ 16 V (50 V X7R preferred) | Through-hole monolithic MLCC | **Proposed Design Choice** | Local decoupling directly across `DS1` Pins 2 (`VDD`) and 1 (`VSS`). |
| **`C2`** | 1 | **100 nF Ceramic Capacitor**, 50 V X7R | Low-ESR MLCC, radial lead | **Proposed Design Choice** | High-frequency switching decoupling directly across `U2` Pins 6 (`VDD`) and 3 (`GND`) (< 10 mm leads). |
| **`C3`** | 1 | **10 µF Electrolytic / Low-ESR Capacitor**, ≥ 25 V | Bulk/mid-frequency decoupling for 40 kHz bridge edges | **Proposed Design Choice** | Placed immediately alongside `C2` across `U2` Pins 6 and 3. Observe polarity (`+` to `+V_DRV`). |
| **`C4`** | 1 | **100 µF Aluminum Electrolytic Capacitor**, ≥ 25 V | Input rail reservoir capacitor | **Proposed Design Choice** | Placed on `+V_DRV` near `D1`/`D2` to star `GND`. Observe polarity. (25 V gives ≥ 2× derating at 12 V.) |
| **`C5`** | 1 | **100 nF Ceramic Capacitor**, 50 V X7R | Logic rail high-frequency decoupling | **Proposed Design Choice** | On `+5V` bus feeding `DS1` / `RV1` branch. |
| **`R1`, `R2`** | 2 | **1 kΩ**, 1/4 W, ±1% Metal Film Resistor | Series input protection (`D9` → `INA`, `D10` → `INB`) | **Proposed Design Choice** | Limits back-power ESD clamp current to < 4.7 mA if USB powers `U1` while `+V_DRV = 0 V`; `τ ≈ 10.9 ns` with `C_IN ≈ 12 pF`. |
| **`R3`, `R4`** | 2 | **10 kΩ**, 1/4 W, ±1% Metal Film Resistor | Input pull-down (`INA`/`INB` → `GND`) | **Proposed Design Choice** | Holds `OUTA = OUTB = 0 V` during MCU reset / Hi-Z bootloader. Divider with `R1`/`R2` leaves `V_INA = 4.55 V` (margin +2.15 V over `V_IH min = 2.4 V`). |
| **`R5`** | 1 | **220 Ω**, 1/4 W, ±5% Resistor | LCD backlight current limiter (`+5V` → `DS1` Pin 15) | **Proposed / CONFIRM** | Caps backlight current to ~3.6 mA (`V_F = 4.2 V` yellow-green) or ~8.6 mA (`V_F = 3.1 V` white/blue). **CONFIRM** against physical LCD datasheet (typical range 100–330 Ω; adjust if too dim or onboard R already exists). |
| **`R6`–`R9`** | 4 | **1 kΩ**, 1/4 W, ±1% Metal Film Resistor | Series protection on keypad columns `C1–C4` | **Proposed Design Choice** | Limits accidental pin-fight current to ≤ 2.3 mA while keeping `V_IL ≤ 0.26 V` (with `R_PU min = 20 kΩ`). |
| **`R10`, `R11`** | 2 | **47 Ω**, 1/4 W (or **1/2 W** opt.), ±1% Metal Film Resistor | Series output damping (`OUTA` → `TX_A`, `OUTB` → `TX_B`) | **Proposed / CONFIRM** | Normal BVD load @ 12 V, `3250 pF`, `R_m ≈ 1 kΩ` (assumed): `I_pk ≈ 213 mA`, `P ≈ 38 mW` (~6.6× below 1/4 W), `−0.89 dB` resistive loss. **Dead-short note (`F-06`):** `TX_A`–`TX_B` short @ 12 V dissipates `~0.53 W` per resistor (exceeds 1/4 W, below `F1` trip); consider 1/2 W upgrade. |
| **`R12`** | 1 | **100 kΩ**, 1/4 W, ±5% Resistor | Static/pyroelectric bleed resistor across `XD1` (`TX_A`–`TX_B`) | **Proposed Design Choice** | Discharges residual piezo voltage when idle/unplugged (`τ ≈ 250 µs`); dissipates ~1.4 mW @ 12 V continuous mark. |
| **`TP1`–`TP4`** | 4 | **Test-Point Loops / Male Header Pins** | 2.54 mm pitch single pins | **Proposed Design Choice** | Probing `OC1A`, `OC1B`, `TX_A`, `TX_B`. Label `TP4 (TX_B)` with **"NO GND CLIP"** warning tag. |

### External / Mechanical / Supporting Items

| Item | Qty | Specification | Notes |
| :--- | :---: | :--- | :--- |
| **External Regulated DC Adapter** | 1 | **9 V DC** (recommended cool thermal margin) **or 12 V DC** (higher SPL, ~10.8 Vrms fundamental), **regulated**, ≥ 1 A, 2.1 × 5.5 mm center-positive | **Do NOT use an unregulated 12 V wall wart** (open-circuit voltage can exceed 16–18 V, stressing `U1` regulator and `D2` TVS). |
| **8-Pin DIP IC Socket** | 1 | 2.54 mm pitch, machined or dual-wipe | For `U2` (`TC4427AEPA`). |
| **Non-Conductive Transducer Mount** | 1 | 16 mm ID plastic / rubber / acrylic / 3D-printed grommet or bezel | **Mandatory for differential bridge drive** so aluminum `XD1` shell cannot short to `GND` or chassis. |
| **16-Pin Header & Female Socket / Jumper Harness** | 1 | 2.54 mm pitch (or soldered ribbon) | For `DS1` LCD connection (keep wires < 15 cm). |
| **8-Pin Male Pin Header** | 1 | 2.54 mm pitch | For `K1` 4×4 membrane keypad FPC connector. |
| **Prototype Substrate** | 1 | Breadboard (initial bring-up) → Soldered Perfboard / 2-layer PCB (final demo) | Minimize loop area around `C2`/`C3`–`U2`–`R10`/`R11`–`XD1` for final build; breadboard parasitics can add ringing. |
| **USB Type-A to Type-B Cable** | 1 | Standard Arduino UNO R3 cable | Firmware upload and optional serial debug only. |

### Optional / Future-Consideration Parts (Not Fitted in Rev 1.0)
- **4× `1N4148` switching diodes** — only needed if simultaneous multi-key chording / anti-ghosting is added to `K1`.
- **Series DC-blocking capacitor (e.g., 100 nF, ≥ 50 V film)** — not required with complementary `OC1A`/`OC1B` idle-LOW control (0 V DC steady state), but can be added as defense-in-depth if firmware faults are a concern (note: check resonance interaction with `XD1` first).
- **External enclosure & warning label** — clearly mark `9–12 V DC REG. ONLY` at `J1`.

---

## Component Count Summary

- Active ICs / Modules: **4** (`U1`, `U2`, `DS1`, `K1`) + **1** Transducer (`XD1`)
- Resistors & Trim Pot: **13** (`R1`–`R12` + `RV1`)
- Capacitors: **5** (`C1`–`C5`)
- Protection & Power: **4** (`J1`, `F1`, `D1`, `D2`)
- Test Points: **4** (`TP1`–`TP4`)
- **Total Board Components:** **31** (excluding adapter, sockets, headers, wiring, and enclosure).
