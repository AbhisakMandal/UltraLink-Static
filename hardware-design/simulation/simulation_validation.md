# UltraLink Simulation — Validation Criteria

Automated unit tests in `src/test/hardwareSimulation.test.ts` verify:
- Golden CRC-16/CCITT-FALSE vector: `"123456789" → 0x29B1`.
- Empty message (0 B), single character (1 B), exact 64-byte hardware payload (1 packet), and > 64-byte message (multi-packet fragmentation — never silently truncated).
- Invalid CRC detection (`CRC_ERROR` surfaced explicitly).
- Noisy channel, weak received signal, and packet loss behaviors.
- Invalid carrier frequency, out-of-range supply voltage (`< 4.5 V` / `> 18 V`), excessive current, `NCP1117` thermal shutdown, and invalid `LM393` comparator threshold (`> 3.0 V` `V_ICR` violation) all trigger explicit warnings/validation errors instead of silent misleading numbers.
- Preset application, reset-to-defaults, and CSV/JSON export serialization.
