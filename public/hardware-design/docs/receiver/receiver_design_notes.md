# UltraLink Receiver (RX) — Design Notes

> **Status:** `REV 1.0` — **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`**.  
> **Strictly One-Way:** Receives ultrasonic OOK frames only. No ACK transmitter, no reverse path.

---

## 1. Why `LM393` Alone Is Insufficient (Amplifier Comparison)

A `TCT40-16R` echo arrives at microvolt-to-low-millivolt amplitude (`Sens. ≥ −65 dB`, `0 dB = 1 V/Pa` → `~0.56 mVrms/Pa`). `LM393` is a **digital comparator** with `±2 mV` typ (`±5 mV` max) input offset voltage and no linear feedback stability — connecting `TCT40-16R` straight to `LM393` fails completely for weak echoes.

| Op-Amp Candidate | Supply Range | GBW | Slew Rate | Assessment @ 40 kHz on Single 5 V |
| :--- | :---: | :---: | :---: | :--- |
| **`LM358`** | 3–32 V | ~1 MHz | 0.3–0.6 V/µs | **Rejected:** `A_OL(40 kHz) ≈ 25 (28 dB)` — insufficient loop gain for ×20–30 stages; crossover distortion & poor swing (`V_CC − 1.5 V`). |
| **`TL072`** | ≥ 6–10 V (min) | 3 MHz | 13 V/µs | **Rejected:** Cannot operate properly from single 5 V supply (poor common-mode & output headroom). |
| **`MCP6002`** | 1.8–6.0 V | 1 MHz | 0.6 V/µs | **Rejected:** Too slow for high-gain 40 kHz stages. |
| **`MCP6022-I/P` (selected)** | **2.5–5.5 V** | **10 MHz** | **7.0 V/µs** | **Selected:** DIP-8, RRIO, `A_OL(40 kHz) ≈ 250 (48 dB)`, `e_n = 8.7 nV/√Hz`, `I_q ≈ 1 mA/ch`. |

---

## 2. Complete Analog Front-End Calculations

1. **Input Protection & High-Pass Biasing:**
   - `R_R1 = 100 kΩ` bleeds static charge without loading `TCT40-16R` (`X_C0 = 1.59 kΩ`).
   - `R_P1 = 1 kΩ` + antiparallel `1N4148` (`D_R1`, `D_R2`) clamp spikes to `~±0.7 V` while remaining off for µV–mV echoes.
   - `C_R1 = 10 nF` + `R_R2 = 100 kΩ` to `VREF_2V5` (`2.50 V`): $f_{\text{HP,in}} = \frac{1}{2\pi \cdot 100\text{k} \cdot 10\text{ nF}} = 159\text{ Hz}$ (blocks DC & mains hum).
2. **Stage 1 (`U_R2A`, Non-Inverting AC Amp):**
   - `G_1 = 1 + R_R5 / R_R4 = 1 + 20k/1k = +21 V/V (+26.4 dB)`.
   - `C_R2 = 1 µF` makes DC gain = `1.0` (`V_out,DC = 2.50 V`, `f_HP = 159 Hz`).
   - Loop gain @ 40 kHz: `250 / 21 ≈ 11.9 (21.5 dB)`.
3. **Inter-Stage Filter & Stage 2 (`U_R2B`, Inverting Band-Pass):**
   - `C_R3 = 3.3 nF`, `R_R6 = 2.2 kΩ` → $f_{\text{HP}} = \frac{1}{2\pi \cdot 2200 \cdot 3.3\text{ nF}} \approx \mathbf{21.9\text{ kHz}}$.
   - `R_R7 = 33 kΩ || C_R4 = 68 pF` → $|G_2| = 33\text{k}/2.2\text{k} = 15\text{ V/V (+23.5 dB)}$, $f_{\text{LP}} = \frac{1}{2\pi \cdot 33\text{k} \cdot 68\text{ pF}} \approx \mathbf{70.9\text{ kHz}}$.
   - **Combined Nominal Gain:** `21 × 15 = 315 V/V (+50.0 dB)`.
   - **Effective Gain @ 40 kHz (incl. RC roll-off):** $315 \times 0.876 \times 0.871 \approx \mathbf{240\text{ V/V (+47.6 dB)}}$.
   - **Example:** `3 mVrms` echo → `0.72 Vrms` (`2.04 Vpp` at `TP_R2`); `1 mVrms` echo → `0.24 Vrms` (`0.68 Vpp`); `> 10 mVrms` clips softly near rails (CMOS RRIO, no phase reversal).
4. **Clamped Voltage-Doubler Envelope Detector (`C_R5`, `D_R3`, `D_R4`, `C_R6`, `R_R8`):**
   - `D_R3` (`BAT85` to `GND`) provides DC restoration, preventing baseline sag on long strings of `'1'` bits (e.g., `0xFF`).
   - `D_R4` (`BAT85`, `V_F ≈ 0.24 V @ 0.1 mA`, `t_rr ~ 4–5 ns`) rectifies positive peaks onto `C_R6 = 10 nF`, discharged by `R_R8 = 47 kΩ`.
   - Time constant: $\tau_{\text{env}} = 47\text{ k}\Omega \times 10\text{ nF} = \mathbf{470\ \mu\text{s}}$ (`18.8` cycles of 40 kHz; `5τ ≈ 2.35 ms`, fits comfortably inside `10 ms` bit period at `100 bps`).
   - Idealized peak output: $V_{\text{env}} \approx V_{\text{pp,TP\_R2}} - 2 V_F$ (e.g., `2.04 − 0.56 ≈ 1.48 V` @ `3 mVrms` input; `0.68 − 0.48 ≈ 0.20 V` @ `1 mVrms` input).
5. **Schmitt Comparator (`U_R3A`, `LM393P`):**
   - **Single-supply `V_ICR` safety:** TI SLCS005 specifies `0` to `V_CC − 2.0 V` (`0–3.0 V` over temp @ 5 V). Adding **`R_R10 = 10 kΩ`** above `RV_R1 = 10 kΩ` hard-clamps threshold **`V_TH ∈ [0.00, 2.50] V`** — impossible to violate `V_ICR`!
   - **Hysteresis (`R_R11 = 10 kΩ`, `R_R12 = 470 kΩ`, `R_R13 = 4.7 kΩ`):** $\Delta V_H \approx 5.0 \times \frac{10\text{k}}{10\text{k} + 470\text{k} + 4.7\text{k}} \approx \mathbf{103\text{ mV}}$.
   - **Pull-up (`R_R13 = 4.7 kΩ`):** Open-collector `OUT1` pulls to `+5.0 V` (`1`), sinks `1.06 mA` (`V_OL ≈ 0.15 V`, `0`).

---

## 3. 12-Step Receiver Operation (Strictly One-Way)

1. **Ultrasonic Reception:** `TCT40-16R` converts 40 kHz air pressure variations to low-level AC voltage.
2. **Signal Conditioning:** Protection clamps, AC coupling, 2-stage `MCP6022` gain (~47.6 dB @ 40 kHz) & ~22–71 kHz band-pass filtering, `BAT85` envelope detection.
3. **Comparator Threshold Detection:** `LM393P` compares `ENV_OUT` against `V_TH` with ~103 mV hysteresis → `5 V` digital pulse stream on `D2`.
4. **Digital Bit Recovery:** `U_R1` samples `D2` (`INT0` / `micros()` or Timer1 input-capture style oversampling, e.g., 8–16 samples/bit at `100 bps`).
5. **Preamble Detection:** Detects alternating `1010...` pattern (`0x55 0x55 0x55 0x55`) for bit-clock alignment.
6. **Synchronization:** Sliding 16-bit window locks onto exact sync word **`0xD391`**.
7. **Length Extraction:** Reads 16-bit big-endian payload length (`LENGTH`, rejected if `> 64` bytes!).
8. **Payload Recovery:** Shifts `LENGTH` bytes + 1-byte `SEQUENCE` into SRAM buffer (MSB-first).
9. **CRC-16 Validation:** Computes **CRC-16/CCITT-FALSE** over `SYNC | LENGTH | SEQ | PAYLOAD` (`"123456789" → 0x29B1`).
10. **Message Reconstruction:** If CRC matches, validates UTF-8 and appends to small SRAM ring buffer; if CRC fails, logs `CRC ERROR` (never silently accepts corrupted bytes).
11. **LCD Display:** Shows decoded text, `#SEQ`, and `CRC OK` / `CRC ERR` on `DS_R1`.
12. **Navigation & Storage:** `SW1` (`PREV`), `SW2` (`NEXT`), `SW3` (`CLEAR`) browse stored messages locally without any PC connection or return ACK.

---

## 4. Power Budget & Hardware Limitations

- **Current @ `+5V`:** `U_R1` (~45–50 mA) + `U_R2` (`~2–3 mA`) + `U_R3` (`~0.5–1 mA`) + `DS_R1` (~1.5 mA + ≤ 10 mA BL) + pots/pull-ups (~2 mA) ≈ **`~61–67 mA`**.
- **Thermal @ `9.0 V` reg. (`+V_RX ≈ 8.52 V`):** `P_D ≈ 3.52 × 0.065 = 0.23 W` → `T_J ≈ 62°C` (@ `25°C`) / `77°C` (@ `40°C`, `R_θJA = 160°C/W` min. pad) — **SAFE**.
- **Key Limitations (honestly disclosed):**
  - **Minimum detectable signal:** ~`0.6–1.0 mVrms` theoretical (limited by `BAT85` knee `~0.48 Vpp` + `LM393` offset ±5 mV + ambient ultrasonic noise).
  - **Wide-band BPF (`~22–71 kHz`):** Rejects voice/mains hum well, **not** narrow-band (`Q = 20`) — strong adjacent ultrasonic noise (switching supplies, SMPS coils, keys jingling) can raise false triggers. A steeper active Sallen-Key / MFB 40 kHz BPF is a future upgrade if bench noise demands it.
  - **Communication range:** **Not claimed.** Depends on TX SPL, alignment (`60–80°` beam), air absorption, reflections, and room noise.
  - **Fixed envelope `τ`:** `470 µs` works cleanly near `50–300 bps`; higher bit rates (`≥ 1 kbps`) smear bits heavily.
