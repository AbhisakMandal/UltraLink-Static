# UltraLink Complete System — Signal Flow

| Stage | Domain | Hardware / Block | Input → Output |
| :-: | :---: | :--- | :--- |
| 1 | Digital (TX) | `K1` 4×4 Keypad → `U1` | Multi-tap key closures → UTF-8 buffer (`≤ 64 B` / pkt; longer messages fragmented) |
| 2 | Digital (TX) | `U1` Framing & CRC-16 | Payload → `55 55 55 55 \| D3 91 \| LEN \| SEQ \| PAYLOAD \| CRC-16` (`≤ 75 B` = `600 bits`) |
| 3 | Digital/PWM (TX) | `U1` Timer1 CTC (`D9`/`D10`) | Bit `'1'`: 180° complementary `40.000 kHz` (5 V); Bit `'0'`: both `0 V` |
| 4 | Power Drive (TX) | `U2` (`TC4427AEPA`) + `R10`/`R11` | `0–5 V` logic → `±V_DRV` (`~17 Vpp` @ 9 V / `~23 Vpp` @ 12 V) differential drive |
| 5 | Acoustic | `XD1` (`TCT40-16T*`) → Air → `XD_R1` (`TCT40-16R`) | Electrical AC → `40 kHz` ultrasonic pressure wave → mV/µV electrical echo (**NO WIRE**) |
| 6 | Analog (RX) | `R_P1`, `D_R1`/`D_R2`, `U_R2` (`MCP6022-I/P`) | Weak echo → clamped, AC-coupled, `+47.6 dB` eff. @ `40 kHz`, `~22–71 kHz` BPF |
| 7 | Analog/Mixed (RX) | `C_R5`, `D_R3`/`D_R4` (`BAT85`), `C_R6`, `R_R8` | `40 kHz` burst → positive baseband envelope (`τ = 470 µs`, `0–2 V`) |
| 8 | Mixed → Digital (RX) | `U_R3A` (`LM393P`) + `R_R12`/`R_R13` | Envelope vs `V_TH` (`0–2.50 V`, `ΔV_H ≈ 103 mV`) → `0–5 V` bitstream on `D2 (INT0)` |
| 9 | Digital (RX) | `U_R1` Decoder + `DS_R1` LCD | Bit sync → `0xD391` → Length (`≤64 B`) → Payload → CRC-16 check → Display (`CRC OK`/`CRC ERR`) |

- **Strictly one-way:** No return arrow or acknowledgement path exists between Stage 9 and Stage 1.
