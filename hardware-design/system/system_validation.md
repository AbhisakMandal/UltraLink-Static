# UltraLink Complete System — Validation & Status

- **Combined System Status:** **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`**
- **TX Station:** `REV 1.1` — `NOT APPROVED FOR POWER-UP` (pending `TCT40-16T/R` ID, shell continuity, vendor PDF).
- **RX Station:** `REV 1.0` — `NOT APPROVED FOR POWER-UP` (pending `TCT40-16R` PDF, noise floor, bench gain sweep).

## Cross-System Verification Checks
| Check | Status | Notes |
| :--- | :---: | :--- |
| TX & RX electrically independent (separate PSUs & GNDs) | **PASS** | `GND_TX ≠ GND_RX`; no copper connection. |
| Acoustic channel clearly separated from electrical wiring | **PASS** | Boundary 2 in `system_circuit.svg` shows air medium only. |
| Zero ACK / return path | **PASS** | RX has no driver or TX transducer. |
| Shared protocol & CRC-16/CCITT-FALSE vector | **PASS** | `PREAMBLE 55×4 \| SYNC D391 \| LEN \| SEQ \| PAYLOAD ≤64B \| CRC-16`; `"123456789" → 0x29B1`. |
| Physical end-to-end tests (`T1`–`T11` + `RX-T1`–`RX-T8`) | **NOT RUN** | Requires physical hardware assembly & oscilloscope. |
