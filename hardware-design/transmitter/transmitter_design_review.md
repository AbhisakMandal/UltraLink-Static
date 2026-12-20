# UltraLink Transmitter (TX) — Senior Embedded Hardware Engineering Review

- **Reviewed Package:** `hardware-design/transmitter/` (`REV 1.0`)
- **Review Date:** 2026-12-20
- **Reviewer Role:** Senior Embedded Hardware Design Engineer (Independent Adversarial Audit)
- **Scope:** Standalone TX schematic, BOM, pin mapping, and design notes. **Receiver design not started. Original full project untouched.**

---

## Overall Engineering Verdict

| Gate | Verdict | Reason |
| :--- | :---: | :--- |
| **Physical Power-Up (with `U2` / `XD1`)** | **`NOT APPROVED FOR POWER-UP`** | **Blocked** by: (1) unverified physical transducer identity (`TCT40-16R` vs `TCT40-16T` suffix conflict), (2) missing vendor datasheet PDF & shell-continuity DMM check, and (3) `REV 1.0` defects now logged & patched in `REV 1.1`. |
| **Software / Circuit Modeling** | **`APPROVED FOR SIMULATION`** | `REV 1.1` schematic topology, pin allocation, logic thresholds, and corrected Timer1 CTC register sequence are analytically valid for LTspice/AVR-sim verification (**not** physical proof). |
| **Low-Voltage Bench Test (`T1`–`T7`, logic-only)** | **CONDITIONAL — NOT YET** | Becomes eligible for `9 V` current-limited **logic-only** bring-up (`U2` and `XD1` unpopulated) only after `REV 1.1` firmware sequence is flashed and `DS1`/`K1` pinouts are DMM-verified. Full `U2`+`XD1` bench test remains **`NOT APPROVED FOR POWER-UP`**. |

> **No physical hardware testing has been performed.** All findings below are analytical and datasheet-derived.

---

## Executive Findings Summary

| ID | Severity | Area | Finding in `REV 1.0` | Disposition in `REV 1.1` |
| :-: | :---: | :--- | :--- | :--- |
| **F-01** | **CRITICAL (Blocker)** | Transducer | Project labels TX as `TCT40-16R`, but standard datasheets assign `TCT40-16T` = Transmitter and `TCT40-16R` = Receiver. No TX SPL or TX max-drive rating is published for `-16R`. | **OPEN (Physical Hold)** — Schematic `XD1` relabeled `TCT40-16T / VERIFY CAN`; explicit `NOT APPROVED FOR POWER-UP` lock added. |
| **F-02** | **HIGH (Functional Bug)** | Timer1 CTC (`D9`/`D10`) | `REV 1.0` stop sequence disconnected `COM1x=00` and cleared `PORTB`, **which does NOT reset the internal `OC1A`/`OC1B` compare-match flip-flops**. On a subsequent burst, firing `FOC1B` alone can leave `OC1A=1, OC1B=1` (**in-phase → 0 V differential output**) or cause pre-start glitches. Also lacked `cli()`/`sei()` atomic guard and full-cycle stop count. | **FIXED in `REV 1.1`** — Deterministic `COM1A=10, COM1B=11` + `FOC1A|FOC1B` start init and `COM1A=10, COM1B=10` + `FOC1A|FOC1B` stop sequence, atomic block, and 800-half-cycle stop specified. |
| **F-03** | **HIGH (Thermal)** | `U1` Power (`NCP1117ST50T3G`) | `REV 1.0` quoted `P_D ≈ 0.49 W @ 12 V` as "warm, manageable" **without checking `R_θJA`**. onsemi datasheet lists **`R_θJA = 160 °C/W`** (min. copper pad). At `40°C` ambient + `75 mA`, `T_J` reaches `118.2°C` (only `6.8°C` below `125°C` max); at `105 mA` (bright backlight), `T_J` hits **`134.5–149.5°C`** (thermal shutdown!). | **FIXED (Docs + Schematic `REV 1.1`)** — Full thermal table added (`25°C` / `40°C` ambient); **regulated `9 V DC` recommended**; `12 V` flagged marginal inside enclosures / high backlight. |
| **F-04** | **MEDIUM (BOM Error)** | Fuse `F1` | `REV 1.0` BOM cited **`Littelfuse RUEF050`**, which **does not exist** (`RUEF` series starts at `RUEF090`, 0.90 A). | **FIXED in `REV 1.1`** — Corrected to **`Bourns MF-R050`** (60 VDC) or **`Littelfuse RXEF050`** (72 VDC) / **`RHEF050`** (30 VDC). |
| **F-05** | **MEDIUM (Protection)** | TVS `D2` (`P6KE15A`) | `V_C = 21.2 V` (@ `28.3 A`, 10/1000 µs) exceeds `NCP1117ST50T3G` (`U1`) absolute max `V_IN = 20 V` by `+1.2 V` (though under `U2`'s `22 V`). Also `V_WM = 12.8 V` gives only `0.2 V` margin on a `12.0 V +5% (12.6 V)` adapter at `J1`, and sustained `18 V` fault could heat `D2` during `F1` trip time. | **DOCUMENTED in `REV 1.1`** — Marked optional, flagged `21.2 V vs 20 V` & `12.6 V` margin; restrict input to regulated `9.0–12.0 V DC`. |
| **F-06** | **MEDIUM (Fault Analysis)** | `R10`/`R11` (`47 Ω`) | A direct `TX_A`–`TX_B` dead short at `12 V` draws `~111 mA` RMS through `R10`/`R11` → **`0.58 W` per resistor** (> `0.25 W` rating) while staying **below `F1`'s `0.50 A` hold / `1.0 A` trip**! | **DOCUMENTED in `REV 1.1`** — Added explicit short-circuit resistor risk & warning in schematic/validation. |
| **F-07** | **LOW–MED (Accuracy)** | `TC4427A` Specs | `REV 1.0` listed `R_O max = 9–11 Ω`. Microchip DS20001423 lists `10 Ω` max (`0–70°C`), `11 Ω` max (`−40–85°C`), `12 Ω` max (`−40–125°C`) at `V_DD = 18 V, 10 mA` (slightly higher at `9–12 V`). Also `REV 1.0` omitted `θ_JA = 89.3 °C/W` and omitted `-0.8 dB` resistive loss of `R10+R11` against typical `R_m ≈ 1 kΩ`. | **FIXED in `REV 1.1`** — Updated exact DS20001423 ranges, added `θ_JA` and full BVD load current calculation. |
| **F-08** | **MEDIUM (Isolation)** | Supply Separation | `U2` (`+V_DRV`) and `U1` (`VIN`) share the same node upstream of `NCP1117`; no high-frequency ferrite/RC filter isolates `40 kHz` / `20 ns` edge noise from `U1`'s regulator input. USB-only back-powering violates `U2` `V_IN ≤ VDD + 0.3 V` (DS20001423 lists no continuous ESD clamp current rating). | **DOCUMENTED in `REV 1.1`** — Noted optional ferrite/10 Ω filter and strict rule to keep TX outputs disabled when `+V_DRV = 0 V`. |

---

## 1. Transducer Identification (`TCT40-16T` vs `TCT40-16R`)

### Datasheet Evidence
Compiled from published manufacturer/distributor summaries (e.g., SparkFun TCT40 datasheet hosting, generic 16 mm 40 kHz open-structure sheets):

| Parameter | `TCT40-16T` (Transmitter) | `TCT40-16R` (Receiver) | Verified? |
| :--- | :--- | :--- | :--- |
| Primary Function | Acoustic **Transmitter** (`T` / Launch) | Acoustic **Receiver** (`R` / Echo) | **Verified** (naming convention) |
| Nominal Frequency | `40.0 kHz ± 0.5 kHz` | `40.0 kHz ± 1.0 kHz` | **Verified** (generic sheets) |
| Transmit SPL | `≥ 117 dB` (`0 dB = 0.02 mPa`, @ `40 kHz`; some vendor sheets list `≥ 110–117 dB` @ `10 Vrms`) | *Not specified for TX* | **Verified (`T`) / Missing (`R`)** |
| Receive Sensitivity | *Not optimized* | `≥ −65 dB` (some vendors `−65 to −75 dB`, `0 dB = 1 V/Pa` or `1 V/µbar`) | **Verified (`R`)** |
| Static Capacitance (`C_0`) | `~2000–2500 pF ± 30%` (@ `1 kHz, < 1 V`) | `~2200–2500 pF ± 20–30%` (@ `1 kHz, < 1 V`) | **Verified** (wide batch spread) |
| Max Driving Voltage | `80 V` (`Vp-p` peak-to-peak); continuous `~20 Vrms` on some variants only | *Intended for µV–mV echo; some distributor pages copy `80 Vpp` generically* | **Verify exact vendor PDF** |
| Housing Diameter | `16.0 mm` aluminum (open-type) | `16.0 mm` aluminum (open-type) | **Verified** |

### Conclusion
- **`TCT40-16T` is the proper component for transmission.** **`TCT40-16R` is a receiver-optimized transducer** and is **not** confirmed suitable for sustained high-voltage TX drive.
- Because the user's original prompt and `UltraLink-Static` UI (`HardwareConfigPage.tsx`, `DocumentationPage.tsx`, `TransmitterPage.tsx`) list `TCT40-16R`, we **cannot** assume which physical part is actually in hand.
- **Decision:** Keep the entire TX design **`NOT APPROVED FOR POWER-UP`** until the physical transducer's housing stamp (`T` vs `R`), manufacturer datasheet, `C_0`, and shell-to-pin continuity are verified.

---

## 2. Independent Verification of ATmega328P Timer1 Complementary Output (`D9`/`OC1A` & `D10`/`OC1B`)

### Question
Does **Timer1 CTC Mode 4 (`WGM13:0 = 0100`, TOP = `OCR1A`)** with `OCR1A = OCR1B = 199`, `N = 1`, `COM1A1:0 = 01`, `COM1B1:0 = 01` actually generate **180° complementary 40.000 kHz square waves** on `D9` (`PB1`/`OC1A`) and `D10` (`PB2`/`OC1B`)?

### Proof From ATmega328P Datasheet (DS40002061B)
1. **Compare Output Mode, non-PWM (`Table 16-1`):**
   - `COM1x1:0 = 00`: Normal port operation, `OC1x` disconnected.
   - `COM1x1:0 = 01`: **Toggle `OC1x` on Compare Match.**
   - `COM1x1:0 = 10`: **Clear `OC1x` on Compare Match (`0`).**
   - `COM1x1:0 = 11`: **Set `OC1x` on Compare Match (`1`).**
2. **CTC Mode 4 (`WGM13:0 = 0100`):**
   - `TCNT1` counts `0 → 1 → ... → OCR1A (199) → 0` (200 clock ticks per compare match).
   - Because `OCR1B = OCR1A = 199`, `OC1B` matches on the **exact same clock cycle** as `OC1A` and the `TCNT1` wrap (`OCR1B ≤ OCR1A` is satisfied).
   - `DDRB1 = 1` (`D9`) and `DDRB2 = 1` (`D10`) must be set for the timer outputs to drive the physical pins.
3. **Timing Calculations (`f_CLK = 16,000,000 Hz`, `N = 1`, `OCR1A = OCR1B = 199`):**
   - Clock period: $t_{\text{clk}} = \frac{1}{16\text{ MHz}} = 62.5\text{ ns}$
   - Compare-match interval (half-period of output): $T_{\text{half}} = N \cdot (1 + \text{OCR1A}) \cdot t_{\text{clk}} = 1 \cdot 200 \cdot 62.5\text{ ns} = \mathbf{12.500\ \mu\text{s}}$
   - Full square-wave period: $T = 2 \cdot T_{\text{half}} = \mathbf{25.000\ \mu\text{s}}$
   - Output frequency: $f = \frac{1}{25.000\ \mu\text{s}} = \mathbf{40{,}000.00\text{ Hz}}$ (exact 50.0% duty cycle)
   - With UNO R3 ceramic resonator tolerance (`±0.5%` typ.): $f \in [39{,}800,\ 40{,}200]\text{ Hz}$
   - At `100 bps` default (`T_bit = 10.000 ms`): $N_{\text{cycles}} = \frac{10\text{ ms}}{25\ \mu\text{s}} = \mathbf{400\text{ full cycles}}$ (**800 compare-match toggles**).

### Why `REV 1.0`'s Sequence Was Defective (`F-02`)
`REV 1.0` claimed: stop `TCCR1B = 0`, clear `COM1A`/`COM1B = 00`, write `PORTB1 = PORTB2 = 0`; on next burst set `COM1A0 = COM1B0 = 1` and strobe `FOC1B = 1`.

**Failure trace on `REV 1.0`:**
1. Suppose Burst #1 stops when internal latch `(OC1A_q, OC1B_q) = (1, 0)` (possible after any odd toggle or interrupted stop).
2. `COM1x = 00` disconnects the pins (`D9=0, D10=0` via `PORTB`), **but internal latches `(OC1A_q, OC1B_q)` remain `(1, 0)`!**
3. On Burst #2, setting `COM1A0 = 1, COM1B0 = 1` immediately exposes `D9 = 1, D10 = 0` (**premature edge**).
4. Strobing `FOC1B = 1` toggles `OC1B_q` from `0 → 1` while `OC1A_q` stays `1` → **`(D9, D10) = (1, 1)` → BOTH `OUTA` and `OUTB` HIGH → `V_XD1 = 0 V` for the entire `'1'` bit (silent failure)!**

### Corrected, Provably Safe Sequence (`REV 1.1`)
Wrap both transitions in `cli()` / `sei()` (`ATOMIC_BLOCK`), and use `COM1x = 10/11` + `FOC1A`/`FOC1B` (note per DS40002061B: `FOC1x` works only in non-PWM modes, always reads `0`, does **not** set `OCF1x`, and does **not** clear `TCNT1`):

```c
// Safe Initialization (once in setup)
DDRB  |= (1 << PB1) | (1 << PB2);   // D9 (OC1A), D10 (OC1B) outputs
PORTB &= ~((1 << PB1) | (1 << PB2));

// CARRIER OFF (safe reset / bit '0' / end-of-burst)
static inline void carrier_off(void) {
    cli();
    TCCR1B = 0;                                   // Stop Timer1 clock
    TCCR1A = (1 << COM1A1) | (1 << COM1B1);       // Mode 10: Clear OC1A & OC1B on match
    TCCR1C = (1 << FOC1A)  | (1 << FOC1B);        // Force BOTH internal latches -> 0
    TCCR1A = 0;                                   // Disconnect; PORTB keeps pins LOW
    TIFR1  = (1 << OCF1A)  | (1 << OCF1B);        // Clear stale flags
    sei();
}

// CARRIER ON (deterministic 180° start for bit '1')
static inline void carrier_on(void) {
    cli();
    TCCR1B = 0;                                           // Stop Timer1 clock
    TCNT1  = 0;
    OCR1A  = 199;
    OCR1B  = 199;                                         // Must be <= OCR1A
    TCCR1A = (1 << COM1A1) | (1 << COM1B1) | (1 << COM1B0); // A=Clear(10), B=Set(11)
    TCCR1C = (1 << FOC1A)  | (1 << FOC1B);                // Force OC1A=0, OC1B=1 (guaranteed!)
    TCCR1A = (1 << COM1A0) | (1 << COM1B0);               // Switch both to Toggle(01); no glitch
    TIFR1  = (1 << OCF1A)  | (1 << OCF1B);
    TCCR1B = (1 << WGM12)  | (1 << CS10);                 // CTC Mode 4, prescaler N=1 -> start
    sei();
}
```

### Complete State & Transition Truth Table

| Phase / Time | `OC1A_q` / `D9` | `OC1B_q` / `D10` | `U2 OUTA` (`TX_A`) | `U2 OUTB` (`TX_B`) | `V_XD1 = TX_A − TX_B` | Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| MCU Reset / Bootloader (Hi-Z) | Hi-Z (`R3`→`0`) | Hi-Z (`R4`→`0`) | `0 V` | `0 V` | **`0 V DC`** | Safe via `R3`/`R4` (10 kΩ pull-downs) |
| Idle / Bit `'0'` (`carrier_off()`) | `0` | `0` | `0 V` | `0 V` | **`0 V DC`** | Internal latches forced `0`, zero DC bias |
| Bit `'1'`, `t = 0.0 µs` (just after `FOC1A\|FOC1B`) | `0` | `1` | `0 V` | `+V_DRV` | **`−V_DRV`** | First symmetric half-cycle starts cleanly |
| Bit `'1'`, `t = 12.5 µs` (`TCNT1==199`, match #1) | `1` | `0` | `+V_DRV` | `0 V` | **`+V_DRV`** | Simultaneous toggle, 180.0° phase |
| Bit `'1'`, `t = 25.0 µs` (`TCNT1==199`, match #2) | `0` | `1` | `0 V` | `+V_DRV` | **`−V_DRV`** | 1 complete 40.000 kHz cycle |
| Bit `'1'`, `t = 10.000 ms` (match #800) → `carrier_off()` | `0` | `0` | `0 V` | `0 V` | **`0 V DC`** | 400 full cycles, zero net volt-second imbalance |

> **Verdict on Timer1:** **Hardware capability VERIFIED.** **`REV 1.0` firmware stop/start pseudocode DEFECTIVE — corrected in `REV 1.1`.** For cycle-exact bursts, count **800** `TIMER1_COMPA_vect` matches (or poll `OCF1A` in a tight loop during `carrier_on()`) rather than relying on `delay(10)`. Note: `TIMER1_COMPA_vect` at `80 kHz` leaves only `200` CPU cycles per ISR (tight!), so **polling `TIFR1 & (1<<OCF1A)`** inside the TX bit loop (with interrupts enabled or brief critical section) is far safer than an `80 kHz` ISR!

---

## 3. `TC4427AEPA` (`U2`) Driver Audit

### Verified Datasheet Parameters (Microchip DS20001423)
- **DIP-8 Pinout:** `1: NC`, `2: INA`, `3: GND`, `4: INB`, `5: OUTB`, `6: VDD`, `7: OUTA`, `8: NC` → **Matches schematic 100%.**
- **Topology:** Dual **non-inverting** 1.5 A peak MOSFET driver.
- **Supply Range:** `4.5 V to 18 V` operating; `+22 V` abs. max.
- **Logic Thresholds (`4.5–18 V`):** `V_IH ≥ 2.4 V` min, `V_IL ≤ 0.8 V` max. With `R1`/`R2 = 1 kΩ` and `R3`/`R4 = 10 kΩ`, `V_INA/B = 5.0 × 10/11 = 4.55 V` (**+2.15 V** margin over `V_IH min`).
- **Input Voltage Abs. Max:** `(V_DD + 0.3 V)` to `(GND − 5.0 V)`. Back-powering risk when USB = `5 V` and `+V_DRV = 0 V` is mitigated (not eliminated!) by `R1`/`R2` (`≤ 4.7 mA`); firmware must hold `D9`/`D10` LOW if `+V_DRV` is absent.
- **Output Resistance (`R_O`, `V_DD = 18 V, I_O = 10 mA`):** `7 Ω` typ. (`25°C`), **`10 Ω` max (`0–70°C`)**, **`11 Ω` max (`−40–85°C`)**, **`12 Ω` max (`−40–125°C`)**. *(Correction vs `REV 1.0`, which wrote "9–11 Ω max". Note `R_O` is slightly higher at `9–12 V` than at `18 V`.)*
- **Rise/Fall Time (`1000 pF` load):** `25 ns` typ. (`19–40 ns` across temp/grades).
- **Quiescent `I_DD`:** `100 µA` typ. (both inputs LOW), `1 mA` typ. (input HIGH).
- **PDIP Thermal Specs:** **`θ_JA = 89.3 °C/W`**, `P_D max = 730 mW` (`T_A ≤ +70°C`, `T_J max = +150°C`).

### Realistic Load Current & Output Network (`R10`, `R11`, `R12`) Check
Using a Butterworth–van Dyke (BVD) model with **verified generic `C_0 = 2500 pF` (`C_max = 3250 pF`)** and **UNVERIFIED typical `R_m ≈ 1000 Ω`** (reported empirical range for 16 mm 40 kHz open-type transducers: `~800–1500 Ω`):

- Static reactance @ `40 kHz`: $X_{C0} = \frac{1}{2\pi \cdot 40{,}000 \cdot 2.5\text{ nF}} = 1{,}592\ \Omega$ (`1,224 Ω` at `3250 pF`).
- Parallel `XD1` impedance at series resonance (`R_m = 1000 Ω || C_0 = 2500 pF`):
  $$|Z_{\text{XD1}}| = \frac{1}{\sqrt{(1/1000)^2 + (1/1592)^2}} \approx \mathbf{847\ \Omega}$$
- Series loop impedance (`R10 + R11 = 94 Ω`, `2·R_O ≈ 14 Ω` typ.): $Z_{\text{total}} \approx 955\ \Omega$ (conservative bound at `R_m = 400 Ω`: `~490 Ω`).
- **Fundamental RMS load current** (`+V_DRV = 11.52 V` @ `12 V` in → $V_{1,\text{rms}} = \frac{4}{\pi}\frac{11.52}{\sqrt{2}} \approx 10.37\text{ V}_{\text{rms}}$):
  - At `R_m = 1000 Ω`: $I_{1,\text{rms}} \approx \mathbf{10.9\text{ mA}_{\text{rms}}}$ (`~9.3 mA` into `C_0`? No, reactive+resistive sum: `6.5 mA` `C_0` + `10.4 mA` `R_m` in quadrature = `12.3 mA` total; divided by loop drop ≈ **`10.9 mA rms`**!).
  - At hypothetical low `R_m = 400 Ω`: $I_{1,\text{rms}} \approx \mathbf{21\text{ mA}_{\text{rms}}}$.
- **Edge capacitive peak current** (`ΔV = 2 × 11.52 = 23.0 V`, `R_loop = 108 Ω`): $I_{\text{pk}} \approx \mathbf{213\text{ mA}}$ (`222 mA` ideal @ `12.0 V`) — **6.7× below** `TC4427A` `1.5 A` peak rating.
- **Resistor dissipation (`R10`, `R11` = `47 Ω`, 1/4 W, continuous 100% mark @ `12 V`, `3250 pF`):**
  - Capacitive switching: $P_{\text{cap,total}} = 4 \cdot C_{\max} \cdot V^2 \cdot f = 74.9\text{ mW}$ → `32.6 mW` per `47 Ω` resistor.
  - Motional `I²R` (`R_m = 1 kΩ`): `(0.0104)² × 47 ≈ 5.1 mW` per resistor.
  - **Total per `47 Ω` resistor:** `≈ 38 mW` (**6.6× derated** below `250 mW`).
  - **Insertion loss across `R10 + R11 + 2·R_O ≈ 108 Ω` at `R_m = 1 kΩ`:** $20\log_{10}\!\left(\frac{1000}{1108}\right) \approx \mathbf{-0.89\text{ dB}}$ (minor — `REV 1.0` omitted this resistive term).
  - **Dead-short fault hazard (`F-06`):** If `TX_A` shorts to `TX_B`, `I ≈ 11.52 / 108 ≈ 107 mA` (DC-equivalent RMS during switching) → `P_R10 = P_R11 ≈ 0.53 W` (> `0.25 W` rating!) while staying below `F1`'s `0.50 A` hold current. Upgrade to **1/2 W** `47 Ω` resistors if fault-survivability is desired, or keep `1/4 W` with insulated `XD1` mounting and bench current limiting.
- **`U2` Total Dissipation & Junction Temp:**
  - `R_O` conduction (`~10–12 mW`) + quiescent (`~6.6 mW`) + internal crossover allowance (`~15–25 mW`, unverified curve) ≈ **`32–44 mW` total** (< `6%` of `730 mW` max!).
  - Temperature rise (`θ_JA = 89.3 °C/W`): `ΔT ≈ 2.9–3.9°C`!

> **Verdict on `TC4427AEPA` stage:** Electrically sound and very lightly stressed in normal operation; dead-short resistor rating (`F-06`) and USB-only back-power rule (`F-08`) documented.

---

## 4. Power Supply & Protection Recalculation

### External Supply Path (`J1 → F1 → D1 → D2 → +V_DRV`)
- **`F1` Part-Number Fix (`F-04`):** `Littelfuse RUEF050` **does not exist**. Valid parts:
  - **Bourns `MF-R050`:** `I_hold = 0.50 A`, `I_trip = 1.00 A`, `V_max = 60 VDC`, `R = 0.41–0.77 Ω` (`R_1max = 1.17 Ω` post-trip).
  - **Littelfuse `RXEF050`:** `I_hold = 0.50 A`, `I_trip = 1.00 A`, `V_max = 72 VDC`, `R = 0.50–0.77 Ω` (`R_1max = 1.17 Ω` post-trip).
  - **Littelfuse `RHEF050`:** `I_hold = 0.50 A`, `I_trip = 0.90–0.92 A`, `V_max = 30 VDC`, `R = 0.48–0.78 Ω`.
- **`D1` (`1N5819` Schottky):** `V_RRM = 40 V`, `I_F = 1 A`, `V_F ≈ 0.40 V` typ. @ `100 mA` (`0.60 V` max @ `1 A`). Reverse polarity protection works correctly upstream of both `U1 VIN` and `U2 VDD`.
- **Total rail drop @ `100 mA`:** `F1` (`0.08 V` max initial) + `D1` (`0.40 V` typ.) ≈ **`0.48 V`** → `+V_DRV ≈ 8.52 V` (@ `9.0 V` in) / `11.52 V` (@ `12.0 V` in).
- **`D2` (`P6KE15A` TVS, `F-05`):** `V_WM = 12.8 V`, `V_BR = 14.3–15.8 V`, `V_C = 21.2 V` (@ `28.3 A`, 10/1000 µs).
  - **Concern 1:** `21.2 V` exceeds `NCP1117ST50T3G` absolute max `V_IN = 20 V` by `+1.2 V` at peak rated surge (acceptable only against mild/moderate transients; clamps below `U2`'s `22 V` abs. max).
  - **Concern 2:** A `12.0 V +5%` adapter (`12.6 V`) sits only `0.2 V` below `V_WM = 12.8 V` upstream of `D1` (`0.6 V` downstream). Strictly use regulated `9.0–12.0 V DC`.
  - **Concern 3:** Sustained `18 V` wrong-adapter fault pushes `D2` into avalanche before `F1` trips (`1–4 s`), momentarily stressing `D2`.

### `NCP1117ST50T3G` Onboard Regulator Thermal Recalculation (`F-03`)
From onsemi datasheet: **SOT-223 `R_θJA = 160 °C/W`** (min. copper pad; actual UNO R3 copper pour is lower, unverified ~80–120 °C/W), **`R_θJC = 15 °C/W`**, **`V_DO max = 1.2 V`** (@ 800 mA), **`V_IN max = 20 V`**, `T_J max = 125°C` continuous (`~150°C` shutdown).

| Adapter Input | `+V_DRV` | `I_5V` Load | `P_D` (W) | `ΔT` @ `160°C/W` | `T_J` (`T_A=25°C`) | `T_J` (`T_A=40°C`) | Margin vs `125°C` (`40°C`) | Assessment |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **9.0 V** | 8.52 V | 65 mA (typ) | 0.229 W | +36.6°C | 61.6°C | 76.6°C | +48.4°C | **SAFE** |
| **9.0 V** | 8.52 V | 75 mA (budget) | 0.264 W | +42.2°C | 67.2°C | 82.2°C | +42.8°C | **SAFE** |
| **9.0 V** | 8.52 V | 105 mA (hi BL) | 0.370 W | +59.1°C | 84.1°C | 99.1°C | +25.9°C | **ACCEPTABLE** |
| **12.0 V** | 11.52 V | 65 mA (typ) | 0.424 W | +67.8°C | 92.8°C | 107.8°C | +17.2°C | **WARM (open air only)** |
| **12.0 V** | 11.52 V | 75 mA (budget) | 0.489 W | +78.2°C | 103.2°C | **118.2°C** | **+6.8°C** | **MARGINAL** |
| **12.0 V** | 11.52 V | 105 mA (hi BL) | 0.685 W | +109.5°C | **134.5°C** | **149.5°C** | **−24.5°C (FAIL)** | **OVER-TEMP / SHUTDOWN** |

*(At realistic UNO PCB `R_θJA ≈ 100 °C/W` [assumed, unverified], `12 V @ 75 mA` gives `ΔT ≈ 49°C` → `T_J ≈ 89°C` at `T_A = 40°C`, which is OK, **but** clone PCBs with thin pours can approach `140–160 °C/W`.)*

**Engineering Action:** Default recommendation is **regulated `9.0 V DC`** (gives ~`17 Vpp` drive with large thermal margin). If `12 V DC` is needed for maximum SPL in an enclosure or with a higher-current LCD backlight, power `U1` via a small external `5 V` switching buck module (or check actual `T_case` with an IR thermometer during `T9`).

---

## 5. Transducer Load: Verified vs Assumed Parameters

| Parameter | Value Used in Design | Status | Source / Verification Needed |
| :--- | :--- | :---: | :--- |
| Nominal frequency `f_0` | `40.0 kHz` | **Verified** | Generic TCT40 datasheet (`±0.5 kHz` T, `±1.0 kHz` R) |
| Static capacitance `C_0` | `2000–2500 pF ±30%` (`C_max = 3250 pF`) | **Verified (generic)** | Generic TCT40 datasheet @ `1 kHz, < 1 V` — **measure physical unit** |
| Physical part is `T` (TX) vs `R` (RX) | Unconfirmed | **BLOCKER** | **Inspect can stamp + vendor PDF** |
| Continuous max drive voltage | `~20 Vrms` (`80 Vpp` peak) | **Partially verified** | Some vendor sheets omit `Vrms`; **confirm vendor PDF** |
| Motional resistance `R_m` | `~1000 Ω` (range `800–1500 Ω`) | **ASSUMED** | Typical BVD value for 16 mm 40 kHz open-type; **sweep impedance** |
| Mechanical `Q` & ringing decay | `~0.5–2 ms` (qualitative) | **ASSUMED** | Measure RX envelope to validate `100 bps` (`10 ms/bit`) |
| Shell-to-pin continuity | Unknown | **UNVERIFIED** | **DMM check before mounting; isolate shell regardless** |
| Exact beam angle (`−6 dB`) | `~60°–80°` | **Verified (generic)** | Confirm from vendor directivity plot |

---

## 6. Final Recommendations Before Any Power-Up

1. **Physical check first (`F-01`):** Photograph/inspect `XD1` marking (`T` vs `R`), measure `C_0` @ 1 kHz and shell-to-pin continuity, and obtain the exact vendor datasheet PDF.
2. **Adopt `REV 1.1` firmware sequence (`F-02`):** Use explicit `FOC1A|FOC1B` latch initialization and polling of `OCF1A` for 800 half-cycles per `'1'` bit.
3. **Start bring-up at `9.0 V DC` regulated (`F-03`):** Current-limit bench PSU to `150 mA`, populate `U1`+`DS1`+`K1` first, verify `TP1`/`TP2` multi-burst phase lock **before** populating `U2` or connecting `XD1`.
4. **Upgrade `R10`/`R11` to `1/2 W` (optional hardening, `F-06`)** and keep `R5` sized so LCD backlight draw stays `≤ 10–15 mA`.
5. **Re-run review after physical bench data (`T1`–`T11`)** to move status from `NOT APPROVED FOR POWER-UP` to bench-validated.
