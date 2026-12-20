import { useState } from "react";
import { FileText } from "lucide-react";
import { PageHeader, Surface } from "../components/ui";

type DocTab = "overview" | "protocol" | "hardware" | "software" | "testing";

const TABS: Array<{ id: DocTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "protocol", label: "Protocol" },
  { id: "hardware", label: "Hardware" },
  { id: "software", label: "Software" },
  { id: "testing", label: "Testing" },
];

const REPO_DOCS = [
  "docs/PROJECT_OVERVIEW.md",
  "docs/SYSTEM_ARCHITECTURE.md",
  "docs/COMMUNICATION_PROTOCOL.md",
  "docs/PHYSICAL_HARDWARE_DESIGN.md",
  "docs/TRANSMITTER_CIRCUIT.md",
  "docs/RECEIVER_CIRCUIT.md",
  "docs/ARDUINO_FIRMWARE_TESTING.md",
  "docs/HARDWARE_CALIBRATION.md",
  "docs/PHYSICAL_TEST_RESULTS.md",
  "docs/API_REFERENCE.md",
  "docs/DATABASE_ARCHITECTURE.md",
  "docs/TESTING_GUIDE.md",
];

export function DocumentationPage() {
  const [tab, setTab] = useState<DocTab>("overview");

  return (
    <div className="mx-auto max-w-[820px] space-y-8 pt-4 sm:pt-7">
      <PageHeader
        eyebrow="Reference"
        title="Documentation"
        subtitle="Protocol specification, hardware constraints, architecture, and verification status."
      />

      <div className="flex flex-wrap gap-1.5 border-b border-ul-border pb-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${
              tab === t.id
                ? "bg-ul-pill font-medium text-[var(--ul-text-primary)]"
                : "text-[var(--ul-text-secondary)] hover:bg-ul-wash"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <article className="space-y-4 text-[15px] font-light leading-[1.7] text-[var(--ul-text-secondary)]">
        {tab === "overview" && (
          <>
            <h2 className="text-[20px] font-normal tracking-[-0.02em] text-[var(--ul-text-primary)]">
              Standalone Ultrasonic Wireless Text Communication System
            </h2>
            <p>
              UltraLink models and controls a strictly one-way acoustic text link (Transmitter →
              Ultrasonic Channel → Receiver) using On-Off Keying around a nominal 40 kHz carrier.
              Physical hardware is constrained to one Arduino UNO R3, a TCT40-16R transducer pair,
              and an LM393 comparator front-end.
            </p>
            <p>
              Every record carries an explicit origin label — simulated, mock, or hardware — and
              one-way transmission completion is never equated to confirmed delivery.
            </p>
          </>
        )}

        {tab === "protocol" && (
          <>
            <h2 className="text-[20px] font-normal tracking-[-0.02em] text-[var(--ul-text-primary)]">
              Binary Packet Format
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-ul-border bg-ul-surface p-4 font-mono text-[12.5px] text-ul-accent">
              PREAMBLE (4B: 55 55 55 55) | SYNC (2B: D3 91) | LENGTH (2B BE) | SEQ (1B) | PAYLOAD | CRC-16 (2B BE)
            </div>
            <ul className="list-disc space-y-2 pl-5 text-[14px]">
              <li>Overhead is 11 bytes (88 bits). Max payload is 1024 B (sim) or 64 B (UNO R3).</li>
              <li>CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF, no reflection, xorout 0x0000).</li>
              <li>Mandatory golden vector: ASCII &quot;123456789&quot; → 0x29B1.</li>
              <li>Layer 1 USB serial protocol (@CMD/@RSP*CRC) is separate from wireless packets.</li>
            </ul>
          </>
        )}

        {tab === "hardware" && (
          <>
            <h2 className="text-[20px] font-normal tracking-[-0.02em] text-[var(--ul-text-primary)]">
              Arduino UNO R3 & Analog Constraints
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-[14px]">
              <li>Optimized AVR build: 7,568 B Flash (23%), 596 B global SRAM (29%), 1,452 B free.</li>
              <li>Timer1 CTC carrier generation: OCR1A = 199 yields exact 40.000 kHz on provisional D9.</li>
              <li>Provisional pins remain gated (ULTRALINK_ENABLE_LIVE_DRIVE = 0) until bench verification.</li>
              <li>LM393 requires amplification, 40 kHz band-pass filtering, envelope detection, hysteresis, and an external pull-up resistor.</li>
            </ul>
          </>
        )}

        {tab === "software" && (
          <>
            <h2 className="text-[20px] font-normal tracking-[-0.02em] text-[var(--ul-text-primary)]">
              Browser-Only Static Showcase Architecture
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-[14px]">
              <li>15 pure TypeScript core modules run encoding, CRC-16, fragmentation, OOK/ASK/FSK modulation, FFT, SNR, and BER experiments entirely in the browser.</li>
              <li>Demo and user records persist locally via <span className="font-mono">localStorage</span> with client-side CSV/JSON Blob exports.</li>
              <li>The full engineering edition separately adds FastAPI, SQLite v2, PySerial, AVR firmware, and native PySide6 desktop support.</li>
            </ul>
          </>
        )}

        {tab === "testing" && (
          <>
            <h2 className="text-[20px] font-normal tracking-[-0.02em] text-[var(--ul-text-primary)]">
              Verification Status
            </h2>
            <p className="text-[14px]">
              Automated software checks (pytest, Vitest, TypeScript build, offscreen PySide6 smoke,
              and AVR compilation) pass. Physical ultrasonic bench Tests A–H have not been performed
              yet because no Arduino UNO R3 hardware is connected.
            </p>
          </>
        )}
      </article>

      <Surface>
        <h3 className="mb-3 text-[13px] font-medium text-[var(--ul-text-primary)]">
          Repository Markdown Files
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {REPO_DOCS.map((path) => (
            <div
              key={path}
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 font-mono text-[11.5px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-ul-accent" strokeWidth={1.6} />
              <span className="truncate">{path}</span>
            </div>
          ))}
        </div>
      </Surface>
    </div>
  );
}
