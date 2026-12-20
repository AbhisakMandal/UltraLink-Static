# UltraLink Transmitter (TX) — Revision Log

All revisions apply exclusively to `hardware-design/transmitter/`. Original **`REV 1.0`** schematic files are preserved untouched for audit traceability.

---

## Revision Summary

| Revision | Date | Status / Verdict | Key Files |
| :---: | :---: | :--- | :--- |
| **`REV 1.0`** | 2026-12-20 | Pre-bench initial draft *(superseded by `REV 1.1`)* | `transmitter_circuit.svg` *(preserved)*, `transmitter_circuit.png` *(preserved)* |
| **`REV 1.1`** | 2026-12-20 | **`APPROVED FOR SIMULATION`** / **`NOT APPROVED FOR POWER-UP`** | `transmitter_circuit_rev1_1.svg`, `transmitter_circuit_rev1_1.png`, updated `.md` files, `transmitter_design_review.md`, `transmitter_revision_log.md` |

---

## `REV 1.0` → `REV 1.1` Detailed Change Log

Triggered by independent adversarial hardware review documented in [transmitter_design_review.md](transmitter_design_review.md).

| Finding ID | Category | Change Made | Files Updated |
| :---: | :--- | :--- | :--- |
| **F-01** | **CRITICAL — Transducer Identity** | Relabeled `XD1` callout explicitly as `TCT40-16T*` / `VERIFY CAN ('T' vs 'R')` and changed sheet status pill & title block to **`NOT APPROVED FOR POWER-UP`**. | `transmitter_circuit_rev1_1.svg/.png`, `transmitter_bom.md`, `transmitter_pin_mapping.md`, `transmitter_design_notes.md`, `transmitter_validation.md` |
| **F-02** | **HIGH — Timer1 CTC Latch Bug** | Replaced defective `REV 1.0` start/stop sequence (`COM1x=00` + `FOC1B` alone, which leaves internal `OC1A`/`OC1B` latches stale and can yield in-phase `0 V` output) with atomic `COM1A=10, COM1B=11` + `FOC1A\|FOC1B` start init and `COM1A=10, COM1B=10` + `FOC1A\|FOC1B` stop, plus `OCF1A` 800-half-cycle polling and state/transition truth table. Updated `U1` internal annotation on schematic. | `transmitter_circuit_rev1_1.svg/.png`, `transmitter_design_notes.md`, `transmitter_pin_mapping.md`, `transmitter_validation.md` |
| **F-03** | **HIGH — `NCP1117ST50T3G` Thermals** | Recalculated power & junction temperature using onsemi datasheet **`R_θJA = 160 °C/W`** (min. pad) at `T_A = 25°C` and `40°C` across `65 / 75 / 105 mA` loads. Changed default recommendation to **regulated `9 V DC`**; flagged `12 V DC` as marginal inside enclosures / over-temp at `105 mA`. Updated Zone 1 thermal box on schematic. | `transmitter_circuit_rev1_1.svg/.png`, `transmitter_design_notes.md`, `transmitter_bom.md`, `transmitter_validation.md` |
| **F-04** | **MEDIUM — Invalid PTC Part Example** | Removed non-existent **`Littelfuse RUEF050`** example from BOM. Replaced with verified **`Bourns MF-R050`** (60 VDC) and **`Littelfuse RXEF050`** (72 VDC) / **`RHEF050`** (30 VDC) with exact `R_min`/`R_max`/`R_1max` values. | `transmitter_circuit_rev1_1.svg/.png`, `transmitter_bom.md`, `transmitter_validation.md` |
| **F-05** | **MEDIUM — `P6KE15A` TVS Clamp Margin** | Documented that `P6KE15A` `V_C = 21.2 V` (@ 28.3 A) exceeds `NCP1117` `V_IN abs. max = 20 V` by `+1.2 V`, `V_WM = 12.8 V` gives only `0.2 V` margin at `12.6 V` (+5% adapter), and sustained `18 V` fault stresses `D2` during `F1` trip time. | `transmitter_bom.md`, `transmitter_design_notes.md`, `transmitter_validation.md` |
| **F-06** | **MEDIUM — `R10`/`R11` Short-Fault Risk** | Added dead-short fault calculation (`TX_A`–`TX_B` short @ `12 V` → `~107 mA`, `~0.53 W` per `47 Ω` resistor > `0.25 W` rating, below `F1` hold current); noted optional `1/2 W` hardening. | `transmitter_bom.md`, `transmitter_design_notes.md`, `transmitter_validation.md` |
| **F-07** | **LOW–MED — `TC4427A` & BVD Load Calc** | Corrected DS20001423 `R_O max` from `9–11 Ω` to **`10 Ω` (0–70°C) / `11 Ω` (−40–85°C) / `12 Ω` (−40–125°C)**; added `θ_JA = 89.3 °C/W`; added BVD load estimate (`R_m ≈ 1 kΩ` assumed → `|Z| ≈ 847 Ω`, `I_1,rms ≈ 10.9 mA`, `I_pk ≈ 213 mA`, `−0.89 dB` resistive loss, `~38 mW` per `47 Ω`). | `transmitter_circuit_rev1_1.svg/.png`, `transmitter_bom.md`, `transmitter_design_notes.md` |
| **F-08** | **MEDIUM — Supply Noise & USB Back-Power** | Documented optional ferrite/10 Ω decoupling between `+V_DRV` and `U1 VIN` and reinforced rule against driving `D9`/`D10` HIGH while `+V_DRV = 0 V` (DS20001423 lists no continuous ESD clamp current rating). | `transmitter_design_notes.md`, `transmitter_validation.md` |

---

## Preserved `REV 1.0` Files
- [transmitter_circuit.svg](transmitter_circuit.svg) — Original `REV 1.0` vector schematic (unchanged).
- [transmitter_circuit.png](transmitter_circuit.png) — Original `REV 1.0` PNG export (unchanged).

---

## Open Blockers Preventing Power-Up Approval
1. Physical transducer identification (`TCT40-16T` vs `TCT40-16R` housing stamp + vendor datasheet PDF).
2. DMM check of `XD1` shell-to-pin continuity + `C_0` @ 1 kHz + non-conductive mount confirmation.
3. DMM check of `DS1` backlight/Pins 15–16 polarity and `K1` Pins 1–8 matrix ordering.
4. Selection of exact `F1` part number (`MF-R050` / `RXEF050` / `RHEF050`).
5. Execution of physical bench tests `T1`–`T11` (currently **NOT RUN**).
