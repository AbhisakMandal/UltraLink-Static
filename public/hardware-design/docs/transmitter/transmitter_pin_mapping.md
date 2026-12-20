# UltraLink Transmitter (TX) — Complete Pin Mapping

> **Status:** `REV 1.1` — **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`** (pending physical transducer ID & bench tests `T1`–`T11`).  
> **Scope:** Standalone one-way transmitter (`TX → 40 kHz Ultrasonic Channel → RX`). No receiver acknowledgement (ACK) and no bidirectional communication.  
> **Workspace reference:** Matches [transmitter_circuit_rev1_1.svg](transmitter_circuit_rev1_1.svg) (`REV 1.0` preserved in [transmitter_circuit.svg](transmitter_circuit.svg)), [transmitter_bom.md](transmitter_bom.md), [transmitter_design_notes.md](transmitter_design_notes.md), [transmitter_validation.md](transmitter_validation.md), [transmitter_design_review.md](transmitter_design_review.md), and [transmitter_revision_log.md](transmitter_revision_log.md).

---

## 1. Arduino UNO R3 (`U1`, ATmega328P @ 16 MHz, 5 V Logic) — Complete Pin Assignment

All 20 Arduino UNO R3 I/O pins (`D0`–`D13`, `A0`–`A5`) are accounted for below.

| Arduino Pin | ATmega328P Pin / Port | Alt. Peripheral | Direction / Mode | Connected To (RefDes & Pin) | Signal Name | Purpose & Design Rationale | Conflict / Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **D0** | Pin 2 (`PD0`) | `RXD` (USART) | Reserved | ATmega16U2 USB-UART | `USB_RX` | Firmware flashing & optional serial debug console (115,200 bps). Not required at standalone runtime. | **RESERVED** — No external load |
| **D1** | Pin 3 (`PD1`) | `TXD` (USART) | Reserved | ATmega16U2 USB-UART | `USB_TX` | Firmware flashing & optional serial debug console (115,200 bps). Not required at standalone runtime. | **RESERVED** — No external load |
| **D2** | Pin 4 (`PD2`) | `INT0` | Unconnected | — | `SPARE_INT0` | Kept free to preserve compatibility with the provisional combined-system RX `LM393` comparator input (`HardwareConfigPage.tsx`). | **SPARE / RESERVED** |
| **D3** | Pin 5 (`PD3`) | `OC2B` / `INT1` | `OUTPUT` (GPIO) | `DS1` Pin 4 (`RS`) | `LCD_RS` | 16×2 LCD Register Select (`0` = instruction, `1` = character data). Timer2 unused. | **ASSIGNED** — Verified |
| **D4** | Pin 6 (`PD4`) | `T0` | `OUTPUT` (GPIO) | `DS1` Pin 6 (`E`) | `LCD_E` | 16×2 LCD Enable strobe (falling-edge latch). | **ASSIGNED** — Verified |
| **D5** | Pin 11 (`PD5`) | `OC0B` / `T1` | `OUTPUT` (GPIO) | `DS1` Pin 11 (`DB4`) | `LCD_D4` | 16×2 LCD 4-bit data bus bit 4. Timer0 prescaler left untouched (`millis()`/`micros()` safe). | **ASSIGNED** — Verified |
| **D6** | Pin 12 (`PD6`) | `OC0A` / `AIN0` | `OUTPUT` (GPIO) | `DS1` Pin 12 (`DB5`) | `LCD_D5` | 16×2 LCD 4-bit data bus bit 5. Timer0 prescaler left untouched. | **ASSIGNED** — Verified |
| **D7** | Pin 13 (`PD7`) | `AIN1` | `OUTPUT` (GPIO) | `DS1` Pin 13 (`DB6`) | `LCD_D6` | 16×2 LCD 4-bit data bus bit 6. | **ASSIGNED** — Verified |
| **D8** | Pin 14 (`PB0`) | `ICP1` | `OUTPUT` (GPIO) | `DS1` Pin 14 (`DB7`) | `LCD_D7` | 16×2 LCD 4-bit data bus bit 7. | **ASSIGNED** — Verified |
| **D9** | Pin 15 (`PB1`) | **`OC1A` (Timer1)** | `OUTPUT` (CTC toggle) | `TP1` → `R1` (1 kΩ) → `U2` Pin 2 (`INA`) + `R3` (10 kΩ to GND) | `TX_CARR_A` | Primary 40.000 kHz OOK carrier phase A (50% duty). Matches provisional project pin map (`HardwareConfigPage.tsx`). Requires atomic `FOC1A`/`FOC1B` latch init/clear (`REV 1.1`, see design notes). | **ASSIGNED** — Timer1 Ch. A |
| **D10** | Pin 16 (`PB2`) | **`OC1B` (Timer1)** | `OUTPUT` (CTC toggle) | `TP2` → `R2` (1 kΩ) → `U2` Pin 4 (`INB`) + `R4` (10 kΩ to GND) | `TX_CARR_B` | Complementary 40.000 kHz OOK carrier phase B (180° inverted vs `D9` during burst). Forced `LOW` via `COM1B=10` + `FOC1B` on bit `0` for zero DC bias across `XD1`. | **ASSIGNED** — Timer1 Ch. B |
| **D11** | Pin 17 (`PB3`) | `MOSI` / `OC2A` | `OUTPUT LOW` when scanned; `INPUT` (Hi-Z) when idle | `R6` (1 kΩ) → `K1` Pin 5 (`C1`) | `KP_C1` | 4×4 keypad Column 1 (`1, 4, 7, *`). Series 1 kΩ prevents damage if two columns ever fight during firmware bugs. | **ASSIGNED** — SPI unused |
| **D12** | Pin 18 (`PB4`) | `MISO` | `OUTPUT LOW` when scanned; `INPUT` (Hi-Z) when idle | `R7` (1 kΩ) → `K1` Pin 6 (`C2`) | `KP_C2` | 4×4 keypad Column 2 (`2, 5, 8, 0`). | **ASSIGNED** — SPI unused |
| **D13** | Pin 19 (`PB5`) | `SCK` | `OUTPUT` (onboard LED) | Onboard `LMV358` buffer → `L` LED | `TX_STATUS` | Visual TX-active / heartbeat indicator (no external pin load; UNO R3 buffers `D13` through `LMV358`). | **ASSIGNED** — Onboard LED |
| **A0** (`D14`) | Pin 23 (`PC0`) | `ADC0` | `INPUT_PULLUP` | `K1` Pin 1 (`R1`) | `KP_R1` | 4×4 keypad Row 1 (`1, 2, 3, A`). Internal `R_PU` = 20–50 kΩ (ATmega328P DS40002061B). | **ASSIGNED** — Digital GPIO |
| **A1** (`D15`) | Pin 24 (`PC1`) | `ADC1` | `INPUT_PULLUP` | `K1` Pin 2 (`R2`) | `KP_R2` | 4×4 keypad Row 2 (`4, 5, 6, B`). | **ASSIGNED** — Digital GPIO |
| **A2** (`D16`) | Pin 25 (`PC2`) | `ADC2` | `INPUT_PULLUP` | `K1` Pin 3 (`R3`) | `KP_R3` | 4×4 keypad Row 3 (`7, 8, 9, C`). | **ASSIGNED** — Digital GPIO |
| **A3** (`D17`) | Pin 26 (`PC3`) | `ADC3` | `INPUT_PULLUP` | `K1` Pin 4 (`R4`) | `KP_R4` | 4×4 keypad Row 4 (`*, 0, #, D`). | **ASSIGNED** — Digital GPIO |
| **A4** (`D18`) | Pin 27 (`PC4`) | `SDA` (I2C) | `OUTPUT LOW` when scanned; `INPUT` (Hi-Z) when idle | `R8` (1 kΩ) → `K1` Pin 7 (`C3`) | `KP_C3` | 4×4 keypad Column 3 (`3, 6, 9, #`). I2C unused in 4-bit parallel LCD design. | **ASSIGNED** — I2C unused |
| **A5** (`D19`) | Pin 28 (`PC5`) | `SCL` (I2C) | `OUTPUT LOW` when scanned; `INPUT` (Hi-Z) when idle | `R9` (1 kΩ) → `K1` Pin 8 (`C4`) | `KP_C4` | 4×4 keypad Column 4 (`A, B, C, D`). I2C unused. | **ASSIGNED** — I2C unused |

### Power Header Pins (`U1` Arduino UNO R3)

| Header Pin | Net | Connected To | Notes |
| :--- | :--- | :--- | :--- |
| **`VIN`** | `+V_DRV` | `D1` (`1N5819`) cathode (fused via `F1`) | Supplies onboard `NCP1117ST50T3G` 5 V LDO (≈ 8.5 V at 9 V adapter, ≈ 11.5 V at 12 V adapter). Note: `VIN` bypasses UNO's onboard `M7` diode, so external `D1` provides reverse-polarity protection. |
| **`5V`** | `+5V` | `DS1` Pin 2 (`VDD`), `RV1` end 1, `R5` → `DS1` Pin 15 (`LED+`), `C5` (100 nF) | Regulated logic rail (~65–75 mA total estimated load). |
| **`3.3V`** | — | **NC** (Unconnected) | Not used by any TX peripheral. |
| **`GND`** (×3) | `GND` | Star ground point (`J1` return, `U2` Pin 3, `DS1` Pins 1/5/16, `RV1` end 3, `R3`/`R4`, `C1`–`C5`, `D2` anode) | Keep high-`dI/dt` `U2` Pin 3 return path short and separated from LCD/keypad returns up to the star point. |
| **`RESET`** | — | Internal only | No external reset override wired. |

> **ICSP Header Note:** `D11` (`MOSI`), `D12` (`MISO`), and `D13` (`SCK`) are also brought out on the 6-pin ICSP header. Standard Arduino sketch uploads use USB-Serial (`D0`/`D1`). If ICSP flashing is ever used, avoid pressing keypad keys during programming (`R6`/`R7` = 1 kΩ isolate `K1`).

---

## 2. 16×2 Character LCD (`DS1`, HD44780-Compatible) — Pin Mapping

| LCD Pin | Symbol | Connection | Notes |
| :---: | :--- | :--- | :--- |
| 1 | `VSS` | `GND` | Logic ground (0 V). |
| 2 | `VDD` | `+5V` + `C1` (100 nF ceramic to `VSS`) | 5 V logic supply (`C1` placed physically at Pins 1–2). |
| 3 | `VO` | `RV1` Pin 2 (wiper of 10 kΩ linear pot) | Contrast adjust (`RV1` Pin 1 = `+5V`, Pin 3 = `GND`). Typical optimal `VO` ≈ 0.5–1.5 V. |
| 4 | `RS` | `U1` `D3` | Register Select. |
| 5 | `R/W` | `GND` | **Write-only.** Eliminates risk of 5 V read-mode bus contention. |
| 6 | `E` | `U1` `D4` | Enable strobe. |
| 7 | `DB0` | **NC** | Unused in 4-bit parallel mode. |
| 8 | `DB1` | **NC** | Unused in 4-bit parallel mode. |
| 9 | `DB2` | **NC** | Unused in 4-bit parallel mode. |
| 10 | `DB3` | **NC** | Unused in 4-bit parallel mode. |
| 11 | `DB4` | `U1` `D5` | Data nibble bit 4 (LSB of upper/lower nibble). |
| 12 | `DB5` | `U1` `D6` | Data nibble bit 5. |
| 13 | `DB6` | `U1` `D7` | Data nibble bit 6. |
| 14 | `DB7` | `U1` `D8` | Data nibble bit 7 (MSB). |
| 15 | `LED+` (A) | `+5V` via `R5` (220 Ω, 1/4 W) | **Confirm physical module silkscreen & LED `V_F` / onboard resistor.** Some clones reverse Pins 15/16. |
| 16 | `LED−` (K) | `GND` | Backlight cathode. |

---

## 3. 4×4 Matrix Membrane Keypad (`K1`, 8-Pin Connector) — Pin Mapping

> **Batch Warning:** Generic membrane keypads occasionally mirror pins 1–8 (`C4..R1` instead of `R1..C4`). Verify row/column continuity with a multimeter before soldering or finalizing the firmware pin arrays.

| Keypad Pin | Matrix Line | Connected To | Keys on Line |
| :---: | :--- | :--- | :--- |
| 1 | `R1` (Row 1) | `U1` `A0` (`D14`) — `INPUT_PULLUP` | `1`, `2`, `3`, `A` |
| 2 | `R2` (Row 2) | `U1` `A1` (`D15`) — `INPUT_PULLUP` | `4`, `5`, `6`, `B` |
| 3 | `R3` (Row 3) | `U1` `A2` (`D16`) — `INPUT_PULLUP` | `7`, `8`, `9`, `C` |
| 4 | `R4` (Row 4) | `U1` `A3` (`D17`) — `INPUT_PULLUP` | `*`, `0`, `#`, `D` |
| 5 | `C1` (Col 1) | `U1` `D11` via `R6` (1 kΩ) | `1`, `4`, `7`, `*` |
| 6 | `C2` (Col 2) | `U1` `D12` via `R7` (1 kΩ) | `2`, `5`, `8`, `0` |
| 7 | `C3` (Col 3) | `U1` `A4` (`D18`) via `R8` (1 kΩ) | `3`, `6`, `9`, `#` |
| 8 | `C4` (Col 4) | `U1` `A5` (`D19`) via `R9` (1 kΩ) | `A`, `B`, `C`, `D` |

---

## 4. Ultrasonic Driver (`U2`: TC4427AEPA, DIP-8) & Transducer (`XD1`)

| `U2` Pin | Name | Connection | Function |
| :---: | :--- | :--- | :--- |
| 1 | `NC` | Unconnected | No internal connection (Microchip DS20001423). |
| 2 | `INA` | `R1` (1 kΩ from `D9`/`OC1A`) + `R3` (10 kΩ to `GND`) | Non-inverting driver A input (`V_IH ≥ 2.4 V`, `V_IL ≤ 0.8 V`). |
| 3 | `GND` | Star `GND` (short, low-inductance return) | Driver ground return. |
| 4 | `INB` | `R2` (1 kΩ from `D10`/`OC1B`) + `R4` (10 kΩ to `GND`) | Non-inverting driver B input (complementary 180° carrier). |
| 5 | `OUTB` | `R11` (47 Ω, 1/4 W) → `TP4` (`TX_B`) → `XD1` Term. 2 | Bridge leg B output (0 V to `+V_DRV`). |
| 6 | `VDD` | `+V_DRV` + `C2` (100 nF X7R) + `C3` (10 µF / 25 V) | Driver supply (4.5–18 V operating; 22 V abs max). |
| 7 | `OUTA` | `R10` (47 Ω, 1/4 W) → `TP3` (`TX_A`) → `XD1` Term. 1 | Bridge leg A output (0 V to `+V_DRV`). |
| 8 | `NC` | Unconnected | No internal connection (Microchip DS20001423). |

- **`R12` (100 kΩ, 1/4 W):** Connected across `TX_A` and `TX_B` (parallel to `XD1`) as a static/pyroelectric charge bleed resistor.
- **`XD1` (`TCT40-16T*` — currently listed as `TCT40-16R` in project docs; UNVERIFIED):** Connected across `TX_A` and `TX_B`.
  - **CRITICAL (`NOT APPROVED FOR POWER-UP`):** Standard datasheets identify **`TCT40-16T`** as the **Transmitter** and **`TCT40-16R`** as the **Receiver**. Verify the physical transducer marking (`T` vs `R`) and exact vendor datasheet before any power-up.
  - **CRITICAL:** Keep the aluminum transducer housing **electrically isolated** from `GND` / chassis when using differential bridge drive (`TX_A`, `TX_B` both swing `0 V` to `+V_DRV`).

---

## 5. ATmega328P Port Current & Resource Conflict Check

| ATmega328P Port Group | Pins Used in This Design | Est. Max Current | Datasheet Limit (DS40002061B) | Status |
| :--- | :--- | :---: | :---: | :---: |
| **Port B** (`PB0–PB5`) | `D8` (LCD DB7), `D9`/`D10` (`R1+R3`/`R2+R4`), `D11`/`D12` (KP C1/C2), `D13` (LMV358 buffer) | < 3 mA total | 100 mA sink / 150 mA source (group) | **PASS** (< 3%) |
| **Port C** (`PC0–PC5`) | `A0–A3` (KP R1–R4 pull-ups), `A4–A5` (KP C3/C4) | ≤ 1.0 mA (4 keys held) | 100 mA sink / 150 mA source (group) | **PASS** (< 1%) |
| **Port D** (`PD0–PD7`) | `D0`/`D1` (reserved UART), `D2` (spare), `D3–D7` (LCD control/data) | < 1 mA | 100 mA sink / 150 mA source (group) | **PASS** (< 1%) |
| **Total Package `VCC`/`GND`** | All pins combined | < 5 mA (MCU core separate) | 200 mA abs max per pin | **PASS** |
| **Hardware Timers** | **Timer0:** Arduino `millis()`/`micros()` (untouched)<br>**Timer1:** 40.000 kHz CTC (`OC1A`/`OC1B`)<br>**Timer2:** Free / unused | — | — | **ZERO CONFLICT** |
| **Libraries** | `LiquidCrystal` (bit-banged GPIO + Timer0), `Keypad` (GPIO + `millis()`) | — | — | **ZERO CONFLICT** |

---

## 6. Test Points

| Test Point | Net | Safe Measurement Method |
| :---: | :--- | :--- |
| `TP1` | `D9 / OC1A` | Oscilloscope Ch. 1 referenced to `GND` (0–5 V square wave, 40 kHz during bit `1`, 0 V during bit `0`). |
| `TP2` | `D10 / OC1B` | Oscilloscope Ch. 2 referenced to `GND` (180° inverted vs `TP1` during bit `1`, 0 V during bit `0`). |
| `TP3` | `TX_A` | Oscilloscope Ch. 1 referenced to `GND` (0 to `+V_DRV` square wave). |
| `TP4` | `TX_B` | Oscilloscope Ch. 2 referenced to `GND`. **Use `CH1 − CH2` math or a differential probe. NEVER clip a grounded scope probe's GND lead to `TX_B`!** |
