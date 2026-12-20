import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  Info,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  Square,
  Trash2,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader, Surface } from "../components/ui";
import { DEFAULT_SIM_PARAMS, PARAMETER_CATALOG, SIMULATION_PRESETS } from "../hardware/parameterCatalog";
import { runHardwareSimulation } from "../hardware/simulationEngine";
import type {
  FeasibilityStatus,
  ParameterBasisTag,
  ParameterCategory,
  ParameterMeta,
  ProvenanceTag,
  SimParameters,
  SimulationMode,
} from "../hardware/types";

const PROFILE_STORAGE_KEY = "ultralink.hw.sim.profiles.v1";

const CATEGORIES: Array<{ id: ParameterCategory; label: string }> = [
  { id: "communication", label: "Communication" },
  { id: "tx-electrical", label: "TX Electrical" },
  { id: "rx-electrical", label: "RX Electrical" },
  { id: "acoustic", label: "Acoustic Channel" },
  { id: "power-thermal", label: "Power & Thermal" },
];

const MODES: Array<{ id: SimulationMode; label: string }> = [
  { id: "digital", label: "Digital" },
  { id: "tx-signal", label: "TX Signal" },
  { id: "rx-detection", label: "RX Detection" },
  { id: "full-link", label: "Full TX→RX" },
  { id: "power-thermal", label: "Power & Thermal" },
];

const FEASIBILITY_STYLE: Record<FeasibilityStatus, string> = {
  "FULLY ADJUSTABLE": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
  "ADJUSTABLE WITH LIMITATIONS": "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]",
  "FIXED BY HARDWARE": "bg-ul-well text-[var(--ul-text-muted)]",
  "NOT SIMULATABLE IN THIS ENVIRONMENT": "bg-[var(--ul-err-bg)] text-[var(--ul-err)]",
  "REQUIRES PHYSICAL MEASUREMENT": "bg-[var(--ul-err-bg)] text-[var(--ul-err)]",
};

const BASIS_STYLE: Record<ParameterBasisTag, string> = {
  "DATASHEET-BASED": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
  CALCULATED: "bg-ul-pill text-ul-accent",
  ASSUMED: "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]",
  "USER-DEFINED": "bg-ul-well text-[var(--ul-text-secondary)]",
  "FIXED BY HARDWARE": "bg-ul-well text-[var(--ul-text-muted)]",
};

const PROV_STYLE: Record<ProvenanceTag, string> = {
  SIMULATED: "bg-ul-pill text-ul-accent",
  "ANALYTICAL ESTIMATE": "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]",
  "DATASHEET-BASED": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
  "USER-DEFINED": "bg-ul-well text-[var(--ul-text-secondary)]",
  "HARDWARE-MEASURED": "bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]",
  "NOT AVAILABLE": "bg-[var(--ul-err-bg)] text-[var(--ul-err)]",
};

interface SavedProfile {
  name: string;
  savedAt: string;
  params: SimParameters;
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function HardwareSimulationPage() {
  const [params, setParams] = useState<SimParameters>({ ...DEFAULT_SIM_PARAMS });
  const [category, setCategory] = useState<ParameterCategory>("communication");
  const [mode, setMode] = useState<SimulationMode>("full-link");
  const [infoParam, setInfoParam] = useState<ParameterMeta | null>(null);
  const [profileName, setProfileName] = useState("");
  const [profiles, setProfiles] = useState<SavedProfile[]>(() => {
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedProfile[]) : [];
    } catch {
      return [];
    }
  });

  // Playback state (cycles visibly through 10 simulation stages or bit progress)
  const [playState, setPlayState] = useState<"idle" | "running" | "paused" | "done">("idle");
  const [stepIdx, setStepIdx] = useState(0); // 0..9
  const timerRef = useRef<number | null>(null);

  const result = useMemo(() => runHardwareSimulation(params), [params]);

  const FULL_STAGES = [
    "1. Text input",
    "2. Packet frame",
    "3. CRC-16",
    "4. Timer1 OOK",
    "5. TC4427A bridge",
    "6. Air channel",
    "7. MCP6022 amp",
    "8. BAT85 envelope",
    "9. LM393P Schmitt",
    "10. RX decode / CRC",
  ];

  useEffect(() => {
    if (playState === "running") {
      timerRef.current = window.setInterval(() => {
        setStepIdx((prev) => {
          if (prev >= FULL_STAGES.length - 1) {
            setPlayState("done");
            return prev;
          }
          return prev + 1;
        });
      }, 480);
    }
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [playState]);

  const updateParam = <K extends keyof SimParameters>(key: K, value: SimParameters[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (id: string) => {
    const preset = SIMULATION_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setParams({ ...DEFAULT_SIM_PARAMS, ...preset.overrides });
    setStepIdx(0);
    setPlayState("idle");
  };

  const saveProfile = () => {
    const nm = profileName.trim() || `Profile ${profiles.length + 1}`;
    const next = [{ name: nm, savedAt: new Date().toISOString(), params: { ...params } }, ...profiles].slice(0, 12);
    setProfiles(next);
    setProfileName("");
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
  };

  const deleteProfile = (idx: number) => {
    const next = profiles.filter((_, i) => i !== idx);
    setProfiles(next);
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const exportJson = () => {
    downloadBlob(
      JSON.stringify({ exportedAt: new Date().toISOString(), params, result: { ...result, waveforms: result.waveforms.slice(0, 96) } }, null, 2),
      "ultralink-hw-simulation.json",
      "application/json"
    );
  };

  const exportCsv = () => {
    const rows = [
      "t_ms,bit_idx,bit,tx_a_v,tx_b_v,tx_diff_v,rx_raw_mv,rx_amp_v,rx_env_v,rx_thresh_v,rx_dig",
      ...result.waveforms.map(
        (w) =>
          `${w.tMs},${w.bitIdx},${w.bit},${w.txA},${w.txB},${w.txDiff},${w.rxRawMv},${w.rxAmpV},${w.rxEnvV},${w.rxThresholdV},${w.rxDig}`
      ),
    ];
    downloadBlob(rows.join("\n"), "ultralink-hw-waveforms.csv", "text/csv;charset=utf-8");
  };

  const visibleParams = PARAMETER_CATALOG.filter((p) => p.category === category);
  const errorCount = result.errors.length + result.warnings.filter((w) => w.severity === "error").length;

  return (
    <div className="space-y-5 pt-2 sm:pt-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          eyebrow="Interactive Workbench"
          title="Hardware Simulation & Parameter Studio"
          subtitle="Live behavioral & analytical calculations tied directly to UltraLink TX REV 1.1 and RX REV 1.0."
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--ul-ok-bg)] px-3 py-1 text-[10.5px] font-semibold text-[var(--ul-ok)]">
            APPROVED FOR SIMULATION
          </span>
          <span className="rounded-full bg-[var(--ul-err-bg)] px-3 py-1 text-[10.5px] font-semibold text-[var(--ul-err)]">
            NOT PHYSICAL HARDWARE PROOF
          </span>
        </div>
      </div>

      {/* Mode Tabs + Playback + Presets */}
      <Surface className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-full px-3.5 py-1.5 text-[12px] transition-colors ${
                  mode === m.id
                    ? "bg-ul-pill font-medium text-ul-accent"
                    : "text-[var(--ul-text-secondary)] hover:bg-ul-wash"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Playback Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {playState === "running" ? (
              <button
                type="button"
                onClick={() => setPlayState("paused")}
                className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] hover:bg-ul-wash"
              >
                <Pause className="h-3.5 w-3.5" /> Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (playState === "done" || playState === "idle") setStepIdx(0);
                  setPlayState("running");
                }}
                className="ul-btn-pill flex items-center gap-1 rounded-full bg-[rgb(var(--ul-cta-bg))] px-3.5 py-1.5 text-[11.5px] font-medium text-[rgb(var(--ul-cta-fg))]"
              >
                <Play className="h-3.5 w-3.5" /> {playState === "paused" ? "Resume" : "Start"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setPlayState("paused");
                setStepIdx((s) => Math.min(FULL_STAGES.length - 1, s + 1));
              }}
              className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] hover:bg-ul-wash"
            >
              <SkipForward className="h-3.5 w-3.5" /> Step
            </button>
            <button
              type="button"
              onClick={() => {
                setPlayState("idle");
                setStepIdx(0);
              }}
              className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] hover:bg-ul-wash"
            >
              <Square className="h-3 w-3" /> Stop
            </button>
            <button
              type="button"
              onClick={() => {
                setParams({ ...DEFAULT_SIM_PARAMS });
                setStepIdx(0);
                setPlayState("idle");
              }}
              className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-3 py-1.5 text-[11.5px] hover:bg-ul-wash"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Presets & Profiles */}
        <div className="flex flex-wrap items-center gap-2 border-t border-ul-border pt-2.5 text-[11.5px]">
          <span className="font-medium text-[var(--ul-text-muted)]">Presets:</span>
          <select
            aria-label="Simulation preset"
            defaultValue="default"
            onChange={(e) => applyPreset(e.target.value)}
            className="rounded-lg border border-ul-border bg-ul-well px-2.5 py-1 text-[11.5px] text-[var(--ul-text-primary)]"
          >
            {SIMULATION_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            placeholder="Save custom profile..."
            className="w-40 rounded-lg border border-ul-border bg-ul-well px-2.5 py-1 text-[11.5px]"
          />
          <button
            type="button"
            onClick={saveProfile}
            className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-2.5 py-1 text-[11px] hover:bg-ul-wash"
          >
            <Save className="h-3 w-3" /> Save
          </button>
          {profiles.map((pf, idx) => (
            <span key={pf.savedAt} className="flex items-center gap-1 rounded-full bg-ul-well px-2 py-0.5 text-[10.5px]">
              <button type="button" onClick={() => setParams(pf.params)} className="hover:text-ul-accent">
                {pf.name}
              </button>
              <button type="button" aria-label={`Delete ${pf.name}`} onClick={() => deleteProfile(idx)}>
                <Trash2 className="h-2.5 w-2.5 text-[var(--ul-text-muted)] hover:text-[var(--ul-err)]" />
              </button>
            </span>
          ))}
        </div>
      </Surface>

      {/* 3-Column Workbench: LEFT (Params) | CENTRE (Visuals/Waveforms) | RIGHT (Results/Warnings) */}
      <div className="grid gap-4 xl:grid-cols-[310px_1fr_320px]">
        {/* LEFT PANEL */}
        <Surface className="space-y-3 overflow-y-auto xl:max-h-[820px]">
          <div className="flex flex-wrap gap-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`rounded-full px-2.5 py-1 text-[10.5px] transition-colors ${
                  category === c.id
                    ? "bg-ul-pill font-semibold text-ul-accent"
                    : "bg-ul-well text-[var(--ul-text-secondary)] hover:bg-ul-elevated"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="space-y-3 border-t border-ul-border pt-3">
            {visibleParams.map((meta) => {
              const val = params[meta.key];
              const locked = meta.feasibility === "FIXED BY HARDWARE";
              return (
                <div key={meta.key} className="space-y-1 rounded-xl bg-ul-well/55 p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <label htmlFor={`sim-${meta.key}`} className="text-[11.5px] font-medium text-[var(--ul-text-primary)]">
                      {meta.label} {meta.unit !== "bool" && meta.unit !== "text" && meta.unit !== "hex" && (
                        <span className="font-mono text-[10px] text-[var(--ul-text-muted)]">({meta.unit})</span>
                      )}
                    </label>
                    <button
                      type="button"
                      onClick={() => setInfoParam(meta)}
                      aria-label={`Explain ${meta.label}`}
                      className="rounded-full p-0.5 text-[var(--ul-text-muted)] hover:bg-ul-elevated hover:text-ul-accent"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    <span className={`rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold ${FEASIBILITY_STYLE[meta.feasibility]}`}>
                      {meta.feasibility}
                    </span>
                    <span className={`rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold ${BASIS_STYLE[meta.basis]}`}>
                      {meta.basis}
                    </span>
                  </div>

                  {meta.type === "select" ? (
                    <select
                      id={`sim-${meta.key}`}
                      disabled={locked}
                      value={String(val)}
                      onChange={(e) => updateParam(meta.key, e.target.value as SimParameters[typeof meta.key])}
                      className="w-full rounded-lg border border-ul-border bg-ul-card px-2 py-1 font-mono text-[11.5px] disabled:opacity-60"
                    >
                      {(meta.options ?? []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : meta.type === "text" ? (
                    <input
                      id={`sim-${meta.key}`}
                      type="text"
                      disabled={locked}
                      value={String(val)}
                      onChange={(e) => updateParam(meta.key, e.target.value as SimParameters[typeof meta.key])}
                      className="w-full rounded-lg border border-ul-border bg-ul-card px-2 py-1 font-mono text-[11.5px] disabled:opacity-60"
                    />
                  ) : meta.type === "boolean" ? (
                    <label className="flex items-center gap-2 pt-0.5 text-[11.5px] text-[var(--ul-text-secondary)]">
                      <input
                        id={`sim-${meta.key}`}
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) => updateParam(meta.key, e.target.checked as SimParameters[typeof meta.key])}
                        className="accent-[#6654A2]"
                      />
                      {val ? "Enabled" : "Disabled"}
                    </label>
                  ) : meta.type === "slider" ? (
                    <div className="flex items-center gap-2">
                      <input
                        id={`sim-${meta.key}`}
                        type="range"
                        disabled={locked}
                        min={meta.min}
                        max={meta.max}
                        step={meta.step}
                        value={Number(val)}
                        onChange={(e) => updateParam(meta.key, Number(e.target.value) as SimParameters[typeof meta.key])}
                        className="flex-1 accent-[#6654A2]"
                      />
                      <input
                        type="number"
                        aria-label={`${meta.label} value`}
                        disabled={locked}
                        min={meta.min}
                        max={meta.max}
                        step={meta.step}
                        value={Number(val)}
                        onChange={(e) => updateParam(meta.key, Number(e.target.value) as SimParameters[typeof meta.key])}
                        className="w-20 rounded-lg border border-ul-border bg-ul-card px-1.5 py-0.5 font-mono text-[11px] tabular-nums"
                      />
                    </div>
                  ) : (
                    <input
                      id={`sim-${meta.key}`}
                      type="number"
                      disabled={locked}
                      step={meta.step}
                      value={Number(val)}
                      onChange={(e) => updateParam(meta.key, Number(e.target.value) as SimParameters[typeof meta.key])}
                      className="w-full rounded-lg border border-ul-border bg-ul-card px-2 py-1 font-mono text-[11.5px] tabular-nums disabled:opacity-60"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Surface>

        {/* CENTRE PANEL */}
        <div className="space-y-4 min-w-0">
          {/* Live Stage Pipeline */}
          <Surface className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="font-medium text-[var(--ul-text-primary)]">
                One-Way Signal Flow — <span className="font-mono text-ul-accent">{MODES.find((m) => m.id === mode)?.label}</span>
              </span>
              <span className="rounded-full bg-ul-well px-2.5 py-0.5 font-mono text-[10px] text-[var(--ul-text-secondary)]">
                CRC Golden: &quot;{result.goldenVectorCheck.input}&quot; → {result.goldenVectorCheck.actual}{" "}
                {result.goldenVectorCheck.pass ? "✓" : "✕"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {FULL_STAGES.map((st, idx) => {
                const active = playState !== "idle" && idx === stepIdx;
                const done = playState !== "idle" && idx < stepIdx;
                return (
                  <div
                    key={st}
                    className={`rounded-xl border px-2 py-1.5 text-[10px] transition-colors ${
                      active
                        ? "border-ul-accent bg-ul-pill font-semibold text-ul-accent"
                        : done
                          ? "border-[var(--ul-ok)]/40 bg-[var(--ul-ok-bg)] text-[var(--ul-ok)]"
                          : "border-ul-border bg-ul-well/50 text-[var(--ul-text-muted)]"
                    }`}
                  >
                    {st}
                  </div>
                );
              })}
            </div>

            <div className="grid gap-2 sm:grid-cols-2 text-[11.5px]">
              <div className="rounded-xl border border-ul-border bg-ul-well/55 p-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ul-text-muted)]">
                  TX Station Status (No ACK!)
                </div>
                <div className="mt-0.5 font-mono text-[11px] font-semibold text-[var(--ul-warn)]">
                  {result.txStatusText}
                </div>
              </div>
              <div className="rounded-xl border border-ul-border bg-ul-well/55 p-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ul-text-muted)]">
                  RX Independent Decode (Simulated)
                </div>
                <div
                  className={`mt-0.5 font-mono text-[11px] font-semibold ${
                    result.rxDecodeStatus === "CRC_VALID" ? "text-[var(--ul-ok)]" : "text-[var(--ul-err)]"
                  }`}
                >
                  {result.rxDecodeStatus} · &quot;{result.rxDecodedText.slice(0, 28)}&quot;
                </div>
              </div>
            </div>
          </Surface>

          {/* Waveform Charts based on Mode */}
          {(mode === "tx-signal" || mode === "full-link" || mode === "digital") && (
            <Surface className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-medium text-[var(--ul-text-primary)]">
                  TX Differential Bridge Waveforms (D9 / D10 / V_XD1)
                </h3>
                <span className="rounded-full bg-ul-pill px-2 py-0.5 text-[9.5px] font-semibold text-ul-accent">
                  SIMULATED
                </span>
              </div>
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={result.waveforms}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="tMs" tick={{ fontSize: 10 }} unit=" ms" />
                    <YAxis tick={{ fontSize: 10 }} unit=" V" />
                    <Tooltip />
                    <Line type="stepAfter" dataKey="txDiff" name="V_XD1 (TX_A−TX_B)" stroke="#B91C1C" dot={false} strokeWidth={1.8} />
                    <Line type="stepAfter" dataKey="txA" name="TX_A" stroke="#1D4ED8" dot={false} strokeWidth={1.2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Surface>
          )}

          {(mode === "rx-detection" || mode === "full-link") && (
            <Surface className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-medium text-[var(--ul-text-primary)]">
                  RX Behavioral Envelope, Threshold &amp; Recovered Digital Output (D2)
                </h3>
                <span className="rounded-full bg-[var(--ul-warn-bg)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--ul-warn)]">
                  BEHAVIORAL APPROX. (NOT SPICE)
                </span>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={result.waveforms}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="tMs" tick={{ fontSize: 10 }} unit=" ms" />
                    <YAxis tick={{ fontSize: 10 }} unit=" V" />
                    <Tooltip />
                    <ReferenceLine y={params.rxCompThresholdV} stroke="#9E4040" strokeDasharray="5 4" label={{ value: "V_TH", fontSize: 10, fill: "#9E4040" }} />
                    <Line type="monotone" dataKey="rxEnvV" name="Envelope (V)" stroke="#0E7490" dot={false} strokeWidth={1.8} />
                    <Line type="stepAfter" dataKey="rxDig" name="RX_DIG (0/1)" stroke="#15803D" dot={false} strokeWidth={1.6} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Surface>
          )}

          {(mode === "power-thermal" || mode === "full-link") && (
            <Surface className="space-y-2 text-[12px]">
              <h3 className="text-[13px] font-medium text-[var(--ul-text-primary)]">
                Power &amp; Thermal Summary (Analytical Estimate)
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono text-[11px]">
                <div className="rounded-xl bg-ul-well/65 p-2.5">
                  <div className="text-[9.5px] text-[var(--ul-text-muted)]">+V_DRV (fused)</div>
                  <div className="font-semibold">{result.powerThermal.vDrvV.toFixed(2)} V</div>
                </div>
                <div className="rounded-xl bg-ul-well/65 p-2.5">
                  <div className="text-[9.5px] text-[var(--ul-text-muted)]">NCP1117 PD / TJ</div>
                  <div className={`font-semibold ${result.powerThermal.ldoTjC > 125 ? "text-[var(--ul-err)]" : ""}`}>
                    {result.powerThermal.ldoPdW.toFixed(3)} W / {result.powerThermal.ldoTjC.toFixed(1)}°C
                  </div>
                </div>
                <div className="rounded-xl bg-ul-well/65 p-2.5">
                  <div className="text-[9.5px] text-[var(--ul-text-muted)]">TC4427A PD / TJ</div>
                  <div className="font-semibold">
                    {result.powerThermal.driverPdMw.toFixed(1)} mW / {result.powerThermal.driverTjC.toFixed(1)}°C
                  </div>
                </div>
                <div className="rounded-xl bg-ul-well/65 p-2.5">
                  <div className="text-[9.5px] text-[var(--ul-text-muted)]">R10/11 Short Diss.</div>
                  <div className={`font-semibold ${result.powerThermal.txShortResPowerW > params.dampingResRatingW ? "text-[var(--ul-warn)]" : ""}`}>
                    {result.powerThermal.txShortResPowerW.toFixed(2)} W/res
                  </div>
                </div>
              </div>
            </Surface>
          )}

          {(mode === "rx-detection" || mode === "full-link") && (
            <Surface className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-medium text-[var(--ul-text-primary)]">
                  RX Front-End Frequency Response (Analytical 1st-Order RC BPF Model)
                </h3>
                <span className="rounded-full bg-[var(--ul-warn-bg)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--ul-warn)]">
                  ANALYTICAL ESTIMATE
                </span>
              </div>
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={result.freqResponse}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="freqKhz" tick={{ fontSize: 10 }} unit=" kHz" />
                    <YAxis tick={{ fontSize: 10 }} unit=" dB" />
                    <Tooltip />
                    <ReferenceLine x={40} stroke="#6654A2" strokeDasharray="4 4" label={{ value: "40 kHz", fontSize: 10, fill: "#6654A2" }} />
                    <Line type="monotone" dataKey="gainDb" name="Total Gain (dB)" stroke="#0F766E" dot={false} strokeWidth={2.0} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Surface>
          )}

          {/* Explicit "Why can't this parameter be changed?" Panel */}
          <Surface className="space-y-2.5 text-[11.5px]">
            <h3 className="text-[13px] font-medium text-[var(--ul-text-primary)]">
              Why can&apos;t this parameter be changed?
            </h3>
            <p className="text-[var(--ul-text-muted)]">
              Hardware-fixed, datasheet-blocked, and non-simulatable parameters are intentionally locked rather than presented as adjustable controls.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ["D9 / D10 / D2 Pin Assignment", "FIXED BY HARDWARE", "Changing pins breaks the schematic, Timer1 OC1A/OC1B routing, and AVR firmware."],
                ["TCT40-16T Max Drive Voltage", "REQUIRES PHYSICAL MEASUREMENT", "Must verify exact vendor datasheet PDF for the purchased transducer before adjusting safe limits."],
                ["C0 Manufacturing Tolerance (±30%)", "REQUIRES PHYSICAL MEASUREMENT", "Physical batch property — measure individual part at 1 kHz on an LCR meter."],
                ["Sync Word (0xD391) & 64 B Cap", "FIXED BY HARDWARE", "Shared binary protocol constants matching UNO R3 SRAM budget & backend decoder."],
                ["VREF_2V5 & NCP1117 5.0 V Rail", "FIXED BY HARDWARE", "Set physically by R_B1 = R_B2 = 10 kΩ and fixed NCP1117ST50T3G silicon."],
                ["Full SPICE / Room Acoustics", "NOT SIMULATABLE IN THIS ENVIRONMENT", "Behavioral curves do not replace LTspice macromodels or physical oscilloscope/echo measurements."],
              ].map(([name, status, reason]) => (
                <div key={name} className="rounded-xl border border-ul-border bg-ul-well/50 p-2.5 opacity-90">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono text-[10.5px] font-semibold text-[var(--ul-text-primary)]">{name}</span>
                    <span className="rounded-full bg-ul-card px-1.5 py-0.5 text-[8px] font-semibold text-[var(--ul-err)]">
                      {status}
                    </span>
                  </div>
                  <div className="mt-1 text-[10.5px] text-[var(--ul-text-secondary)]">{reason}</div>
                </div>
              ))}
            </div>
          </Surface>

          {/* Fragmentation Table */}
          <Surface className="space-y-2 text-[11.5px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-[var(--ul-text-primary)]">
                Packet Fragmentation ({result.fragments.length} packet{result.fragments.length === 1 ? "" : "s"}, max 64 B payload/pkt)
              </h3>
              <span className="font-mono text-[10.5px] text-[var(--ul-text-muted)]">
                Expected CRC: {result.expectedCrcHex} · RX Wire CRC: {result.receivedCrcHex}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="border-b border-ul-border text-[10px] text-[var(--ul-text-muted)]">
                  <tr>
                    <th className="py-1.5 pr-3">SEQ</th>
                    <th className="py-1.5 pr-3">Payload B</th>
                    <th className="py-1.5 pr-3">Frame B</th>
                    <th className="py-1.5 pr-3">CRC-16</th>
                    <th className="py-1.5 pr-3">Airtime</th>
                    <th className="py-1.5">Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ul-border/60">
                  {result.fragments.map((f) => (
                    <tr key={f.index}>
                      <td className="py-1.5 pr-3">{f.index}</td>
                      <td className="py-1.5 pr-3">{f.bytes} / 64</td>
                      <td className="py-1.5 pr-3">{f.frameBytes}</td>
                      <td className="py-1.5 pr-3">{f.crcHex}</td>
                      <td className="py-1.5 pr-3">{(f.txDurationMs / 1000).toFixed(2)} s</td>
                      <td className="max-w-[200px] truncate py-1.5">{f.text || "(empty)"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>
        </div>

        {/* RIGHT PANEL */}
        <div className="space-y-4">
          <Surface className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-[var(--ul-text-primary)]">Calculated Results</h3>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={exportCsv}
                  className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-2 py-1 text-[10px] hover:bg-ul-wash"
                >
                  <Download className="h-2.5 w-2.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={exportJson}
                  className="ul-btn-pill flex items-center gap-1 rounded-full border border-ul-border px-2 py-1 text-[10px] hover:bg-ul-wash"
                >
                  <Download className="h-2.5 w-2.5" /> JSON
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {result.metrics.map((m) => (
                <div key={m.id} className="rounded-xl bg-ul-well/60 p-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-medium text-[var(--ul-text-secondary)]">{m.label}</span>
                    <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${PROV_STYLE[m.provenance]}`}>
                      {m.provenance}
                    </span>
                  </div>
                  <div
                    className={`mt-0.5 font-mono text-[12.5px] font-semibold tabular-nums ${
                      m.severity === "error"
                        ? "text-[var(--ul-err)]"
                        : m.severity === "warn"
                          ? "text-[var(--ul-warn)]"
                          : "text-[var(--ul-text-primary)]"
                    }`}
                  >
                    {m.value} {m.unit ?? ""}
                  </div>
                  <div className="mt-1 font-mono text-[9.5px] text-[var(--ul-text-muted)]">{m.formula}</div>
                  <div className="text-[9.5px] text-[var(--ul-text-muted)]">{m.assumptions}</div>
                  {m.limit && <div className="text-[9.5px] text-[var(--ul-text-secondary)]">Limit: {m.limit}</div>}
                </div>
              ))}
            </div>
          </Surface>

          {/* Warnings & Errors */}
          <Surface className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-medium text-[var(--ul-text-primary)]">
                Limits &amp; Warnings ({result.errors.length + result.warnings.length})
              </h3>
              {errorCount > 0 && (
                <span className="rounded-full bg-[var(--ul-err-bg)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--ul-err)]">
                  {errorCount} LIMIT HIT
                </span>
              )}
            </div>
            {result.errors.map((err) => (
              <div key={err} className="rounded-xl bg-[var(--ul-err-bg)] p-2.5 text-[11px] text-[var(--ul-err)]">
                <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                {err}
              </div>
            ))}
            {result.warnings.length === 0 && result.errors.length === 0 ? (
              <div className="rounded-xl bg-[var(--ul-ok-bg)] p-2.5 text-[11px] text-[var(--ul-ok)]">
                All analytical checks inside nominal simulated margins. Still NOT approved for physical power-up.
              </div>
            ) : (
              result.warnings.map((w) => (
                <div
                  key={w.code}
                  className={`rounded-xl p-2.5 text-[11px] ${
                    w.severity === "error"
                      ? "bg-[var(--ul-err-bg)] text-[var(--ul-err)]"
                      : w.severity === "warning"
                        ? "bg-[var(--ul-warn-bg)] text-[var(--ul-warn)]"
                        : "bg-ul-well text-[var(--ul-text-secondary)]"
                  }`}
                >
                  <div className="font-semibold">{w.title}</div>
                  <div className="mt-0.5 text-[10.5px] opacity-90">{w.detail}</div>
                </div>
              ))
            )}
          </Surface>
        </div>
      </div>

      {/* Parameter Explanation Modal */}
      {infoParam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
          <div className="ul-surface w-full max-w-md space-y-3 rounded-2xl p-5 text-[12.5px]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-medium text-[var(--ul-text-primary)]">{infoParam.label}</h3>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${FEASIBILITY_STYLE[infoParam.feasibility]}`}>
                    {infoParam.feasibility}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${BASIS_STYLE[infoParam.basis]}`}>
                    {infoParam.basis}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInfoParam(null)}
                className="rounded-full border border-ul-border px-2.5 py-1 text-[11px] hover:bg-ul-wash"
              >
                Close
              </button>
            </div>
            <p className="text-[var(--ul-text-secondary)]">
              <strong className="text-[var(--ul-text-primary)]">Effect:</strong> {infoParam.effect}
            </p>
            <p className="text-[var(--ul-text-secondary)]">
              <strong className="text-[var(--ul-text-primary)]">Limitation / Reason:</strong> {infoParam.limitationReason}
            </p>
            {infoParam.futureSupport && (
              <p className="text-[var(--ul-text-secondary)]">
                <strong className="text-[var(--ul-text-primary)]">Future Validation Path:</strong> {infoParam.futureSupport}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
