import { useState } from "react";
import { AlertCircle, FlaskConical, ListChecks, Scale } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatusBadge } from "../components/StatusBadge";
import {
  type BerSnrExperimentResult,
  type ExperimentPreset,
  type ExperimentRunResult,
  type ModulationComparisonResult,
  runStandaloneBerVsSnrAsync,
  runStandaloneExperimentPreset,
  runStandaloneModulationComparison,
} from "../core/experiments";
import type { SchemeType } from "../core/signalGeneration";
import {
  recordBerExperiment,
  recordComparisonExperiment,
} from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";

type LabTab = "ber" | "compare" | "presets";

const PRESET_OPTIONS: Array<{ value: ExperimentPreset; label: string; supported: boolean }> = [
  { value: "noise_vs_ber", label: "Noise vs BER", supported: true },
  { value: "snr_vs_reliability", label: "SNR vs Reliability", supported: true },
  { value: "modulation_comparison", label: "Modulation Comparison (OOK / ASK / FSK)", supported: true },
  { value: "bitrate_vs_ber", label: "Bit Rate vs BER", supported: true },
  { value: "packet_size_vs_tx_time", label: "Packet Size vs Transmission Time", supported: true },
  { value: "distance_vs_psr", label: "Distance vs Packet Success Rate (Uncalibrated)", supported: false },
];

interface ExperimentLabPageProps {
  snapshot: SystemSnapshot;
}

export function ExperimentLabPage(_props: ExperimentLabPageProps) {
  const [tab, setTab] = useState<LabTab>("ber");

  const [scheme, setScheme] = useState<SchemeType>("OOK");
  const [snrMin, setSnrMin] = useState(-4);
  const [snrMax, setSnrMax] = useState(16);
  const [snrStep, setSnrStep] = useState(4);
  const [numBits, setNumBits] = useState(200);
  const [repetitions, setRepetitions] = useState(2);
  const [bitRateBps, setBitRateBps] = useState(2_000);
  const [sampleRateHz, setSampleRateHz] = useState(200_000);
  const [seed, setSeed] = useState(42);
  const [compareSnr, setCompareSnr] = useState(8);
  const [selectedPreset, setSelectedPreset] = useState<ExperimentPreset>("noise_vs_ber");

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [berResult, setBerResult] = useState<BerSnrExperimentResult | null>(null);
  const [cmpResult, setCmpResult] = useState<ModulationComparisonResult | null>(null);
  const [presetResult, setPresetResult] = useState<ExperimentRunResult | null>(null);

  const totalBitsPerSnr = Math.max(0, numBits) * Math.max(0, repetitions);
  const lowSampleWarning = totalBitsPerSnr < 100;

  const runBerExperiment = async () => {
    setError(null);
    setFallbackNotice(null);
    setRunning(true);
    try {
      const berOut = await runStandaloneBerVsSnrAsync({
        scheme,
        snrMinDb: snrMin,
        snrMaxDb: snrMax,
        snrStepDb: snrStep,
        bitRateBps,
        sampleRateHz,
        numBits,
        repetitions,
        seed,
      });
      recordBerExperiment(berOut);
      setBerResult(berOut);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const runComparison = async () => {
    setError(null);
    setFallbackNotice(null);
    setRunning(true);
    try {
      const cmpOut = runStandaloneModulationComparison({
        numBits,
        bitRateBps,
        sampleRateHz,
        targetSnrDb: compareSnr,
        seed,
      });
      recordComparisonExperiment(cmpOut);
      setCmpResult(cmpOut);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const runPreset = async () => {
    if (selectedPreset === "distance_vs_psr") {
      return;
    }
    setError(null);
    setFallbackNotice(null);
    setRunning(true);
    try {
      const presetLabel =
        PRESET_OPTIONS.find((p) => p.value === selectedPreset)?.label ?? selectedPreset;
      const req = {
        name: presetLabel,
        preset: selectedPreset,
        scheme,
        snrMinDb: snrMin,
        snrMaxDb: snrMax,
        snrStepDb: snrStep,
        bitRateBps,
        sampleRateHz,
        numBits,
        repetitions,
        seed,
        targetSnrDb: compareSnr,
      };
      setPresetResult(await runStandaloneExperimentPreset(req));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700 bg-navy-900/70 p-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            <FlaskConical className="h-4 w-4 text-ul-accent" />
            Experiment Lab & Modulation Comparison (Phase 3)
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Reproducible unsmoothed theoretical simulations — results do not represent real-world
            acoustic propagation measurements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="info">SIMULATED</StatusBadge>
          <StatusBadge tone="warning">BROWSER TS ENGINE</StatusBadge>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("ber")}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
            tab === "ber"
              ? "border-ul-accent/40 bg-ul-pill text-cyan-200"
              : "border-navy-700 bg-navy-900 text-slate-400"
          }`}
        >
          <FlaskConical className="h-3.5 w-3.5" />
          BER vs SNR Experiments
        </button>
        <button
          type="button"
          onClick={() => setTab("compare")}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
            tab === "compare"
              ? "border-ul-accent/40 bg-ul-pill text-cyan-200"
              : "border-navy-700 bg-navy-900 text-slate-400"
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
          Modulation Comparison
        </button>
        <button
          type="button"
          onClick={() => setTab("presets")}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
            tab === "presets"
              ? "border-ul-accent/40 bg-ul-pill text-cyan-200"
              : "border-navy-700 bg-navy-900 text-slate-400"
          }`}
        >
          <ListChecks className="h-3.5 w-3.5" />
          Experiment Presets
        </button>
      </div>

      {fallbackNotice && (
        <div className="rounded border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          {fallbackNotice}
        </div>
      )}

      {error && (
        <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {tab === "ber" && (
        <div className="space-y-4">
          <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs text-slate-400">
                Scheme
                <select
                  value={scheme}
                  onChange={(e) => setScheme(e.target.value as SchemeType)}
                  className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                >
                  <option value="OOK">OOK</option>
                  <option value="ASK">ASK</option>
                  <option value="FSK">FSK</option>
                </select>
              </label>
              <label className="text-xs text-slate-400">
                SNR Min (dB)
                <input type="number" value={snrMin} onChange={(e) => setSnrMin(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                SNR Max (dB)
                <input type="number" value={snrMax} onChange={(e) => setSnrMax(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                SNR Step (dB)
                <input type="number" min={0.5} step={1} value={snrStep} onChange={(e) => setSnrStep(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                Bits / Rep (1–2000)
                <input type="number" min={1} max={2000} value={numBits} onChange={(e) => setNumBits(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                Repetitions (1–10)
                <input type="number" min={1} max={10} value={repetitions} onChange={(e) => setRepetitions(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                Bit Rate (bps)
                <input type="number" value={bitRateBps} onChange={(e) => setBitRateBps(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                Seed
                <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className={lowSampleWarning ? "text-amber-300" : "text-slate-400"}>
                Total bits per SNR point:{" "}
                <span className="font-mono text-slate-200">{totalBitsPerSnr}</span>
                {lowSampleWarning
                  ? " — small sample count (e.g., 40 bits gives coarse 0.025 BER steps and may show 0 errors misleadingly)."
                  : " — unsmoothed statistical estimate."}
              </span>
              <button
                type="button"
                onClick={() => void runBerExperiment()}
                disabled={running}
                className="rounded-md border rounded-full bg-ul-cta px-5 py-2 text-[13px] font-medium text-ul-cta-ink transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {running ? "Running..." : "Run BER vs SNR Experiment"}
              </button>
            </div>
          </section>

          {berResult && (
            <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {berResult.scheme} BER vs SNR ({berResult.executionSource}) — Unsmoothed
                </h3>
                <StatusBadge tone="info">SIMULATED</StatusBadge>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={berResult.points.map((p) => ({
                      snrDb: p.targetSnrDb,
                      ber: p.ber ?? 0,
                    }))}
                  >
                    <CartesianGrid stroke="rgb(var(--ul-border))" strokeDasharray="3 3" />
                    <XAxis dataKey="snrDb" stroke="#64748b" fontSize={11} label={{ value: "Target SNR (dB)", position: "insideBottom", offset: -3, fill: "#64748b", fontSize: 10 }} />
                    <YAxis stroke="#64748b" fontSize={11} label={{ value: "BER", angle: -90, position: "insideLeft", fill: "#64748b", fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: "rgb(var(--ul-card))", borderColor: "rgb(var(--ul-border))", fontSize: 12 }} />
                    <Line type="monotone" dataKey="ber" name="BER" stroke="rgb(var(--ul-accent))" strokeWidth={2} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-400">{berResult.statisticalNote}</p>
            </section>
          )}
        </div>
      )}

      {tab === "compare" && (
        <div className="space-y-4">
          <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs text-slate-400">
                Target SNR (dB)
                <input type="number" value={compareSnr} onChange={(e) => setCompareSnr(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                Bits (1–1024)
                <input type="number" min={1} max={1024} value={numBits} onChange={(e) => setNumBits(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                Sample Rate (Hz)
                <input type="number" value={sampleRateHz} onChange={(e) => setSampleRateHz(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
              <label className="text-xs text-slate-400">
                Seed
                <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100" />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void runComparison()}
                disabled={running}
                className="rounded-md border rounded-full bg-ul-cta px-5 py-2 text-[13px] font-medium text-ul-cta-ink transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {running ? "Comparing..." : "Compare OOK, ASK & FSK"}
              </button>
            </div>
          </section>

          {cmpResult && (
            <div className="space-y-4">
              <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="border-b border-navy-700 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Scheme</th>
                      <th className="py-2 pr-4">BER</th>
                      <th className="py-2 pr-4">SNR (dB)</th>
                      <th className="py-2 pr-4">Power</th>
                      <th className="py-2 pr-4">RMS</th>
                      <th className="py-2 pr-4">Est. BW (Hz)</th>
                      <th className="py-2">TX Dur (ms)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-700/60 text-slate-200">
                    {cmpResult.entries.map((row) => (
                      <tr key={row.scheme}>
                        <td className="py-2 pr-4 font-semibold text-cyan-300">{row.scheme}</td>
                        <td className="py-2 pr-4">{row.ber !== null ? row.ber.toFixed(4) : "N/A"}</td>
                        <td className="py-2 pr-4">{row.measuredSnrDb !== null ? row.measuredSnrDb.toFixed(2) : "∞"}</td>
                        <td className="py-2 pr-4">{row.signalPower.toFixed(4)}</td>
                        <td className="py-2 pr-4">{row.rmsAmplitude.toFixed(4)}</td>
                        <td className="py-2 pr-4">{row.estimatedBandwidthHz.toFixed(0)}</td>
                        <td className="py-2">{row.transmissionDurationMs !== null ? row.transmissionDurationMs.toFixed(2) : "N/A"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
              <section className="rounded-lg border border-navy-700 bg-navy-850 p-4">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  BER & Theoretical Bandwidth Comparison (SIMULATED)
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={cmpResult.entries.map((e) => ({
                        scheme: e.scheme,
                        berPct: Number(((e.ber ?? 0) * 100).toFixed(2)),
                        bwKhz: Number((e.estimatedBandwidthHz / 1000).toFixed(2)),
                      }))}
                    >
                      <CartesianGrid stroke="rgb(var(--ul-border))" strokeDasharray="3 3" />
                      <XAxis dataKey="scheme" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: "rgb(var(--ul-card))", borderColor: "rgb(var(--ul-border))", fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="berPct" name="BER (%)" fill="rgb(var(--ul-accent))" isAnimationActive={false} />
                      <Bar dataKey="bwKhz" name="Est. BW (kHz)" fill="var(--ul-text-muted)" isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {tab === "presets" && (
        <div className="space-y-4">
          <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs text-slate-400 sm:col-span-2">
                Experiment Preset (`POST /api/v1/experiments/run`)
                <select
                  aria-label="Experiment Preset"
                  value={selectedPreset}
                  onChange={(e) => setSelectedPreset(e.target.value as ExperimentPreset)}
                  className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                >
                  {PRESET_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-slate-400">
                Scheme
                <select
                  value={scheme}
                  onChange={(e) => setScheme(e.target.value as SchemeType)}
                  className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                >
                  <option value="OOK">OOK</option>
                  <option value="ASK">ASK</option>
                  <option value="FSK">FSK</option>
                </select>
              </label>
              <label className="text-xs text-slate-400">
                Bits / Rep
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={numBits}
                  onChange={(e) => setNumBits(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                />
              </label>
            </div>

            {selectedPreset === "distance_vs_psr" ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-semibold">
                    Acoustic Calibration Required — Not Currently Supported
                  </div>
                  <p className="mt-0.5 text-amber-100/80">
                    The <code>distance_vs_psr</code> experiment requires measured acoustic
                    attenuation, multipath, and TCT40-16R transducer calibration from physical
                    bench tests. UltraLink does not fabricate distance-vs-success data prior to
                    hardware calibration.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void runPreset()}
                  disabled={running}
                  className="rounded-md border rounded-full bg-ul-cta px-5 py-2 text-[13px] font-medium text-ul-cta-ink transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {running ? "Running Preset..." : "Run Selected Preset"}
                </button>
              </div>
            )}
          </section>

          {presetResult && (
            <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {presetResult.name} ({presetResult.executionSource})
                </h3>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="info">SIMULATED</StatusBadge>
                  <StatusBadge tone="neutral">
                    {presetResult.persisted ? "PERSISTED" : "NOT PERSISTED"}
                  </StatusBadge>
                </div>
              </div>
              <pre className="max-h-72 overflow-auto rounded border border-navy-700 bg-navy-950 p-3 font-mono text-[11px] text-cyan-200">
                {JSON.stringify(presetResult.results, null, 2)}
              </pre>
              <p className="text-[11px] text-slate-400">{presetResult.persistenceNote}</p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
