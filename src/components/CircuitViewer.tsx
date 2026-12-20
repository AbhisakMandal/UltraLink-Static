import { useEffect, useRef, useState } from "react";
import { Download, Expand, History, Minimize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import type { CircuitDefinition, ComponentHotspot } from "../hardware/types";

interface CircuitViewerProps {
  circuit: CircuitDefinition;
}

const STATUS_STYLE: Record<string, string> = {
  "VERIFIED FROM DATASHEET": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
  CALCULATED: "bg-ul-pill text-ul-accent",
  PROPOSED: "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]",
  ASSUMED: "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]",
  "REQUIRES PHYSICAL CONFIRMATION": "bg-[var(--ul-err-bg)] text-[var(--ul-err)]",
};

export function CircuitViewer({ circuit }: CircuitViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, px: 0, py: 0 });
  const [fullscreen, setFullscreen] = useState(false);
  const [showLegacy, setShowLegacy] = useState(false);
  const [selected, setSelected] = useState<ComponentHotspot | null>(circuit.components[0] ?? null);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setShowLegacy(false);
    setSelected(circuit.components[0] ?? null);
  }, [circuit.id]);

  const activeSvg = showLegacy && circuit.legacySvgPath ? circuit.legacySvgPath : circuit.svgPath;
  const activePng = showLegacy && circuit.legacyPngPath ? circuit.legacyPngPath : circuit.pngPath;

  const fit = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const clampZoom = (next: number) => Math.max(0.6, Math.min(3.5, Number(next.toFixed(2))));

  return (
    <div className={fullscreen ? "fixed inset-0 z-50 flex flex-col bg-ul-canvas p-4" : "space-y-4"}>
      {/* Toolbar */}
      <div className="ul-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => clampZoom(z - 0.25))}
            aria-label="Zoom out"
            className="ul-btn-pill rounded-full border border-ul-border px-2.5 py-1.5 text-[12px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[48px] text-center font-mono text-[11.5px] tabular-nums text-[var(--ul-text-secondary)]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => clampZoom(z + 0.25))}
            aria-label="Zoom in"
            className="ul-btn-pill rounded-full border border-ul-border px-2.5 py-1.5 text-[12px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={fit}
            className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
          >
            <RotateCcw className="h-3 w-3" /> Fit
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
          >
            {fullscreen ? <Minimize2 className="h-3 w-3" /> : <Expand className="h-3 w-3" />}
            {fullscreen ? "Exit" : "Fullscreen"}
          </button>
          {circuit.legacySvgPath && (
            <button
              type="button"
              onClick={() => setShowLegacy((v) => !v)}
              className={`ul-btn-pill flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11.5px] ${
                showLegacy
                  ? "border-ul-accent bg-ul-pill font-medium text-ul-accent"
                  : "border-ul-border text-[var(--ul-text-secondary)] hover:bg-ul-wash"
              }`}
            >
              <History className="h-3 w-3" />
              {showLegacy ? "Showing REV 1.0 (preserved)" : "Compare REV 1.0"}
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <a
            href={activeSvg}
            download
            className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
          >
            <Download className="h-3 w-3" /> SVG
          </a>
          <a
            href={activePng}
            download
            className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
          >
            <Download className="h-3 w-3" /> PNG
          </a>
        </div>
      </div>

      {/* Viewer + Component Inspector */}
      <div className={`grid gap-4 ${fullscreen ? "min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_320px]" : "grid-cols-1 xl:grid-cols-[1fr_330px]"}`}>
        <div
          className="relative overflow-hidden rounded-2xl border border-ul-border bg-white shadow-sm"
          style={{ aspectRatio: fullscreen ? undefined : circuit.aspectRatio, minHeight: fullscreen ? 0 : 280 }}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey || zoom > 1) {
              e.preventDefault();
              setZoom((z) => clampZoom(z + (e.deltaY < 0 ? 0.15 : -0.15)));
            }
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            setDragging(true);
            dragStart.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            setPan({
              x: dragStart.current.px + (e.clientX - dragStart.current.x),
              y: dragStart.current.py + (e.clientY - dragStart.current.y),
            });
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          <div
            className={`relative h-full w-full origin-center ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          >
            <img
              src={activeSvg}
              alt={`${circuit.title} (${showLegacy ? "REV 1.0" : circuit.revision})`}
              draggable={false}
              className="block h-full w-full select-none object-contain"
            />
            {!showLegacy &&
              circuit.components.map((comp) => {
                const isSel = selected?.refDes === comp.refDes;
                return (
                  <button
                    key={comp.refDes}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(comp);
                    }}
                    title={`Inspect ${comp.refDes}: ${comp.name}`}
                    style={{ left: `${comp.xPct}%`, top: `${comp.yPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-semibold shadow-sm transition-transform hover:scale-110 ${
                      isSel
                        ? "border-white bg-[#6654A2] text-white ring-2 ring-[#6654A2]/40"
                        : "border-[#6654A2]/80 bg-white/95 text-[#503F88]"
                    }`}
                  >
                    {comp.refDes}
                  </button>
                );
              })}
          </div>
          <div className="pointer-events-none absolute bottom-2 left-3 rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] text-white">
            Drag to pan · Click pin badges to inspect · {showLegacy ? "REV 1.0 (preserved)" : circuit.revision}
          </div>
        </div>

        {/* Component Inspector Panel */}
        <aside className="ul-surface flex flex-col gap-3 overflow-y-auto rounded-2xl p-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--ul-text-muted)]">
              Component Inspector
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {circuit.components.map((comp) => (
                <button
                  key={comp.refDes}
                  type="button"
                  onClick={() => setSelected(comp)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                    selected?.refDes === comp.refDes
                      ? "bg-ul-pill font-semibold text-ul-accent"
                      : "bg-ul-well text-[var(--ul-text-secondary)] hover:bg-ul-elevated"
                  }`}
                >
                  {comp.refDes}
                </button>
              ))}
            </div>
          </div>

          {selected ? (
            <div className="space-y-3 border-t border-ul-border pt-3 text-[12px]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-mono text-[13px] font-semibold text-ul-accent">{selected.refDes}</span>
                  <span className="rounded-full bg-[var(--ul-err-bg)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--ul-err)]">
                    {selected.verificationStatus}
                  </span>
                </div>
                <div className="mt-0.5 text-[14px] font-medium text-[var(--ul-text-primary)]">{selected.name}</div>
                <div className="font-mono text-[11px] text-[var(--ul-text-muted)]">{selected.partNumber}</div>
              </div>

              <p className="leading-relaxed text-[var(--ul-text-secondary)]">{selected.functionSummary}</p>

              <div>
                <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ul-text-muted)]">
                  Pinout / Connections
                </div>
                <ul className="space-y-0.5 font-mono text-[10.5px] text-[var(--ul-text-secondary)]">
                  {selected.pinout.map((p) => (
                    <li key={p} className="rounded bg-ul-well/70 px-2 py-0.5">
                      {p}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ul-text-muted)]">
                  Key Specifications
                </div>
                <div className="space-y-1.5">
                  {selected.specs.map((sp) => (
                    <div key={sp.label} className="rounded-lg bg-ul-well/60 px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] text-[var(--ul-text-muted)]">{sp.label}</span>
                        <span className={`rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold ${STATUS_STYLE[sp.status]}`}>
                          {sp.status}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-[var(--ul-text-primary)]">{sp.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1 text-[11px] text-[var(--ul-text-secondary)]">
                <div><strong className="text-[var(--ul-text-primary)]">Datasheet:</strong> {selected.datasheetRef}</div>
                <div><strong className="text-[var(--ul-text-primary)]">Assumptions:</strong> {selected.assumptions}</div>
                <div><strong className="text-[var(--ul-text-primary)]">Notes:</strong> {selected.notes}</div>
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-[var(--ul-text-muted)]">Select a component badge on the schematic.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
