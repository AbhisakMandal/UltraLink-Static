import { useState } from "react";
import { FileText } from "lucide-react";
import { DocumentViewer } from "../components/DocumentViewer";
import { PageHeader, Surface } from "../components/ui";
import { HARDWARE_DOCS, type HardwareDocEntry } from "../hardware/docRegistry";

const CHECKLIST = [
  "Verify physical TX transducer aluminum can stamp ('T' = TCT40-16T vs 'R' = TCT40-16R) and obtain vendor datasheet PDF.",
  "Measure C0 @ 1 kHz and shell-to-pin continuity on both transducers; mount TX XD1 in a non-conductive bezel.",
  "Verify DS1/DS_R1 LCD Pins 15/16 backlight polarity & onboard resistor; verify K1 keypad pins 1–8 order via DMM.",
  "Confirm exact F1/F_R1 PTC part (Bourns MF-R050 / Littelfuse RXEF050 / RHEF050) and regulated 9 V DC adapters.",
  "Run current-limited logic bring-up (T1–T7, U2 & XD1 unpopulated) and verify multi-burst 180° Timer1 phase lock.",
  "Run RX-T1–RX-T6 analog gain sweep, ambient noise floor measurement, and Schmitt threshold check.",
  "Never clip a grounded oscilloscope probe's GND lead to TX_B (TP4) — use CH1 − CH2 math or a differential probe.",
];

export function EngineeringNotesPage() {
  const [selected, setSelected] = useState<HardwareDocEntry>(HARDWARE_DOCS[0]);

  return (
    <div className="space-y-6 pt-2 sm:pt-4">
      <PageHeader
        eyebrow="Hardware Design · Document Centre"
        title="Engineering Notes & Document Viewer"
        subtitle={`Browse, inspect, and download all ${HARDWARE_DOCS.length} real Markdown documents directly from hardware-design/.`}
      />

      <div className="grid gap-4 lg:grid-cols-[290px_1fr]">
        {/* Document Selector Rail */}
        <Surface className="space-y-2 p-3 lg:max-h-[780px] lg:overflow-y-auto">
          <div className="px-2 pt-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ul-text-muted)]">
            Available Documents ({HARDWARE_DOCS.length})
          </div>
          {HARDWARE_DOCS.map((doc) => {
            const active = selected.id === doc.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelected(doc)}
                className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-[11.5px] transition-colors ${
                  active
                    ? "bg-ul-pill font-medium text-ul-accent"
                    : "text-[var(--ul-text-secondary)] hover:bg-ul-wash"
                }`}
              >
                <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-80" />
                <div className="min-w-0">
                  <div className="truncate">{doc.title}</div>
                  <div className="font-mono text-[9.5px] text-[var(--ul-text-muted)]">
                    {doc.section.toUpperCase()} · {doc.revision}
                  </div>
                </div>
              </button>
            );
          })}
        </Surface>

        {/* Live Rendered Markdown Viewer */}
        <div className="min-w-0">
          <DocumentViewer entry={selected} />
        </div>
      </div>

      {/* Atomic Timer1 Reference + Manual Checklist */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Surface className="space-y-2.5 text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">
          <h3 className="text-[14px] font-medium text-[var(--ul-text-primary)]">
            TX REV 1.1 Fix — Atomic Timer1 Complementary Latch Sequence
          </h3>
          <p>
            Disconnecting <span className="font-mono">COM1x = 00</span> and clearing <span className="font-mono">PORTB</span> does <strong>not</strong> reset ATmega328P internal <span className="font-mono">OC1A</span>/<span className="font-mono">OC1B</span> compare-match flip-flops. REV 1.1 forces both latches explicitly inside <span className="font-mono">cli()/sei()</span> and polls <span className="font-mono">OCF1A</span> for 800 half-cycles (10.000 ms @ 100 bps).
          </p>
          <pre className="overflow-x-auto rounded-xl bg-ul-well p-3 font-mono text-[10.5px] text-[var(--ul-text-primary)]">
{`// Carrier ON (bit '1'): guarantee OC1A=0, OC1B=1
cli(); TCCR1B = 0; TCNT1 = 0; OCR1A = 199; OCR1B = 199;
TCCR1A = (1<<COM1A1)|(1<<COM1B1)|(1<<COM1B0);
TCCR1C = (1<<FOC1A)|(1<<FOC1B);
TCCR1A = (1<<COM1A0)|(1<<COM1B0);
TIFR1  = (1<<OCF1A)|(1<<OCF1B);
TCCR1B = (1<<WGM12)|(1<<CS10); sei();`}
          </pre>
        </Surface>

        <Surface className="space-y-2.5 text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">
          <h3 className="text-[14px] font-medium text-[var(--ul-text-primary)]">
            Mandatory Manual Pre-Power-Up Checklist
          </h3>
          <ul className="space-y-1.5">
            {CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1 inline-block h-3.5 w-3.5 shrink-0 rounded border border-ul-border bg-ul-well" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Surface>
      </div>
    </div>
  );
}
