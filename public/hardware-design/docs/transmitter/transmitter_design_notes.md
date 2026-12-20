# UltraLink Transmitter (TX) — Design Notes

> **Status:** `REV 1.1` — **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`** (see [transmitter_design_review.md](transmitter_design_review.md) & [transmitter_revision_log.md](transmitter_revision_log.md)).  
> **Scope:** Standalone one-way transmitter hardware (`TX → Ultrasonic Channel → RX`). This package is kept standalone inside `hardware-design/transmitter/` and is **not** integrated into the web showcase UI yet.

---

## 1. End-to-End Signal Flow & Communication Logic

```text
[User Text Entry via 4×4 Keypad (K1)]
          │  (8-pin passive matrix scan, T9-style multi-tap, LCD feedback on DS1)
          ▼
[Arduino UNO R3 (U1, ATmega328P @ 16 MHz, 2 KB SRAM)]
  1. Edit UTF-8 message buffer (≤ 64 bytes hardware payload max)
  2. Assemble Phase 2 Binary Packet:
     PREAMBLE (4 B: 55 55 55 55) | SYNC (2 B: D3 91) | LENGTH (2 B BE) | SEQ (1 B) | PAYLOAD (0..64 B) | CRC-16 (2 B BE)
  3. Compute CRC-16/CCITT-FALSE over SYNC+LENGTH+SEQ+PAYLOAD
     (poly 0x1021, init 0xFFFF, no reflection, xorout 0x0000; check: "123456789" → 0x29B1)
  4. Modulate bitstream using OOK around 40.000 kHz nominal carrier (Timer1 CTC)
     • Bit '1': Enable Timer1 OC1A (D9) & complementary OC1B (D10) for T_bit (e.g., 10 ms @ 100 bps)
     • Bit '0': Stop Timer1 & drive D9 = D10 = LOW (0 V differential DC)
          │
          ▼  (R1/R2 1 kΩ protection + R3/R4 10 kΩ pull-downs)
[Dual High-Speed MOSFET Driver (U2: TC4427AEPA, DIP-8, +V_DRV = 9–12 V)]
  • Full-bridge complementary push-pull drive (OUTA, OUTB swing 0 V to +V_DRV)
  • Zero DC bias across transducer during OOK idle ('0')
          │
          ▼  (R10/R11 47 Ω damping + R12 100 kΩ bleed)
[Ultrasonic Transducer (XD1: TCT40-16R* — verify T vs R!)]
          │
          ▼
  ))) 40 kHz Acoustic OOK Wave → Ultrasonic Air Channel → Receiver (RX) )))
```

### Strictly One-Way Contract
- **No return path:** There is no receiver transducer, no acknowledgement (`ACK`), no retransmission handshake, and no bidirectional protocol on this transmitter.
- **Honest UI feedback:** After shifting out the final bit of the frame, `DS1` LCD displays **`TX DONE (NO ACK)`** or **`SENT #seq`** — **never** `"DELIVERED"` or `"RECEIVED"`.
- **Packet size & airtime:**
  - Protocol overhead = `4 (preamble) + 2 (sync) + 2 (length) + 1 (seq) + 2 (CRC)` = **11 bytes (88 bits)** ([packet.ts](../../src/core/packet.ts)).
  - Maximum hardware payload = **64 bytes** ([staticProtocol.ts](../../src/services/staticProtocol.ts)), giving a **maximum frame size of 75 bytes (600 bits)**.
  - At the showcase's default `100 bps` ([modulation.ts](../../src/core/modulation.ts)), `T_bit = 10 ms` (400 cycles of 40 kHz), so a full 75-byte frame takes **`6.0 s`** to transmit (minimum empty-payload 11-byte frame = `0.88 s`). Actual usable bit rate on physical hardware depends on transducer ringing decay and must be measured on the bench.

---

## 2. Ultrasonic Transducer Selection & Critical Part-Number Finding

### Verified / Reported Generic Specifications (16 mm Open-Type 40 kHz Piezo Pair)
Across standard manufacturer/distributor datasheets (e.g., SparkFun-hosted TCT40 datasheet and distributor sheets):
- **Center / Nominal Frequency:** `40 kHz` (±0.5 to ±1.0 kHz tolerance)
- **Static Capacitance (`C_0`):** `~2000–2500 pF` (±20% to ±30%, measured at `1 kHz, < 1 V`)
- **Directivity / Beam Angle:** `~60°–80°` (−6 dB)
- **Maximum Driving Voltage:** `80 Vp-p` peak-to-peak across typical sheets; continuous drive often limited to `≤ 20 Vrms` depending on vendor variant & duty cycle.
- **Temperature:** Operating `−20°C to +70°C` (typical); storage `−40°C to +80°C`.

### Critical Discrepancy: `TCT40-16R` vs `TCT40-16T`
- The existing project docs (`HardwareConfigPage.tsx`, `DocumentationPage.tsx`, `TransmitterPage.tsx`) and task specification refer to **`TCT40-16R`** as the transmitter transducer.
- **Datasheet fact:** Standard manufacturer convention defines:
  - **`TCT40-16T`** = **Transmitter** (`T`), optimized for high acoustic output (`SPL ≥ 110–117 dB` at 40 kHz, `0 dB = 0.02 mPa`, typically tested at `10 Vrms`).
  - **`TCT40-16R`** = **Receiver** (`R`), optimized for acoustic sensitivity (`≥ −65 to −75 dB` at 40 kHz, `0 dB = 1 V/Pa` or `1 V/µbar`).
- Many hobbyist kits bundle the pair under a single listing title like `"TCT40-16R"` or `"TCT40-16T/R"`. **Action required:** Inspect the physical metal housing stamp (`T` vs `R`) and use the **`T`-stamped (`TCT40-16T`) unit** as `XD1` for transmission. Do not assume `TCT40-16R` matches `TCT40-16T` SPL or continuous-drive ratings.

### Why Direct Arduino GPIO Drive Was Rejected
1. **Voltage limitation:** Arduino UNO R3 pins only swing `0–5 V` (single-ended `5 Vpp` ≈ `1.59 Vrms` fundamental sine, **~16 dB lower** than a `10 Vrms` test reference!).
2. **Peak capacitive current:** A `2500 pF` piezo (up to `3250 pF` at +30%) driven by fast CMOS edges demands steep `C·dV/dt` charging spikes that exceed the ATmega328P recommended `20 mA` per-pin limit (`40 mA` abs. max) and induce severe ground bounce and supply noise affecting the LCD/keypad/MCU.
3. **Isolation & robustness:** An external driver (`U2`) decouples the ATmega328P from reactive transducer transients, ESD, and higher-voltage drive rails.

---

## 3. Driver Stage Design (`U2`: TC4427AEPA Complementary Full-Bridge)

### Why `TC4427AEPA` Over Alternatives
| Candidate | Assessment for 40 kHz TX |
| :--- | :--- |
| **Direct Arduino GPIO** | Rejected: only `5 Vpp`, capacitive current spikes, risk of MCU brownout/damage. |
| **Single-ended `2N2222` NPN** | Simple, but drives only `0..V_DD` (half the swing), requires resistor/inductor pull-up (dissipates heat or risks voltage spikes), and BJT saturation storage time slows 40 kHz edges. |
| **`L293D` H-bridge** | Rejected: bipolar Darlington output stage has ~2–3 V total drop, slow switching at 40 kHz, and higher dissipation than a CMOS MOSFET driver. |
| **`MAX232` charge pump** | Rejected: outputs limited to `< 15 mA`, high impedance, insufficient for robust capacitive switching near resonance. |
| **`TC4428A` (inv + non-inv)** | Close alternative (needs only 1 MCU pin `D9`), **but** holding `D9 = LOW` during bit `0` parks `OUTA = 0 V`, `OUTB = +V_DRV` → **continuous DC bias across the piezo during idle** (requires an extra series DC-blocking cap). |
| **`TC4427AEPA` (selected)** | **Optimal:** Dual non-inverting 1.5 A MOSFET driver in easy DIP-8, `4.5–18 V` rail, TTL/CMOS compatible (`V_IH ≥ 2.4 V`, `V_IL ≤ 0.8 V`), `7 Ω` typ. output impedance, fast ~19–25 ns transitions. Driven by `OC1A` (`D9`) and `OC1B` (`D10`), giving **double voltage swing (`2 × V_DRV` peak-to-peak)** AND **zero DC bias (`0 V`) across the transducer during bit `0`**. |

### Carrier Generation Math (ATmega328P Timer1 @ 16 MHz)
Using **CTC mode** (`WGM13:0 = 0b0100`, TOP = `OCR1A`), prescaler `N = 1` (`CS12:0 = 0b001`), toggling `OC1A` (`D9`) and `OC1B` (`D10`) on compare match:

$$f_{\text{OC1x}} = \frac{f_{\text{CLK}}}{2 \cdot N \cdot (1 + \text{OCR1A})} = \frac{16{,}000{,}000}{2 \cdot 1 \cdot (1 + 199)} = 40{,}000.00\text{ Hz}$$

**Deterministic Phase-Lock & Safe-Stop Sequences (`REV 1.1` — fixes `REV 1.0` `F-02`):**

> **Important (`REV 1.0` bug fix):** Disconnecting `COM1A`/`COM1B = 00` and writing `PORTB = 0` does **not** reset the internal `OC1A`/`OC1B` compare-match flip-flops. If a prior burst ended on an odd toggle, strobing only `FOC1B` can produce `(OC1A, OC1B) = (1, 1)` (in-phase → `0 V` output!). Always force **both** latches explicitly inside `cli()`/`sei()`.

- **Carrier-ON (bit `'1'`):**
  1. `cli(); TCCR1B = 0; TCNT1 = 0; OCR1A = 199; OCR1B = 199;`
  2. `TCCR1A = (1<<COM1A1) | (1<<COM1B1) | (1<<COM1B0);` (`OC1A` = Clear [`10`], `OC1B` = Set [`11`])
  3. `TCCR1C = (1<<FOC1A) | (1<<FOC1B);` (guarantees internal `OC1A=0, OC1B=1`; does not clear `TCNT1` or set `OCF1x`)
  4. `TCCR1A = (1<<COM1A0) | (1<<COM1B0);` (switch both to Toggle [`01`]; pin states stay `(0, 1)`)
  5. `TIFR1 = (1<<OCF1A) | (1<<OCF1B);`
  6. `TCCR1B = (1<<WGM12) | (1<<CS10); sei();` (CTC Mode 4, `N = 1` → synchronous 180° toggle every `12.500 µs`)
- **Carrier-OFF (bit `'0'`, idle, & full-cycle burst end after 800 `OCF1A` polls = `10.000 ms` @ `100 bps`):**
  1. `cli(); TCCR1B = 0;`
  2. `TCCR1A = (1<<COM1A1) | (1<<COM1B1);` (both Clear [`10`])
  3. `TCCR1C = (1<<FOC1A) | (1<<FOC1B);` (forces **both** internal latches & pins to `0`)
  4. `TCCR1A = 0; TIFR1 = (1<<OCF1A) | (1<<OCF1B); sei();` (`PORTB1=PORTB2=0` holds `0 V DC`)

*(Poll `TIFR1 & (1<<OCF1A)` to count 800 half-cycles = 400 full cycles, avoiding an `80 kHz` ISR with only 200 CPU cycles/match. See full truth table in [transmitter_design_review.md](transmitter_design_review.md).)*

> **Resonator Tolerance Note:** The Arduino UNO R3 clocks the ATmega328P with a ceramic resonator (typically ±0.5% tolerance), so the actual carrier may lie within `39.8–40.2 kHz`. This sits inside typical `±0.5–1.0 kHz` transducer tolerance, but should be measured against the physical transducer's impedance/response peak on the bench (`OCR1A` can be tuned in 0.2 kHz steps if needed: `OCR1A = 198 → 40.20 kHz`, `OCR1A = 200 → 39.80 kHz`).

### Drive Voltage, Damping Resistors (`R10`, `R11`), & Power Analysis (`REV 1.1`)
Let $V = +V_{\text{DRV}}$ (after `F1` max initial `0.77 Ω` + `D1` typ. `0.40 V` drop ≈ `0.48 V` @ `100 mA`), $C_0 = 2500\text{ pF}$ (`C_max = 3250 pF`), $R_O \approx 7\ \Omega$ typ. (`10–12 Ω` max @ 18 V, slightly higher @ 9–12 V), and BVD motional resistance **`R_m ≈ 1000 Ω` (ASSUMED typical for 16 mm 40 kHz open-type — unverified!)**:

- **With `9.0 V` regulated adapter (`+V_DRV ≈ 8.52 V` — recommended default):**
  - Differential waveform: `±8.52 V` (`17.0 Vpp`), fundamental ≈ `7.67 Vrms` (coolest `U1` thermals).
- **With `12.0 V` regulated adapter (`+V_DRV ≈ 11.52 V`):**
  - Differential waveform: `±11.52 V` (`23.0 Vpp`), fundamental $V_{1,\text{rms}} = \frac{4}{\pi}\frac{11.52}{\sqrt{2}} \approx 10.37\text{ V}_{\text{rms}}$ (~`10 Vrms` typical TX test level).
- **Series damping `R10 = R11 = 47 Ω` (`R_loop ≈ 47 + 47 + 2 × 7 = 108 Ω`):**
  - Parallel `XD1` impedance @ series resonance (`R_m = 1000 Ω || C_0 = 2500 pF`, $X_{C0} = 1592\ \Omega$): $|Z_{\text{XD1}}| \approx 847\ \Omega$; total loop `~955 Ω` → $I_{1,\text{rms}} \approx \mathbf{10.9\text{ mA}_{\text{rms}}}$ (`~21 mA` if hypothetical `R_m = 400 Ω`).
  - Peak capacitive edge current @ `11.52 V`: $I_{\text{pk}} = 23.04 / 108 \approx \mathbf{213\text{ mA}}$ (6.7×–7× below `TC4427A` 1.5 A rating).
  - RC corner @ `C_max = 3250 pF`: $f_c = \frac{1}{2\pi \cdot 108 \cdot 3.25\text{ nF}} \approx 453\text{ kHz}$; resistive insertion loss against `R_m = 1 kΩ`: $20\log_{10}(1000/1108) \approx \mathbf{-0.89\text{ dB}}$.
  - Pure capacitive supply power (worst-case 100% continuous mark @ `12 V`, `3250 pF`):
    $$P_{\text{cap}} = 4 \cdot C_{\max} \cdot V^2 \cdot f = 4 \cdot (3.25\times 10^{-9}) \cdot 12^2 \cdot 40{,}000 \approx 74.9\text{ mW}$$
  - Total per `47 Ω` resistor (capacitive `~32.6 mW` + motional `~5.1 mW`): **`~38 mW`** (6.6× below `250 mW`). **`U2` total ≈ `32–44 mW`** (`θ_JA = 89.3 °C/W` → `ΔT ≈ 3–4°C`, < 6% of `730 mW` max).
  - **Short-circuit fault caveat (`F-06`):** A dead short across `TX_A`–`TX_B` @ `12 V` drives `~107 mA` (`~0.53 W` per `47 Ω` resistor > `0.25 W` rating) **without tripping `F1` (`0.50 A` hold)**. Use `1/2 W` resistors if short-survivability is needed.

### Input Protection (`R1`–`R4`)
- **`R3 = R4 = 10 kΩ` pull-downs:** Guarantee `INA = INB = 0 V` (`OUTA = OUTB = 0 V`) whenever `U1` is in reset, bootloader, or Hi-Z.
- **`R1 = R2 = 1 kΩ` series resistors:**
  - During normal drive (`5 V`): $V_{\text{IN}} = 5.0 \times \frac{10}{11} = 4.55\text{ V}$ (**+2.15 V** margin over `V_IH min = 2.4 V`).
  - Back-power protection: `TC4427A` DS20001423 limits `V_IN ≤ VDD + 0.3 V`. If USB powers `U1` while external `+V_DRV = 0 V`, `R1`/`R2` cap clamp current to `< (5.0 - 0.3) / 1000 = 4.7 mA`. **Still avoid enabling TX carrier without `+V_DRV` powered.**
  - RC delay (`C_IN ≈ 12 pF`): `τ ≈ 909 Ω × 12 pF ≈ 10.9 ns` (negligible at 40 kHz).

### Static Charge Bleed (`R12 = 100 kΩ`)
- Prevents static/pyroelectric voltage accumulation across `XD1` when unplugged or tapped mechanically (`τ = R12·C0 ≈ 250 µs`). Power loss during continuous `12 V` mark is only `12² / 100k = 1.44 mW`.

---

## 4. 16×2 LCD (`DS1`) & 4×4 Keypad (`K1`) Design Notes

### LCD 4-Bit Parallel Write-Only Interface
- Saves 4 MCU pins vs 8-bit mode while staying completely independent of I2C expander backpacks (per requirement B).
- `R/W` (Pin 5) tied hard to `GND` eliminates any chance of the 5 V LCD driving data back onto `D5–D8` during timing or firmware bugs.
- `RV1` (`10 kΩ` linear pot) sweeps `VO` across `0–5 V` for temperature/viewing-angle contrast tuning.
- `C1` (`100 nF`) placed at Pins 1–2 suppresses switching glitches from `U2` / long jumper leads.
- `R5` (`220 Ω`) safely limits backlight current even if the module omits an internal resistor (`~3.6 mA` @ `V_F = 4.2 V`; `~8.6 mA` @ `V_F = 3.1 V`).

### Keypad Matrix Scanning & Text Entry UX
- Because a 4×4 keypad offers only 16 keys (`0–9, A–D, *, #`), firmware implements **T9-style multi-tap text entry** (see full key table in schematic Zone 4):
  - `2–9`: cycle letters/digits (e.g., `2 → a/b/c`); `1`: punctuation; `0`: space.
  - `A`: mode cycle (`abc → ABC → 123`); `B`: backspace; `C`: clear buffer.
  - `*`: cursor left; `#`: confirm current multi-tap char / cursor right.
  - `D`: frame packet (≤ 64 B UTF-8), compute CRC-16/CCITT-FALSE, and start OOK transmission.
- **Electrical scanning rule:** Keep inactive columns in **`INPUT` (Hi-Z)** and only drive the single currently scanned column `OUTPUT LOW` (matching Arduino's `Keypad.h` behavior). `R6–R9` (`1 kΩ`) provide hardware short-circuit protection (worst-case bug current `≤ 2.3 mA`, valid `V_IL ≤ 0.26 V` against `R_PU min = 20 kΩ`).
- **Debouncing:** Membrane bounce ≤ `5 ms`; firmware should debounce ≥ `15–25 ms`.
- **No matrix diodes fitted:** Single-key typing needs no diodes; simultaneous 3-key chords can cause ghosting (optional `1N4148` per switch if chording is ever needed).

---

## 5. Power Supply Budget & Thermal Analysis

| Subsystem | Rail | Typical Current | Worst-Case Budget | Source / Basis |
| :--- | :---: | :---: | :---: | :--- |
| Arduino UNO R3 (`U1`) | `+5V` | ~45–50 mA | 55 mA | Typical UNO R3 idle draw (**confirm clone**) |
| 16×2 LCD Logic (`DS1`) | `+5V` | 1.5 mA | 4 mA | HD44780U datasheet |
| LCD Backlight (`DS1` + `R5=220 Ω`) | `+5V` | 3.6–8.6 mA | 10 mA | Calculated (`V_F = 3.0–4.2 V`; **confirm**) |
| Contrast Pot (`RV1=10 kΩ`) | `+5V` | 0.5 mA | 0.5 mA | `5 V / 10 kΩ` |
| Keypad (`K1`, `INPUT_PULLUP`) | `+5V` | 0 mA (idle) | 1.0 mA | 4 keys held simultaneously (`R_PU min = 20 kΩ`) |
| **Subtotal `+5V` Rail** | **`+5V`** | **~51–61 mA** | **~71 mA** | **Fed by `U1` onboard `NCP1117ST50T3G`** |
| Driver Quiescent (`U2`) | `+V_DRV` | 0.1–1.0 mA | 2.0 mA | TC4427A DS20001423 |
| Capacitive 40 kHz Drive (`U2`+`XD1`) | `+V_DRV` | ~2–3 mA avg (50% duty) | 6.2 mA avg (100% mark) | `4·C_max·V·f` @ 12 V, 3250 pF |
| Acoustic Motional Load (`XD1` @ res.) | `+V_DRV` | *Unverified* | +25 mA allowance | **Confirm via bench current measurement** |
| Pull-downs + Bleed (`R1–R4`, `R12`) | `+V_DRV` | ~0.6 mA | 1.1 mA | Calculated |
| **Total External Adapter Current** | **`+V_IN`** | **~65–85 mA** | **~105 mA** | **`F1` = 500 mA hold (≥ 4.7× headroom)** |

### Onboard `NCP1117ST50T3G` Thermal Dissipation (`U1`, `REV 1.1` — `R_θJA = 160 °C/W` Min. Pad)
Per onsemi `NCP1117` datasheet: SOT-223 `R_θJA = 160 °C/W` (min. copper pad; actual UNO R3 copper pour is lower, unverified ~80–120 °C/W), `V_DO max = 1.2 V` (@ 800 mA), `V_IN abs. max = 20 V`, `T_J max = 125°C` continuous (`~150°C` shutdown). Using `+V_DRV = 8.52 V` (@ `9.0 V` in) / `11.52 V` (@ `12.0 V` in):

| Adapter | `I_5V` | `P_D` | `ΔT` @ `160°C/W` | `T_J` (`25°C` / `40°C` amb.) | Assessment |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **9.0 V (rec.)** | 65–75 mA | 0.23–0.26 W | +37–42°C | `62–67°C` / `77–82°C` | **SAFE** |
| **9.0 V (rec.)** | 105 mA (hi BL) | 0.37 W | +59°C | `84°C` / `99°C` | **ACCEPTABLE** |
| **12.0 V** | 65–75 mA | 0.42–0.49 W | +68–78°C | `93–103°C` / **`108–118°C`** | **WARM / MARGINAL** |
| **12.0 V** | 105 mA (hi BL) | 0.685 W | +110°C | **`135°C` / `150°C`** | **OVER-TEMP (FAIL)** |

> **Recommendation:** Use **regulated `9.0 V DC`** by default and keep LCD backlight `≤ 10–15 mA`. If `12 V DC` is needed in an enclosure or with a bright backlight, supply `U1` via an external `5 V` switching buck module instead of `NCP1117`.

### Supply Separation & Protection Notes (`REV 1.1`)
- **Logic/driver rail separation:** `+V_DRV` feeds both `U2 VDD` and `U1 VIN` (linearly isolated on `+5V` via `NCP1117`). An optional series ferrite bead or `10 Ω` RC filter before `U1 VIN` further suppresses `40 kHz` / `20 ns` switching noise on `+5V`.
- **`D2` (`P6KE15A`) clamp note:** `V_C = 21.2 V` (@ `28.3 A`) exceeds `NCP1117` `V_IN abs. max = 20 V` by `+1.2 V` at peak surge, and `V_WM = 12.8 V` leaves only `0.2 V` margin at `12.6 V` (+5% adapter). Sustained `18 V` fault stresses `D2` during `F1` trip time.
- **USB-only back-power rule:** DS20001423 lists `V_IN ≤ VDD + 0.3 V` with no continuous ESD diode current rating — keep `D9`/`D10` idle LOW whenever `+V_DRV = 0 V`.

### Decoupling & Grounding Strategy
- **Star ground** established near `J1` / `C4` (`GND` return): separate `U2` Pin 3 high-`dI/dt` return path from low-current `DS1` / `K1` / `U1` logic returns to minimize ground bounce on LCD control lines.
- **Keep loops tight:** `C2` (`100 nF`) and `C3` (`10 µF`) must sit within `< 10 mm` of `U2` Pins 6 and 3.
- **Separate wiring harnesses:** Route `TX_A`/`TX_B` as a short twisted pair away from `DS1` ribbon and `K1` leads to reduce 40 kHz crosstalk.
