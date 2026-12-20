import { FileText } from "lucide-react";
import { PageHeader, Surface } from "../components/ui";

const DOC_FILES = [
  "hardware-design/ULTRALINK_HARDWARE_DESIGN_MASTER.md",
  "hardware-design/transmitter/transmitter_circuit.svg (REV 1.0 preserved)",
  "hardware-design/transmitter/transmitter_circuit_rev1_1.svg (REV 1.1)",
  "hardware-design/transmitter/transmitter_pin_mapping.md",
  "hardware-design/transmitter/transmitter_bom.md",
  "hardware-design/transmitter/transmitter_design_notes.md",
  "hardware-design/transmitter/transmitter_validation.md",
  "hardware-design/transmitter/transmitter_design_review.md",
  "hardware-design/transmitter/transmitter_revision_log.md",
  "hardware-design/receiver/receiver_circuit.svg (REV 1.0)",
  "hardware-design/receiver/receiver_pin_mapping.md",
  "hardware-design/receiver/receiver_bom.md",
  "hardware-design/receiver/receiver_design_notes.md",
  "hardware-design/receiver/receiver_validation.md",
  "hardware-design/receiver/receiver_design_review.md",
  "hardware-design/receiver/receiver_revision_log.md",
  "hardware-design/system/system_circuit.svg (REV 1.0)",
  "hardware-design/system/system_architecture.md",
  "hardware-design/system/system_signal_flow.md",
  "hardware-design/system/system_bom.md",
  "hardware-design/system/system_validation.md",
  "hardware-design/simulation/simulation_model.md",
  "hardware-design/simulation/simulation_parameters.md",
  "hardware-design/simulation/simulation_limitations.md",
  "hardware-design/simulation/simulation_equations.md",
  "hardware-design/simulation/simulation_validation.md",
  "hardware-design/shared/component_reference.md",
];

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
  return (
    <div className="space-y-6 pt-2 sm:pt-4">
      <PageHeader
        eyebrow="Hardware Design · Notes & Revisions"
        title="Engineering Notes & Pre-Power-Up Checklist"
        subtitle="Key review findings, Timer1 CTC fix, analog design rationale, and complete repository documentation index."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Surface className="space-y-2.5 text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">
          <h3 className="text-[14px] font-medium text-[var(--ul-text-primary)]">
            TX REV 1.1 Fix — Atomic Timer1 Complementary Latch Sequence
          </h3>
          <p>
            Disconnecting <span className="font-mono">COM1x = 00</span> and clearing <span className="font-mono">PORTB</span> does <strong>not</strong> reset ATmega328P internal <span className="font-mono">OC1A</span>/<span className="font-mono">OC1B</span> compare-match flip-flops. Strobing <span className="font-mono">FOC1B</span> alone can leave both outputs HIGH (0 V differential). REV 1.1 forces both latches explicitly inside <span className="font-mono">cli()/sei()</span> and polls <span className="font-mono">OCF1A</span> for 800 half-cycles (400 full cycles = 10.000 ms @ 100 bps).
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

      <Surface className="space-y-3">
        <h3 className="text-[14px] font-medium text-[var(--ul-text-primary)]">
          Hardware Documentation Files in Repository
        </h3>
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {DOC_FILES.map((path) => (
            <div
              key={path}
              className="flex items-center gap-2 rounded-lg bg-ul-well/60 px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--ul-text-secondary)]"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-ul-accent" />
              <span className="truncate">{path}</span>
            </div>
          ))}
        </div>
      </Surface>
    </div>
  );
}
