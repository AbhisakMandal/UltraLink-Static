import { useState } from "react";
import { PageHeader, Surface } from "../components/ui";

const ROWS = [
  ["ATmega328P (UNO R3)", "TX + RX (2×)", "Microchip ATMEGA328P-PU", "DIP-28", "5 V (16 MHz)", "20 mA rec / 40 mA abs; 200 mA VCC/GND; RPU 20–50 kΩ", "DS40002061B", "VERIFIED FROM DATASHEET"],
  ["NCP1117ST50T3G", "TX + RX (UNO)", "onsemi", "SOT-223", "VIN ≤ 20 V", "Vout 5 V; VDO ≤ 1.2 V; RθJA 160°C/W min. pad; TJ ≤ 125°C", "onsemi NCP1117", "VERIFIED FROM DATASHEET"],
  ["TC4427AEPA", "TX (1×)", "Microchip", "DIP-8", "4.5–18 V (22 V abs)", "1.5 A pk; RO 7 Ω typ / 10–12 Ω max; VIH ≥ 2.4 V; θJA 89.3°C/W", "DS20001423", "VERIFIED FROM DATASHEET"],
  ["MCP6022-I/P", "RX (1×)", "Microchip", "DIP-8", "2.5–5.5 V", "GBW 10 MHz; SR 7 V/µs; en 8.7 nV/√Hz; RRIO; Iq 1 mA/ch", "DS20001685", "VERIFIED FROM DATASHEET"],
  ["LM393P", "RX (1×)", "Texas Instruments", "DIP-8", "2–36 V", "Open-collector; VICR 0–3.0 V @ 5 V temp; VIO ±5 mV; trsp 1.3 µs", "SLCS005", "VERIFIED FROM DATASHEET"],
  ["BAT85", "RX (2×)", "Vishay", "DO-35", "30 V VRRM", "200 mA; VF 0.24 V @ 0.1 mA; Cd ≤ 10 pF; trr 4–5 ns", "Vishay BAT85", "VERIFIED FROM DATASHEET"],
  ["1N5819", "TX + RX (2×)", "Vishay", "DO-41", "40 V VRRM", "1 A; VF 0.45–0.50 V typ / 0.60 V max @ 1 A", "Vishay 1N5819", "VERIFIED FROM DATASHEET"],
  ["P6KE15A (opt.)", "TX (1×)", "Vishay", "DO-15", "VWM 12.8 V", "600 W TVS; VBR 14.3–15.8 V; VC 21.2 V @ 28.3 A", "Vishay P6KE15A", "VERIFIED FROM DATASHEET"],
  ["MF-R050 / RXEF050", "TX + RX (2×)", "Bourns / Littelfuse", "Radial", "60 V / 72 V", "Ihold 0.50 A; Itrip 1.00 A; Rmax 0.77 Ω; R1max 1.17 Ω", "Bourns / Littelfuse", "VERIFIED FROM DATASHEET"],
  ["HD44780 16×2 LCD", "TX + RX (2×)", "Hitachi / compat.", "16-pin", "5 V", "IDD 1–2 mA typ; VIH ≥ 2.2 V; confirm BL VF & polarity", "HD44780U", "REQUIRES PHYSICAL CONFIRMATION"],
  ["4×4 Keypad", "TX (1×)", "Generic membrane", "8-pin", "≤ 24 VDC / 30 mA", "Contact < 100 Ω; bounce ≤ 5 ms; verify pins 1–8", "Generic datasheet", "REQUIRES PHYSICAL CONFIRMATION"],
  ["TCT40-16T", "TX (1×)", "Generic 16 mm piezo", "2-pin", "80 Vpp max*", "40.0 ± 0.5 kHz; C0 ~2000–2500 pF; SPL ≥ 117 dB", "SparkFun TCT40", "REQUIRES PHYSICAL CONFIRMATION"],
  ["TCT40-16R", "RX (1×)", "Generic 16 mm piezo", "2-pin", "Receive only", "40.0 ± 1.0 kHz; C0 ~2200–2500 pF; Sens ≥ −65 dB", "SparkFun TCT40", "REQUIRES PHYSICAL CONFIRMATION"],
];

export function ComponentReferencePage() {
  const [query, setQuery] = useState("");
  const filtered = ROWS.filter((r) => r.join(" ").toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-5 pt-2 sm:pt-4">
      <PageHeader
        eyebrow="Hardware Design · Datasheets"
        title="Component Reference & Verification Matrix"
        subtitle="Consolidated datasheet-verified parameters across TX REV 1.1, RX REV 1.0, and shared subsystems."
      />

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter by part number, IC, package, or datasheet..."
        className="w-full max-w-md rounded-xl border border-ul-border bg-ul-card px-3.5 py-2 text-[13px]"
      />

      <Surface className="overflow-x-auto p-0">
        <table className="w-full min-w-[780px] text-left text-[12px]">
          <thead className="border-b border-ul-border text-[10.5px] uppercase tracking-wider text-[var(--ul-text-muted)]">
            <tr>
              <th className="px-4 py-3">Component</th>
              <th className="px-3 py-3">Use</th>
              <th className="px-3 py-3">Mfr / P/N</th>
              <th className="px-3 py-3">Pkg</th>
              <th className="px-3 py-3">Supply</th>
              <th className="px-3 py-3">Key Ratings / Limits</th>
              <th className="px-3 py-3">Source</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ul-border/60">
            {filtered.map((r) => (
              <tr key={r[0]}>
                <td className="px-4 py-2.5 font-mono font-semibold text-ul-accent">{r[0]}</td>
                <td className="px-3 py-2.5 text-[var(--ul-text-secondary)]">{r[1]}</td>
                <td className="px-3 py-2.5">{r[2]}</td>
                <td className="px-3 py-2.5 font-mono text-[11px]">{r[3]}</td>
                <td className="px-3 py-2.5 font-mono text-[11px]">{r[4]}</td>
                <td className="px-3 py-2.5 text-[11px] text-[var(--ul-text-secondary)]">{r[5]}</td>
                <td className="px-3 py-2.5 font-mono text-[10.5px] text-[var(--ul-text-muted)]">{r[6]}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${
                      r[7].includes("VERIFIED")
                        ? "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]"
                        : "bg-[var(--ul-err-bg)] text-[var(--ul-err)]"
                    }`}
                  >
                    {r[7]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Surface>
    </div>
  );
}
