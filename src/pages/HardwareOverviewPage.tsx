import { ArrowRight, CircuitBoard, FileCode2, Network, SlidersHorizontal, Table2, Waves } from "lucide-react";
import { PageHeader, Surface } from "../components/ui";
import type { ModuleKey } from "../types/navigation";

interface HardwareOverviewPageProps {
  onNavigate: (key: ModuleKey) => void;
}

const SECTION_CARDS: Array<{
  key: ModuleKey;
  title: string;
  rev: string;
  status: string;
  statusTone: "ok" | "err" | "warn";
  desc: string;
  icon: typeof CircuitBoard;
}> = [
  {
    key: "tx-circuit",
    title: "Transmitter Design",
    rev: "REV 1.1 (REV 1.0 preserved)",
    status: "NOT APPROVED FOR POWER-UP",
    statusTone: "err",
    desc: "Arduino UNO R3, 4×4 keypad, 16×2 LCD, TC4427AEPA full-bridge driver, TCT40-16T* transducer, BOM, pin map, review & revision log.",
    icon: CircuitBoard,
  },
  {
    key: "rx-circuit",
    title: "Receiver Design",
    rev: "REV 1.0",
    status: "NOT APPROVED FOR POWER-UP",
    statusTone: "err",
    desc: "TCT40-16R, 1N4148 clamp, 2-stage MCP6022-I/P (+47.6 dB eff.), BAT85 doubler envelope, LM393P Schmitt, UNO R3, LCD & nav buttons.",
    icon: Waves,
  },
  {
    key: "system-circuit",
    title: "Complete System Design",
    rev: "REV 1.0",
    status: "APPROVED FOR SIMULATION",
    statusTone: "ok",
    desc: "Two electrically independent UNO R3 stations across an air-only ultrasonic channel with explicit no-ACK barrier.",
    icon: Network,
  },
  {
    key: "hw-simulation",
    title: "Simulation Lab",
    rev: "5 Modes · Live Math",
    status: "SIMULATED / ANALYTICAL",
    statusTone: "warn",
    desc: "Interactive OOK/ASK/FSK waveforms, BER estimate, RX frequency response, packet framing, CRC-16, thermal & power calculators, locked-param explanations.",
    icon: SlidersHorizontal,
  },
  {
    key: "hw-components",
    title: "Component Reference",
    rev: "13 Key Parts",
    status: "VERIFIED VS UNVERIFIED",
    statusTone: "warn",
    desc: "Searchable datasheet ratings matrix separating verified specs from values requiring physical confirmation.",
    icon: Table2,
  },
  {
    key: "hw-notes",
    title: "Engineering Notes & Docs",
    rev: "22 Live Documents",
    status: "MARKDOWN VIEWER",
    statusTone: "ok",
    desc: "Browse and download every BOM, review, validation report, revision log, and the Master Hardware Design specification.",
    icon: FileCode2,
  },
];

const STATUS_CLS = {
  ok: "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
  warn: "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]",
  err: "bg-[var(--ul-err-bg)] text-[var(--ul-err)]",
};

const CORE_COMPONENTS = [
  ["Controller", "2× Arduino UNO R3 (ATmega328P, 16 MHz, 5 V)", "Independent TX & RX nodes; no PC/web required at runtime", "VERIFIED FROM DATASHEET"],
  ["TX Transducer", "TCT40-16T* (project docs say TCT40-16R!)", "40.0 ± 0.5 kHz, C0 ≈ 2000–2500 pF, isolated mount", "REQUIRES CONFIRMATION"],
  ["TX Driver", "TC4427AEPA (DIP-8, 4.5–18 V, 1.5 A pk)", "Differential full-bridge, 0 V idle DC bias", "VERIFIED FROM DATASHEET"],
  ["RX Transducer", "TCT40-16R (16 mm, 40.0 ± 1.0 kHz)", "Sens. ≥ −65 dB (1 V/Pa), shell grounded to GND_RX", "REQUIRES CONFIRMATION"],
  ["RX Pre-Amp / BPF", "MCP6022-I/P (DIP-8, 10 MHz GBW, RRIO)", "2-stage +47.6 dB eff. @ 40 kHz, ~22–71 kHz BPF", "VERIFIED FROM DATASHEET"],
  ["RX Detector / Comp.", "2× BAT85 + LM393P (DIP-8 open-collector)", "Clamped doubler (τ = 470 µs), V_TH ≤ 2.50 V, ΔVH ≈ 103 mV", "VERIFIED FROM DATASHEET"],
  ["User Interface", "2× 16×2 LCD (HD44780) + 4×4 Keypad + 3× Buttons", "4-bit write-only LCD; T9 multi-tap TX entry; RX msg nav", "REQUIRES CONFIRMATION"],
  ["Protection", "2× MF-R050/RXEF050 + 2× 1N5819 + P6KE15A (opt.)", "500 mA PTC, Schottky rev-polarity, TVS transient clamp", "VERIFIED FROM DATASHEET"],
];

export function HardwareOverviewPage({ onNavigate }: HardwareOverviewPageProps) {
  return (
    <div className="space-y-7 pt-2 sm:pt-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="Hardware Design Centre"
          title="UltraLink Hardware Overview"
          subtitle="Complete one-way ultrasonic digital text communication hardware: schematics, BOMs, reviews, validation plans, and interactive browser-side simulation."
        />
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[var(--ul-ok-bg)] px-3 py-1 text-[10.5px] font-semibold text-[var(--ul-ok)]">
            APPROVED FOR SIMULATION
          </span>
          <span className="rounded-full bg-[var(--ul-err-bg)] px-3 py-1 text-[10.5px] font-semibold text-[var(--ul-err)]">
            NOT APPROVED FOR POWER-UP
          </span>
        </div>
      </div>

      {/* Inline Clean One-Way Architecture Diagram */}
      <Surface className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-medium text-[var(--ul-text-primary)]">
            One-Way Hardware Architecture (TX → Ultrasonic Channel → RX)
          </h2>
          <span className="font-mono text-[10.5px] text-[var(--ul-text-muted)]">
            Zero ACK · Zero Shared Ground · Standalone Operation
          </span>
        </div>
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 920 170"
            className="h-auto w-full min-w-[660px]"
            role="img"
            aria-label="UltraLink one-way TX to Ultrasonic Channel to RX hardware block diagram"
          >
            {/* TX Group */}
            <rect x="10" y="14" width="330" height="142" rx="12" fill="rgb(var(--ul-well))" stroke="rgb(var(--ul-border-strong))" strokeDasharray="5 4" />
            <text x="26" y="34" fontSize="10" fontWeight="600" fill="rgb(var(--ul-accent))">TRANSMITTER STATION (GND_TX · 9 V REG.)</text>
            <rect x="26" y="50" width="90" height="72" rx="8" fill="rgb(var(--ul-card))" stroke="rgb(var(--ul-border-strong))" />
            <text x="71" y="79" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ul-text-primary)">K1 + DS1</text>
            <text x="71" y="96" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">4×4 Keypad</text>
            <text x="71" y="109" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">16×2 LCD</text>
            <line x1="116" y1="86" x2="132" y2="86" stroke="rgb(var(--ul-accent))" strokeWidth="2" />
            <rect x="132" y="50" width="96" height="72" rx="8" fill="rgb(var(--ul-card))" stroke="rgb(var(--ul-border-strong))" />
            <text x="180" y="79" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ul-text-primary)">UNO R3 (U1)</text>
            <text x="180" y="96" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">Frame + CRC</text>
            <text x="180" y="109" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">D9/D10 40 kHz</text>
            <line x1="228" y1="86" x2="244" y2="86" stroke="rgb(var(--ul-accent))" strokeWidth="2" />
            <rect x="244" y="50" width="80" height="72" rx="8" fill="rgb(var(--ul-card))" stroke="rgb(var(--ul-border-strong))" />
            <text x="284" y="79" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ul-text-primary)">TC4427A</text>
            <text x="284" y="96" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">XD1</text>
            <text x="284" y="109" textAnchor="middle" fontSize="9" fill="var(--ul-err)">TCT40-16T*</text>

            {/* Acoustic Air Gap */}
            <rect x="358" y="14" width="174" height="142" rx="12" fill="none" stroke="rgb(var(--ul-accent))" strokeOpacity="0.45" strokeDasharray="4 4" />
            <text x="445" y="34" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--ul-text-secondary)">AIR CHANNEL (NO WIRE)</text>
            <line x1="382" y1="74" x2="500" y2="74" stroke="rgb(var(--ul-accent))" strokeWidth="2.5" />
            <polygon points="500,68 514,74 500,80" fill="rgb(var(--ul-accent))" />
            <text x="445" y="64" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="rgb(var(--ul-accent))">40 kHz OOK Ultrasound</text>
            <rect x="378" y="100" width="134" height="28" rx="6" fill="var(--ul-err-bg)" stroke="var(--ul-err)" strokeOpacity="0.4" />
            <text x="445" y="118" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--ul-err)">✕ NO ACK / NO RETURN</text>

            {/* RX Group */}
            <rect x="550" y="14" width="360" height="142" rx="12" fill="rgb(var(--ul-well))" stroke="rgb(var(--ul-border-strong))" strokeDasharray="5 4" />
            <text x="566" y="34" fontSize="10" fontWeight="600" fill="var(--ul-ok)">RECEIVER STATION (GND_RX · 9 V REG.)</text>
            <rect x="566" y="50" width="84" height="72" rx="8" fill="rgb(var(--ul-card))" stroke="rgb(var(--ul-border-strong))" />
            <text x="608" y="79" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ul-text-primary)">XD_R1</text>
            <text x="608" y="96" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">TCT40-16R</text>
            <text x="608" y="109" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">Clamp</text>
            <line x1="650" y1="86" x2="664" y2="86" stroke="var(--ul-ok)" strokeWidth="2" />
            <rect x="664" y="50" width="110" height="72" rx="8" fill="rgb(var(--ul-card))" stroke="rgb(var(--ul-border-strong))" />
            <text x="719" y="77" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ul-text-primary)">MCP6022 +</text>
            <text x="719" y="92" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--ul-text-primary)">BAT85 + LM393</text>
            <text x="719" y="109" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">+47.6 dB · D2</text>
            <line x1="774" y1="86" x2="788" y2="86" stroke="var(--ul-ok)" strokeWidth="2" />
            <rect x="788" y="50" width="106" height="72" rx="8" fill="rgb(var(--ul-card))" stroke="rgb(var(--ul-border-strong))" />
            <text x="841" y="79" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ul-text-primary)">UNO R3 (U_R1)</text>
            <text x="841" y="96" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">CRC-16 Check</text>
            <text x="841" y="109" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">LCD + SW1–3</text>
            <text x="175" y="146" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">REV 1.1 · TX status: UNKNOWN (no ACK)</text>
            <text x="730" y="146" textAnchor="middle" fontSize="9" fill="var(--ul-text-muted)">REV 1.0 · Independent RX CRC verification</text>
          </svg>
        </div>
      </Surface>

      {/* Navigation Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTION_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onNavigate(card.key)}
              className="ul-surface ul-btn-pill flex flex-col justify-between rounded-2xl p-5 text-left hover:border-ul-accent/60"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-xl bg-ul-pill p-2 text-ul-accent">
                    <Icon className="h-4 w-4" strokeWidth={1.7} />
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${STATUS_CLS[card.statusTone]}`}>
                    {card.status}
                  </span>
                </div>
                <div>
                  <h3 className="text-[15px] font-medium text-[var(--ul-text-primary)]">{card.title}</h3>
                  <div className="font-mono text-[10.5px] text-[var(--ul-text-muted)]">{card.rev}</div>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">{card.desc}</p>
              </div>
              <div className="mt-4 flex items-center gap-1 text-[12px] font-medium text-ul-accent">
                Open section <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Component Overview Table */}
      <Surface className="space-y-3 overflow-x-auto">
        <h2 className="text-[14px] font-medium text-[var(--ul-text-primary)]">Main Hardware Components &amp; Status</h2>
        <table className="w-full min-w-[720px] text-left text-[12px]">
          <thead className="border-b border-ul-border text-[10.5px] uppercase tracking-wider text-[var(--ul-text-muted)]">
            <tr>
              <th className="py-2 pr-3">Subsystem</th>
              <th className="py-2 pr-3">Component</th>
              <th className="py-2 pr-3">Role / Notes</th>
              <th className="py-2">Verification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ul-border/60">
            {CORE_COMPONENTS.map(([sub, part, role, status]) => (
              <tr key={sub}>
                <td className="py-2 pr-3 font-medium text-[var(--ul-text-primary)]">{sub}</td>
                <td className="py-2 pr-3 font-mono text-[11px] text-ul-accent">{part}</td>
                <td className="py-2 pr-3 text-[var(--ul-text-secondary)]">{role}</td>
                <td className="py-2">
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${status.includes("VERIFIED") ? STATUS_CLS.ok : STATUS_CLS.warn}`}>
                    {status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Surface>

      {/* Honest Verification Status Banner */}
      <Surface className="space-y-2 border-[var(--ul-warn)]/40 bg-[var(--ul-warn-bg)]/50 text-[12.5px] text-[var(--ul-text-secondary)]">
        <div className="font-semibold text-[var(--ul-warn)]">Development &amp; Verification Status</div>
        <p>
          All three hardware designs are complete at the schematic, BOM, pin-mapping, and analytical review level (<strong>APPROVED FOR SIMULATION</strong>).{" "}
          <strong>No physical hardware has been assembled, powered up, or marked PHYSICALLY TESTED.</strong>{" "}
          TX remains blocked pending physical <span className="font-mono">TCT40-16T</span> vs <span className="font-mono">TCT40-16R</span> identification, shell isolation verification, and bench bring-up tests <span className="font-mono">T1–T11</span>; RX awaits <span className="font-mono">RX-T1–RX-T8</span>.
        </p>
      </Surface>
    </div>
  );
}
