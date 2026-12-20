# UltraLink Receiver (RX) — Complete Pin Mapping

> **Status:** `REV 1.0` — **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`** (pending physical part checks & bench validation).  
> **Scope:** Strictly one-way standalone receiver (`Acoustic Channel → RX`). **No transmit driver, no ACK transducer, no return path.**  
> **Matches:** [receiver_circuit.svg](receiver_circuit.svg), [receiver_bom.md](receiver_bom.md), [receiver_design_notes.md](receiver_design_notes.md).

---

## 1. RX Arduino UNO R3 (`U_R1`, ATmega328P @ 16 MHz, 5 V Logic)

| Arduino Pin | ATmega328P Pin / Port | Mode | Connected To | Signal | Purpose & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **D0** | Pin 2 (`PD0` / `RXD`) | Reserved | ATmega16U2 USB-UART | `USB_RX` | Flashing & optional read-only debug log. |
| **D1** | Pin 3 (`PD1` / `TXD`) | Reserved | ATmega16U2 USB-UART | `USB_TX` | Flashing & optional read-only debug log. |
| **D2** | Pin 4 (`PD2` / `INT0`) | **`INPUT`** (external pull-up!) | `U_R3A` (`LM393P`) Pin 1 (`OUT1`) via `R_R13` (4.7 kΩ to `+5V`) | `RX_DIG` | **Digital bit input** (matches provisional `HardwareConfigPage.tsx` map). External interrupt `INT0` / edge capture supported. |
| **D3** | Pin 5 (`PD3`) | `OUTPUT` | `DS_R1` Pin 4 (`RS`) | `LCD_RS` | 16×2 LCD Register Select. |
| **D4** | Pin 6 (`PD4`) | `OUTPUT` | `DS_R1` Pin 6 (`E`) | `LCD_E` | 16×2 LCD Enable strobe. |
| **D5** | Pin 11 (`PD5`) | `OUTPUT` | `DS_R1` Pin 11 (`DB4`) | `LCD_D4` | 16×2 LCD 4-bit data bus bit 4. |
| **D6** | Pin 12 (`PD6`) | `OUTPUT` | `DS_R1` Pin 12 (`DB5`) | `LCD_D5` | 16×2 LCD 4-bit data bus bit 5. |
| **D7** | Pin 13 (`PD7`) | `OUTPUT` | `DS_R1` Pin 13 (`DB6`) | `LCD_D6` | 16×2 LCD 4-bit data bus bit 6. |
| **D8** | Pin 14 (`PB0`) | `OUTPUT` | `DS_R1` Pin 14 (`DB7`) | `LCD_D7` | 16×2 LCD 4-bit data bus bit 7. |
| **D9–D12** | `PB1–PB4` | NC | Unconnected | `SPARE` | **No TX driver or ACK hardware connected.** |
| **D13** | Pin 19 (`PB5`) | `OUTPUT` | Onboard `LMV358` buffer → `L` LED | `RX_STAT` | CRC-valid frame / activity LED (no external load). |
| **A0** (`D14`) | Pin 23 (`PC0`) | `INPUT_PULLUP` | `SW1` → `GND` | `BTN_PREV` | Navigate to previous stored received message. |
| **A1** (`D15`) | Pin 24 (`PC1`) | `INPUT_PULLUP` | `SW2` → `GND` | `BTN_NEXT` | Navigate to next stored received message. |
| **A2** (`D16`) | Pin 25 (`PC2`) | `INPUT_PULLUP` | `SW3` → `GND` | `BTN_CLEAR` | Clear local RX message ring buffer. |
| **A3** (`D17`) | Pin 26 (`PC3` / `ADC3`) | `INPUT` (opt.) | `TP_R3` (`ENV_OUT`) via optional 10 kΩ | `ENV_MON` | Optional ADC envelope monitor / calibration aid (not required for bit recovery). |
| **A4–A5** | `PC4–PC5` | NC | Unconnected | `SPARE` | Free. |

### Power Header Pins (`U_R1`)
- **`VIN`:** `+V_RX` (fused `F_R1` + Schottky `D_R5` ≈ 8.5 V @ 9 V DC regulated adapter).
- **`5V`:** `+5V` digital rail → `DS_R1`, `RV_R2`, `R_R14`, `R_R13` (comparator pull-up), and `R_R15` (10 Ω RC filter → `+5V_ANA`).
- **`3.3V`:** NC.
- **`GND`:** Star ground (`GND_RX` — **electrically isolated from TX `GND_TX`**).

---

## 2. Analog IC Pinouts

### `U_R2`: `MCP6022-I/P` (Microchip, DIP-8, Dual 10 MHz RRIO Op-Amp, `+5V_ANA`)
| Pin | Symbol | Connection | Role |
| :-: | :--- | :--- | :--- |
| 1 | `OUTA` | `R_R5` (20 kΩ), `TP_R1`, `C_R3` (3.3 nF) | Stage 1 output (`G1 = +21`) |
| 2 | `−INA` | `R_R5` (20 kΩ) & `R_R4` (1 kΩ) + `C_R2` (1 µF → `GND`) | Inverting feedback (DC gain = 1) |
| 3 | `+INA` | `C_R1` (10 nF) + `R_R2` (100 kΩ → `VREF_2V5`) | AC-coupled, biased RX input |
| 4 | `VSS` | `GND_RX` | Negative supply (single-supply GND) |
| 5 | `+INB` | `VREF_2V5` (`2.50 V` bias) | Stage 2 mid-rail reference |
| 6 | `−INB` | `R_R6` (2.2 kΩ) + `R_R7` (33 kΩ) `\|\|` `C_R4` (68 pF) | Stage 2 summing node (`\|G2\| = 15`, `f_LP ≈ 70.9 kHz`) |
| 7 | `OUTB` | `R_R7 \|\| C_R4`, `TP_R2`, `C_R5` (100 nF) | Stage 2 output → envelope detector |
| 8 | `VDD` | `+5V_ANA` (`C_R11` 100 nF close to pins 8–4) | Filtered 5 V analog supply |

### `U_R3`: `LM393P` (Texas Instruments, DIP-8, Dual Open-Collector Comparator, `+5V_ANA`)
| Pin | Symbol | Connection | Role |
| :-: | :--- | :--- | :--- |
| 1 | `OUT1` | `R_R13` (4.7 kΩ → `+5V`), `R_R12` (470 kΩ → `IN1+`), `TP_R4`, `U_R1 D2` | Open-collector digital output (`RX_DIG`) |
| 2 | `IN1−` | `RV_R1` wiper (`0–2.50 V` clamped by `R_R10` 10 kΩ) | Threshold reference (`V_TH < 3.0 V` `V_ICR`!) |
| 3 | `IN1+` | `R_R11` (10 kΩ from `TP_R3`) + `R_R12` (470 kΩ hysteresis) | Demodulated envelope input (`0–2 V`) |
| 4 | `GND` | `GND_RX` | Ground |
| 5 | `IN2+` | `GND_RX` | Unused Ch. B safely terminated |
| 6 | `IN2−` | `VREF_2V5` | Unused Ch. B safely terminated |
| 7 | `OUT2` | **NC** | Open-collector OFF (no oscillation) |
| 8 | `VCC` | `+5V_ANA` | Filtered analog supply |

---

## 3. 16×2 LCD (`DS_R1`, HD44780-Compatible)
Same 4-bit write-only mapping as TX (`D3=RS`, `D4=E`, `D5–D8=DB4–DB7`, `Pin 5 R/W=GND`, `Pins 7–10 NC`, `Pin 15 LED+` via `R_R14 = 220 Ω` — confirm polarity/onboard resistor — `Pin 16=GND`, `RV_R2 = 10 kΩ` contrast, `C_R8 = 100 nF`).
