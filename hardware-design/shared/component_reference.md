# UltraLink — Verified Component Datasheet Reference

| Component | Manufacturer & P/N | Pkg | Supply | Key Verified Ratings / Limits | Source | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **ATmega328P** (on UNO R3) | Microchip `ATMEGA328P-PU` | DIP-28 | 5.0 V (16 MHz) | `I_IO` 20 mA rec / 40 mA abs; port 100 mA sink / 150 mA src; `V_CC/GND` 200 mA abs; `R_PU` 20–50 kΩ; `V_IH` ≥ 0.6 V_CC, `V_IL` ≤ 0.3 V_CC | DS40002061B | VERIFIED FROM DATASHEET |
| **`NCP1117ST50T3G`** (UNO LDO) | onsemi | SOT-223 | `V_IN` ≤ 20 V | `V_out` 5.0 V, `V_DO` ≤ 1.2 V (@ 800 mA), `R_θJA` 160°C/W (min. pad), `R_θJC` 15°C/W, `T_J` ≤ 125°C cont. | onsemi NCP1117 | VERIFIED FROM DATASHEET |
| **`TC4427AEPA`** | Microchip | DIP-8 | 4.5–18 V (22 V abs) | 1.5 A pk dual non-inv; `V_IH` ≥ 2.4 V, `V_IL` ≤ 0.8 V; `R_O` 7 Ω typ / 10 Ω (0–70°C) / 11 Ω (−40–85°C) / 12 Ω (−40–125°C); `θ_JA` 89.3°C/W; `P_D` 730 mW; `I_Q` 0.1/1 mA | DS20001423 | VERIFIED FROM DATASHEET |
| **`MCP6022-I/P`** | Microchip | DIP-8 | 2.5–5.5 V | Dual RRIO op-amp; `GBW` 10 MHz; `SR` 7 V/µs; `e_n` 8.7 nV/√Hz; `I_q` 1 mA/ch typ; `PM` 65°; `I_SC` ±30 mA | DS20001685 | VERIFIED FROM DATASHEET |
| **`LM393P`** | Texas Instruments | DIP-8 | 2–36 V | Dual open-collector comp.; `V_ICR` 0..`V_CC − 1.5 V` typ (`−2.0 V` temp); `I_CC` 0.4 mA typ; `V_IO` ±2 mV typ (±5 mV max); `t_resp` 1.3 µs typ; `V_OL` 250–400 mV @ 4 mA | SLCS005 | VERIFIED FROM DATASHEET |
| **`BAT85`** | Vishay | DO-35 | 30 V `V_RRM` | 200 mA; `V_F` 0.24 V @ 0.1 mA / 0.32 V @ 1 mA; `C_d` ≤ 10 pF; `t_rr` ~4–5 ns | Vishay BAT85 | VERIFIED FROM DATASHEET |
| **`1N5819`** | Vishay | DO-41 | 40 V `V_RRM` | 1 A; `V_F` 0.45–0.50 V typ / 0.60 V max @ 1 A | Vishay 1N5819 | VERIFIED FROM DATASHEET |
| **`P6KE15A`** | Vishay | DO-15 | `V_WM` 12.8 V | 600 W TVS; `V_BR` 14.3–15.8 V; `V_C` 21.2 V max @ 28.3 A (10/1000 µs) | Vishay P6KE15A | VERIFIED FROM DATASHEET |
| **`MF-R050` / `RXEF050`** | Bourns / Littelfuse | Radial | 60 V / 72 V | `I_hold` 0.50 A, `I_trip` 1.00 A, `R_max` 0.77 Ω, `R_1max` 1.17 Ω | Bourns / Littelfuse | VERIFIED FROM DATASHEET |
| **`HD44780U` LCD** | Hitachi / compat. | 16-pin | 5.0 V | `I_DD` 1–2 mA typ (≤ 4 mA max); `V_IH` ≥ 2.2 V, `V_IL` ≤ 0.6 V | HD44780U | VERIFIED / CONFIRM BL |
| **`TCT40-16T` / `TCT40-16R`** | Generic 16 mm piezo | 2-pin | `T`: 80 Vpp max | 40.0 kHz (`±0.5` T / `±1.0` R); `C_0` ~2000–2500 pF ±30%; `T` SPL ≥ 117 dB; `R` Sens ≥ −65 dB | SparkFun TCT40 summary | **REQUIRES PHYSICAL CONFIRMATION** |
