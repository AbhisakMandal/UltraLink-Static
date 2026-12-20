# UltraLink Complete System — Architecture

> **Status:** `REV 1.0` — **`APPROVED FOR SIMULATION` | `NOT APPROVED FOR POWER-UP`**.  
> **Schematic:** [system_circuit.svg](system_circuit.svg) / [system_circuit.png](system_circuit.png).

## Three Strict Boundaries
```text
[BOUNDARY 1: TX STATION]          [BOUNDARY 2: AIR CHANNEL]          [BOUNDARY 3: RX STATION]
  Own PSU (9 V reg.)                NO electrical wire                 Own PSU (9 V reg.)
  GND_TX (isolated)                 40 kHz OOK Ultrasound              GND_RX (isolated)
  U1 UNO R3 + K1 + DS1     ───►     One-way TX → RX ONLY      ───►     XD_R1 + MCP6022 + BAT85
  + U2 TC4427AEPA + XD1             NO ACK / NO return path            + LM393P + U_R1 + DS_R1 + SW1–3
```

1. **Two Independent Standalone Controllers:** Each station uses its own Arduino UNO R3 (`ATmega328P @ 16 MHz`), own regulated `9 V DC` power supply, and own isolated ground (`GND_TX ≠ GND_RX`). **Neither board requires a PC, backend, or browser to transmit or receive.**
2. **Acoustic Medium Only:** No copper wire, shared ground, or reverse ultrasonic link connects TX and RX.
3. **One-Way Integrity Rule:** TX displays **`TRANSMISSION COMPLETE — RECEIVER STATUS UNKNOWN`**. Only RX verifies CRC-16/CCITT-FALSE independently.
4. **Protocol Alignment:** Matches [src/core/packet.ts](../../src/core/packet.ts), [src/core/crc.ts](../../src/core/crc.ts), and [src/services/staticProtocol.ts](../../src/services/staticProtocol.ts) (`PREAMBLE 4B | SYNC 2B | LEN 2B BE | SEQ 1B | PAYLOAD 0..64B | CRC-16 2B BE`, `"123456789" → 0x29B1`).
