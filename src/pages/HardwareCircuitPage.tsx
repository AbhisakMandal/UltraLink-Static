import { useEffect, useState } from "react";
import { AlertTriangle, FileText, SlidersHorizontal } from "lucide-react";
import { CircuitViewer } from "../components/CircuitViewer";
import { DocumentViewer } from "../components/DocumentViewer";
import { PageHeader, Surface } from "../components/ui";
import { ALL_CIRCUITS } from "../hardware/circuitData";
import { docsBySection } from "../hardware/docRegistry";
import type { EngineeringStatus } from "../hardware/types";
import type { ModuleKey } from "../types/navigation";

interface HardwareCircuitPageProps {
  circuitId: "tx" | "rx" | "system";
  onNavigate: (key: ModuleKey) => void;
}

const BADGE_CLASS: Record<EngineeringStatus, string> = {
  "APPROVED FOR SIMULATION": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)] border-[var(--ul-ok)]/30",
  "APPROVED FOR LOW-VOLTAGE BENCH TEST": "bg-ul-pill text-ul-accent border-ul-accent/30",
  "NOT APPROVED FOR POWER-UP": "bg-[var(--ul-err-bg)] text-[var(--ul-err)] border-[var(--ul-err)]/30",
  "REQUIRES DATASHEET CONFIRMATION": "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)] border-[var(--ul-warn)]/30",
  "REQUIRES PHYSICAL MEASUREMENT": "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)] border-[var(--ul-warn)]/30",
};

export function HardwareCircuitPage({ circuitId, onNavigate }: HardwareCircuitPageProps) {
  const circuit = ALL_CIRCUITS[circuitId];
  const docs = docsBySection(circuitId);
  const [activeTab, setActiveTab] = useState<string>("schematic");

  useEffect(() => {
    setActiveTab("schematic");
  }, [circuitId]);

  const activeDoc = docs.find((d) => d.id === activeTab);

  return (
    <div className="space-y-6 pt-2 sm:pt-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow={`Hardware Design · ${circuit.revision}`}
          title={circuit.title}
          subtitle={circuit.subtitle}
        />
        <button
          type="button"
          onClick={() => onNavigate("hw-simulation")}
          className="ul-btn-pill flex items-center gap-2 rounded-full bg-[rgb(var(--ul-cta-bg))] px-4 py-2 text-[12.5px] font-medium text-[rgb(var(--ul-cta-fg))]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Open Simulation Lab
        </button>
      </div>

      {/* Engineering Status Labels */}
      <div className="flex flex-wrap items-center gap-2">
        {circuit.overallStatuses.map((st) => (
          <span
            key={st}
            className={`rounded-full border px-3 py-1 text-[10.5px] font-semibold tracking-wide ${BADGE_CLASS[st]}`}
          >
            {st}
          </span>
        ))}
      </div>

      {/* Honest safety banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--ul-err)]/30 bg-[var(--ul-err-bg)] px-4 py-3 text-[12.5px] leading-relaxed text-[var(--ul-err)]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <strong>Pre-Bench Design — Not Physically Tested:</strong> {circuit.summary} A passing build or behavioral simulation does{" "}
          <strong>not</strong> approve physical power-up.
        </div>
      </div>

      {/* Interactive Document Tabs (Schematic + every real Markdown doc for this station!) */}
      <div className="flex flex-wrap gap-1.5 border-b border-ul-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("schematic")}
          className={`rounded-full px-3.5 py-1.5 text-[12px] transition-colors ${
            activeTab === "schematic"
              ? "bg-ul-pill font-medium text-ul-accent"
              : "text-[var(--ul-text-secondary)] hover:bg-ul-wash"
          }`}
        >
          Schematic &amp; Inspector
        </button>
        {docs.map((doc) => (
          <button
            key={doc.id}
            type="button"
            onClick={() => setActiveTab(doc.id)}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] transition-colors ${
              activeTab === doc.id
                ? "bg-ul-pill font-medium text-ul-accent"
                : "text-[var(--ul-text-secondary)] hover:bg-ul-wash"
            }`}
          >
            <FileText className="h-3 w-3 opacity-75" />
            {doc.shortLabel}
          </button>
        ))}
      </div>

      {activeTab === "schematic" ? (
        <>
          <CircuitViewer circuit={circuit} />
          <div className="grid gap-4 md:grid-cols-2">
            {circuit.sections.map((sec) => (
              <Surface key={sec.code} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-ul-pill px-2 py-0.5 font-mono text-[10.5px] font-semibold text-ul-accent">
                    {sec.code}
                  </span>
                  <h3 className="text-[14px] font-medium text-[var(--ul-text-primary)]">{sec.heading}</h3>
                </div>
                <ul className="list-disc space-y-1.5 pl-5 text-[12.5px] leading-relaxed text-[var(--ul-text-secondary)]">
                  {sec.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </Surface>
            ))}
          </div>
        </>
      ) : activeDoc ? (
        <DocumentViewer entry={activeDoc} />
      ) : null}
    </div>
  );
}
