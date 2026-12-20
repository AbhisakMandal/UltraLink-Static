# UltraLink Complete System — Consolidated BOM (No Double-Counting)

> Aggregates TX (`REV 1.1`) and RX (`REV 1.0`) exact quantities for **one complete two-station link**. See [transmitter_bom.md](../transmitter/transmitter_bom.md) and [receiver_bom.md](../receiver/receiver_bom.md) for per-part RefDes & notes.

| Category | Item / Part Number | TX Qty | RX Qty | **Total System Qty** | Status |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Controllers | Arduino UNO R3 (`ATmega328P`, 16 MHz) | 1 | 1 | **2** | Verified (DS) |
| Displays | 16×2 Character LCD (HD44780-compat., 5 V) | 1 | 1 | **2** | Verified / CONFIRM BL |
| Input | 4×4 Membrane Matrix Keypad (8-pin) | 1 | 0 | **1** | Verified / CONFIRM pinout |
| Input | 6×6 mm Tactile Pushbutton (`PREV/NEXT/CLEAR`) | 0 | 3 | **3** | Proposed |
| Transducer (TX) | **`TCT40-16T`** (16 mm, 40 kHz Transmitter) | 1 | 0 | **1** | **BLOCKER — verify can & PDF** |
| Transducer (RX) | **`TCT40-16R`** (16 mm, 40 kHz Receiver) | 0 | 1 | **1** | CONFIRM PDF & shell |
| TX Driver | **`TC4427AEPA`** (Microchip, DIP-8) | 1 | 0 | **1** | Verified (DS20001423) |
| RX Op-Amp | **`MCP6022-I/P`** (Microchip, DIP-8) | 0 | 1 | **1** | Verified (DS20001685) |
| RX Comparator | **`LM393P`** (TI, DIP-8) | 0 | 1 | **1** | Verified (SLCS005) |
| Protection | `MF-R050` / `RXEF050` / `RHEF050` (500 mA PTC) | 1 | 1 | **2** | Verified (DS) |
| Protection | `1N5819` Schottky (reverse-polarity) | 1 | 1 | **2** | Verified (DS) |
| Protection | `P6KE15A` TVS (optional TX surge) | 1 | 0 | **1** | Verified (note 21.2 V vs 20 V) |
| Signal Diodes | `1N4148` (RX input clamp) | 0 | 2 | **2** | Proposed |
| Detector Diodes | `BAT85` Schottky (RX envelope doubler) | 0 | 2 | **2** | Verified (DS) |
| Trimmers | `10 kΩ` Linear Trim Pot (`RV1`, `RV_R1`, `RV_R2`) | 1 | 2 | **3** | Proposed / Calculated |
| Resistors (1/4 W) | `10 Ω` (1), `47 Ω` (2, opt 1/2 W), `220 Ω` (2), `1 kΩ` (8), `2.2 kΩ` (1), `4.7 kΩ` (1), `10 kΩ` (6), `20 kΩ` (1), `33 kΩ` (1), `47 kΩ` (1), `100 kΩ` (3), `470 kΩ` (1) | 12 | 16 | **28** | Mixed (see TX/RX BOMs) |
| Capacitors | `68 pF` (1), `3.3 nF` (1), `10 nF` (2), `100 nF` (6), `1 µF` (1), `10 µF` (3), `100 µF / 25 V` (2) | 5 | 11 | **16** | Mixed (see TX/RX BOMs) |
| Connectors & Power | 2.1×5.5 mm DC jack + regulated `9 V DC ≥ 1 A` adapter | 1 set | 1 set | **2 sets** | Proposed (separate supplies!) |
| Test Points | Single 2.54 mm header pins (`TP1–4`, `TP_R1–4`) | 4 | 4 | **8** | Proposed |
| Mechanical | Non-conductive 16 mm TX bezel, RX mount, 3× DIP-8 sockets, USB cable | — | — | **1 kit** | Mandatory isolation on TX! |
