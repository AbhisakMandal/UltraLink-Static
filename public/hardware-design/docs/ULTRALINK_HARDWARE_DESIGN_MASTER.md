# UltraLink — Master Hardware Design Document

> **Overall Project Status:** **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`**  
> **Architecture:** Strictly one-way, standalone two-station ultrasonic digital text link (`TX → 40 kHz Ultrasonic Air Channel → RX`). Zero ACK, zero return path, zero runtime PC/browser dependency.  
> **Physical Verification:** **None performed.** All designs are analytical / datasheet-based pre-bench revisions.

## Directory Map
- **`transmitter/`:** Preserved `REV 1.0` (`transmitter_circuit.svg/.png`) + reviewed **`REV 1.1`** (`transmitter_circuit_rev1_1.svg/.png`), `transmitter_pin_mapping.md`, `transmitter_bom.md`, `transmitter_design_notes.md`, `transmitter_validation.md`, `transmitter_design_review.md`, `transmitter_revision_log.md`.
- **`receiver/`:** Complete standalone **`REV 1.0`** RX (`receiver_circuit.svg/.png`), `receiver_pin_mapping.md`, `receiver_bom.md`, `receiver_design_notes.md`, `receiver_validation.md`, `receiver_design_review.md`, `receiver_revision_log.md`.
- **`system/`:** Complete two-station **`REV 1.0`** diagram (`system_circuit.svg/.png`), `system_architecture.md`, `system_signal_flow.md`, `system_bom.md`, `system_validation.md`.
- **`simulation/`:** `simulation_model.md`, `simulation_parameters.md`, `simulation_limitations.md`, `simulation_equations.md`, `simulation_validation.md`.
- **`shared/`:** `component_reference.md`.

## Key Engineering Highlights
1. **TX (`REV 1.1`):** Arduino UNO R3 (`D9`/`D10` Timer1 CTC complementary 40.000 kHz with atomic `FOC1A|FOC1B` latch fix) → `TC4427AEPA` full-bridge → `47 Ω` damping + `100 kΩ` bleed → `TCT40-16T*` (isolated mount; **power-up locked** pending `T` vs `R` housing check!). `K1` 4×4 keypad (T9 multi-tap, `1 kΩ` short-guards) + `DS1` 16×2 LCD (4-bit write-only). Default regulated `9 V DC` supply keeps `NCP1117` `T_J ≤ 82°C` (@ 40°C amb.).
2. **RX (`REV 1.0`):** `TCT40-16R` (shielded shell to `GND_RX`) → `1 kΩ` + antiparallel `1N4148` clamp → 2-stage `MCP6022-I/P` (10 MHz GBW, `+47.6 dB` eff. @ 40 kHz, `~22–71 kHz` BPF on filtered `+5V_ANA`) → `BAT85` clamped voltage-doubler envelope (`τ = 470 µs`) → `LM393P` Schmitt (`V_TH ∈ [0, 2.50 V] < 3.0 V` `V_ICR`, `ΔV_H ≈ 103 mV`, `4.7 kΩ` pull-up) → UNO R3 `D2 (INT0)` → `DS_R1` 16×2 LCD + `SW1–SW3` nav buttons.
3. **Protocol:** `PREAMBLE (4B: 55×4) | SYNC (2B: D3 91) | LENGTH (2B BE) | SEQ (1B) | PAYLOAD (0..64 B) | CRC-16/CCITT-FALSE (2B BE)`. Mandatory vector: `"123456789" → 0x29B1`. Longer text fragments into sequential `≤ 64 B` packets — never truncated.
4. **Interactive Website Integration:** Integrated under the `HARDWARE DESIGN` sidebar group with 6 views (`Transmitter Circuit`, `Receiver Circuit`, `Complete System`, `Interactive Simulation`, `Component Reference`, `Engineering Notes`). All schematic assets served cleanly from `public/hardware-design/` under Vite `base: "/UltraLink-Static/"`.

## Mandatory Pre-Power-Up Checklist
- [ ] Verify physical TX transducer housing stamp (`T` = `TCT40-16T` vs `R` = `TCT40-16R`) and obtain exact vendor datasheet PDF.
- [ ] Measure `C_0` @ 1 kHz and shell-to-pin continuity on both `XD1` (must be **isolated mount**!) and `XD_R1` (shell to `GND_RX`).
- [ ] Confirm `DS1`/`DS_R1` Pins 15–16 polarity/onboard resistor and `K1` Pins 1–8 matrix order with DMM.
- [ ] Procure exact `F1`/`F_R1` PTC part (`MF-R050` / `RXEF050` / `RHEF050`), regulated `9 V DC` adapters (separate for TX & RX), and optional `1/2 W` `47 Ω` resistors (`R10`/`R11`).
- [ ] Perform `T1`–`T7` (`U2`/`XD1` unpopulated) and `RX-T1`–`RX-T6` with current-limited PSU before attaching transducers.
- [ ] Never clip a grounded oscilloscope probe's ground lead to `TP4 (TX_B)`.
