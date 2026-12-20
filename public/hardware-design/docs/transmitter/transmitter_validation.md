# UltraLink Transmitter (TX) — Design Verification & Validation Plan

> **HONEST STATUS (`REV 1.1`):**  
> - **Physical Power-Up:** **`NOT APPROVED FOR POWER-UP`** (blocked by unverified `TCT40-16T` vs `TCT40-16R` physical part ID, missing vendor datasheet, and shell-continuity check).  
> - **Modeling:** **`APPROVED FOR SIMULATION`** (LTspice/AVR-sim of `REV 1.1` topology & Timer1 sequence).  
> - **NO physical hardware assembly, oscilloscope capture, acoustic SPL test, or end-to-end TX→RX ultrasonic transmission test has been performed yet.** See [transmitter_design_review.md](transmitter_design_review.md).

---

## 1. Verified Design Checks (Static / Datasheet Level)

These items have been verified analytically against authoritative datasheets and the existing `UltraLink-Static` codebase:

| # | Check | Result | Basis / Evidence |
| :-: | :--- | :---: | :--- |
| 1 | **Zero Arduino UNO R3 pin conflicts** | **PASS** | All 20 pins accounted for: `D0`/`D1` reserved (UART), `D2` spare (`INT0`, matches future combined RX comparator), `D3–D8` LCD, `D9`/`D10` Timer1 `OC1A`/`OC1B`, `D11`/`D12`/`A4`/`A5` keypad cols, `A0–A3` keypad rows, `D13` onboard buffered `L` LED. |
| 2 | **Timer / peripheral library compatibility** | **PASS** | Timer0 untouched (`millis()`/`micros()`, `LiquidCrystal`, `Keypad`); Timer1 dedicated to 40 kHz CTC carrier; Timer2 unused. |
| 3 | **Exact 40.000 kHz Timer1 math** | **PASS** | `16 MHz / (2 × 1 × (1 + 199)) = 40,000.00 Hz` (CTC toggle on `OC1A`/`OC1B`, subject to UNO resonator tolerance). |
| 4 | **ATmega328P GPIO & port current limits** | **PASS** | Port B < 3 mA, Port C ≤ 1.0 mA, Port D < 1 mA — all < 3% of DS40002061B limits (100 mA sink / 150 mA source per group; 200 mA package pin limit). |
| 5 | **Logic-level compatibility (`U1` → `DS1`, `U1` → `U2`)** | **PASS** | All 5 V logic. `DS1`: `V_IH ≥ 2.2 V`, `V_IL ≤ 0.6 V` (HD44780U). `U2` (`TC4427A`): `V_IH ≥ 2.4 V`, `V_IL ≤ 0.8 V` (DS20001423). With `R1`/`R2` = 1 kΩ and `R3`/`R4` = 10 kΩ, `V_INA/B = 4.55 V` (+2.15 V margin above `V_IH min`). |
| 6 | **Transducer not directly GPIO-driven** | **PASS** | External `TC4427AEPA` full-bridge driver stage isolates `U1` and boosts drive swing up to `2 × +V_DRV` (~17–23 Vpp). |
| 7 | **Zero idle DC bias across piezoelectric transducer** | **PASS** | Complementary `OC1A`/`OC1B` drive stops with `D9 = D10 = LOW` during bit `0` and reset (`R3`/`R4` pull-downs), yielding `OUTA = OUTB = 0 V` (`V_XD1 = 0 V DC`). |
| 8 | **Reverse-polarity, overcurrent, & surge protection** | **PASS (with notes)** | `F1` (`MF-R050` / `RXEF050` / `RHEF050`, 500 mA PTC — `REV 1.1` fixed non-existent `RUEF050`) + `D1` (`1N5819`, 40 V / 1 A Schottky) + optional `D2` (`P6KE15A`, `V_WM = 12.8 V`, `V_C = 21.2 V` — `+1.2 V` over `U1` 20 V max @ full 28.3 A surge, `< 22 V` `U2` max). |
| 9 | **Back-powering mitigation (`U1` on USB, `+V_DRV = 0 V`)** | **PASS (with rule)** | `R1`/`R2` (1 kΩ) limit `TC4427A` ESD clamp current to `< 4.7 mA`. Operational rule still requires keeping TX drive disabled if `+V_DRV` is absent. |
| 10 | **Keypad multi-key output-short protection** | **PASS** | `R6–R9` (1 kΩ) cap worst-case firmware bug fight current to `≤ 2.3 mA`, while `V_IL ≤ 0.26 V` (well below ATmega328P `0.3×VCC = 1.5 V` max). |
| 11 | **LCD read-mode contention prevention** | **PASS** | `DS1` Pin 5 (`R/W`) is hard-wired to `GND` (write-only). |
| 12 | **Pure capacitive power & resistor derating (`R10`/`R11`, `U2`)** | **PASS (excl. `R_m`)** | Worst-case 100% mark @ `12 V`, `3250 pF`: `I_pk ≈ 222 mA` (6.7× below 1.5 A), `P_cap ≈ 74.9 mW`, `P_R10/R11 ≈ 32.6 mW` (7.7× below 250 mW), `f_c ≈ 453 kHz` (11× above 40 kHz). |
| 13 | **One-way protocol & 64 B hardware payload cap** | **PASS** | No ACK/RX path. Overhead 11 B + max 64 B payload = max 75 B frame (600 bits); CRC-16/CCITT-FALSE matches [crc.ts](../../src/core/crc.ts) & [packet.ts](../../src/core/packet.ts). |
| 14 | **Schematic-to-documentation consistency** | **PASS** | RefDes `U1, U2, DS1, K1, XD1, J1, F1, D1, D2, RV1, C1–C5, R1–R12, TP1–TP4` match verbatim across SVG, PNG, pin mapping, BOM, and design notes. |

---

## 2. Unresolved Questions & Missing Datasheet Information (Require Confirmation)

| # | Item | Risk / Impact | Required Action Before Final Build |
| :-: | :--- | :--- | :--- |
| **Q1** | **`TCT40-16R` vs `TCT40-16T` part-number suffix** | Standard manufacturer datasheets label **`-16T` = Transmitter** and **`-16R` = Receiver**. Driving a receiver-optimized `R` unit as TX may yield significantly lower SPL, degraded bandwidth, or premature ceramic stress. | Inspect physical housing stamp (`T` vs `R`) and obtain the **exact manufacturer datasheet PDF** for the purchased unit. Use `TCT40-16T` for TX if both are available. |
| **Q2** | **Actual continuous voltage rating & motional resistance `R_m` at 40 kHz** | Generic sheets state `80 Vpp` max, and some variants cite `20 Vrms` continuous; `R_m` at exact resonance is NOT verified here. Higher-than-expected current could heat `R10`/`R11` or distort `U2` output. | Measure `C_0` at 1 kHz and sweep impedance / current vs frequency (38–42 kHz) starting at `+V_DRV = 5 V`, then `9 V`, then `12 V`. |
| **Q3** | **Aluminum shell continuity on `XD1`** | Many aluminum-can transducers tie one terminal internally to the outer case. Grounding the shell during differential bridge drive **shorts `TX_B` (or `TX_A`) to `GND`**. | Perform DMM continuity check between shell and both pins; mount `XD1` in a **non-conductive** bezel/grommet regardless. |
| **Q4** | **Exact 16×2 LCD module backlight specs & pinout** | Some LCD modules have onboard `R_LED` (`0 Ω` vs `100 Ω`), different LED `V_F` (3.0 V vs 4.2 V), or swapped Pins 15/16. | Verify silkscreen (`A`/`K` or `+`/`−`), inspect rear PCB resistors, and tune `R5` (100–330 Ω) for safe brightness (`≤ 15–20 mA`). |
| **Q5** | **Keypad pin 1–8 order** | Generic 4×4 membrane keypads sometimes mirror row/column pin ordering (`C4..R1`). | Verify key matrix with DMM continuity before locking firmware pin arrays. |
| **Q6** | **Exact `F1` PTC hold/trip curve & ambient derating** | Generic "500 mA PTC" parts differ in cold resistance (`R_max`), trip time, and 40–50°C derating. | Select a specific part (e.g., Bourns `MF-R050` / Littelfuse `RUEF050`), confirm `V_max ≥ 16 V`, and check voltage drop at max load. |
| **Q7** | **Arduino UNO R3 board variant (official vs clone)** | Clones may use CH340G USB-serial, different 5 V LDO thermals, or higher idle current. | Measure idle `5 V` current and check `NCP1117` (or equivalent LDO) temperature at 9 V and 12 V input. |
| **Q8** | **Transducer acoustic ringing time vs max reliable bit rate** | 40 kHz piezos are resonant high-Q devices; ringing build-up/decay (~0.5–2 ms typical) limits usable OOK symbol rate. | Measure acoustic envelope on an RX transducer + oscilloscope to confirm `100 bps` (`10 ms/bit`) is conservative enough and determine max reliable rate. |
| **Q9** | **Exact UNO R3 ceramic resonator frequency offset** | Typical ±0.5% tolerance yields `39.8–40.2 kHz` carrier (could miss a narrow resonant peak by 200+ Hz). | Measure `TP1` frequency with a counter/oscilloscope and adjust `OCR1A` (`198`–`200`) if acoustic peak warrants. |
| **Q10** | **USB-only back-powering ESD diode rating inside `TC4427A`** | DS20001423 lists `V_IN ≤ VDD + 0.3 V` without a separate continuous ESD clamp current rating. | Keep firmware TX output idle when external power is absent, or verify with Microchip app notes before relying on `R1`/`R2` continuously under USB-only power. |
| **Q11** | **`NCP1117ST50T3G` actual `R_θJA` on UNO R3 / clone PCB** | Datasheet min. pad is `160°C/W` → `T_J` hits `118.2°C` (@ 12 V, 75 mA, 40°C amb.) or `149.5°C` (@ 105 mA). Actual board pour is unverified (~80–120°C/W typ.). | Default to **regulated `9.0 V DC`**; measure regulator `T_case` during `T9` if testing `12 V DC`. |
| **Q12** | **`R10`/`R11` (`47 Ω`, 1/4 W) dead-short fault dissipation** | A `TX_A`–`TX_B` short @ `12 V` dissipates `~0.53 W` per resistor (> 0.25 W rating) without tripping `F1` (`0.50 A` hold). | Consider upgrading `R10`/`R11` to `1/2 W` and keep `XD1` insulated and bench PSU current-limited (`150 mA`). |
| **Q13** | **`P6KE15A` (`D2`) surge & adapter tolerance margin** | `V_C = 21.2 V` exceeds `NCP1117` `20 V` max by `+1.2 V` at full rated surge; `V_WM = 12.8 V` is tight against `12.6 V` (+5%) adapters; sustained `18 V` fault stresses `D2` during `F1` trip time. | Use regulated `9.0–12.0 V DC` only; treat `D2` as ESD/transient suppressor (not continuous overvoltage clamp). |

---

## 3. Key Electrical & Safety Risks

1. **Oscilloscope ground-clip short on `TX_B` (`TP4`)** — Clipping a grounded bench oscilloscope's ground lead to `TX_B` directly shorts `U2` Pin 5 (`OUTB`) to Earth/`GND`, risking destruction of `U2`, `F1` trip, or power-supply shutdown. **Always probe `TP3` and `TP4` relative to `GND` using two channels (`CH1 − CH2` math) or an isolated differential probe.**
2. **Unregulated DC wall adapter overvoltage** — Unregulated "12 V" adapters can float to `16–19 V` at light load (~80 mA), overheating `U1`'s `NCP1117` LDO and pushing `D2` (`P6KE15A`) into breakdown. **Use a regulated 9 V or 12 V DC adapter only.**
3. **Thermal runaway on `U1` regulator at 12 V** — If a dim/modified LCD backlight draws `40–80 mA`, total `5 V` load jumps to `~120 mA` → `P_D ≈ 0.8 W` on SOT-223 at 12 V input. Verify `R5` limits backlight current to `≤ 10–15 mA` (or use `9 V` adapter).
4. **Breadboard parasitic ringing & loose wires** — At 40 kHz with ~20 ns edges, long breadboard leads between `U2`, `C2`, and `XD1` introduce inductance and overshoot. Move to short, soldered perfboard/PCB wiring before final acoustic tests.
5. **High-SPL ultrasonic exposure** — Although 40 kHz is above typical human hearing, prolonged close-range exposure at high SPL (`> 110 dB`) can cause discomfort or affect nearby pets/sensitive microphones. Keep distance / lower drive during bench debugging.
6. **Transducer polarity & phase** — Mixing `TX_A`/`TX_B` polarity has no DC damage risk in a single-transducer TX, though it inverts acoustic phase by 180° (irrelevant to non-coherent OOK envelope detection, matters only if multi-element arrays are ever added).

---

## 4. Physical Bench Test Plan (To Be Executed After Assembly)

Execute strictly in order; **do not connect `XD1` or apply 12 V until prior steps pass.**

| Step | Test Name | Setup & Conditions | Expected Pass Criterion | Status |
| :-: | :--- | :--- | :--- | :---: |
| **T1** | Continuity & short check | Unpowered PCB/breadboard, DMM beep mode | No short between `+V_DRV`–`GND`, `+5V`–`GND`, `TX_A`–`TX_B` (`R12 ≈ 100 kΩ`), or `XD1` shell–chassis `GND`. | NOT RUN |
| **T2** | Part inspection (`XD1`, `DS1`, `K1`) | DMM + visual check | Record `XD1` stamp (`T` vs `R`), `C_0` @ 1 kHz, shell-to-pin continuity; confirm `DS1` Pins 15/16 & `K1` pin order. | NOT RUN |
| **T3** | Power rail & protection bring-up | Bench PSU current-limited to **150 mA**, start at **9.0 V DC**, `U2` & `XD1` **unpopulated** | `+V_DRV ≈ 8.5–8.6 V`; `U1 +5V = 4.90–5.10 V`; total idle draw `~50–65 mA`; `U1` LDO stays cool (`< 45°C`). | NOT RUN |
| **T4** | Reverse-polarity check (optional) | Current-limited 5 V reversed briefly at `J1` (before installing `U1`/`U2` or with PSU @ 50 mA) | Zero reverse current; `D1` blocks cleanly. | NOT RUN |
| **T5** | LCD contrast & backlight test | `U1` + `DS1` connected | Backlight draws `≤ 15 mA`; `RV1` adjusts crisp 16×2 characters; no dark-block bleed or bus glitches. | NOT RUN |
| **T6** | Keypad scan & multi-tap entry | `U1` + `DS1` + `K1` | Every key `0–9, A–D, *, #` registers reliably, no chatter/double-typing, backspace/clear/mode cycle work, 64-byte cap enforced. | NOT RUN |
| **T7** | `TP1`/`TP2` carrier & **multi-burst** phase lock | `U2` unpopulated; scope Ch1=`TP1`, Ch2=`TP2` (both ref `GND`); send `0x55` + `0xFF` + `0xAA` bursts | Bit `'1'`: `40.0 ± 0.2 kHz`, 50% duty, `0–5 V`, **exact 180° out of phase across 100+ consecutive bursts** (confirms `REV 1.1` `FOC1A\|FOC1B` latch fix). Bit `'0'` & reset: both pins **`0.0 V`**. | NOT RUN |
| **T8** | `U2` unloaded drive check | Populate `U2` (`XD1` disconnected); PSU @ **5 V**, then **9 V**, then **12 V** (limit 150 mA) | Ch1=`TP3`, Ch2=`TP4` ref `GND`: clean complementary square waves; `CH1 − CH2` shows `±V_DRV` during `'1'` and `0 V ± 0.1 V` during `'0'`. | NOT RUN |
| **T9** | `U2` + `XD1` loaded drive & thermal check | Connect isolated `XD1` + `R12`; PSU @ **9 V**, then **12 V**; send continuous packet | Clean edges without excessive ringing/rail droop; `I_supply < 120 mA`; `R10`/`R11`, `U2`, and `U1` LDO stay well below `60°C` over 5 min continuous TX. | NOT RUN |
| **T10** | Acoustic envelope & RX alignment check | Companion RX transducer placed 20–50 cm coaxial (no return wire) | Visible 40 kHz OOK bursts on RX scope; measure rise/decay ringing time and verify `100 bps` bit spacing leaves clear `'0'` trough. | NOT RUN |
| **T11** | One-way packet & CRC verification | Transmit `"123456789"` test payload & full 64-byte payload | RX decodes matching frame; golden CRC-16/CCITT-FALSE check vector `"123456789" → 0x29B1` passes; TX LCD reports `TX DONE (NO ACK)` only. | NOT RUN |
