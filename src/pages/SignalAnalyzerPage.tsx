import { useState } from "react";
import { Activity, BarChart2, Waves } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MetricCard } from "../components/MetricCard";
import { StatusBadge } from "../components/StatusBadge";
import { simulateChannel } from "../core/channel";
import { demodulateSignal } from "../core/demodulation";
import { computeFftAnalysis, type WindowType } from "../core/fft";
import { countBitErrors } from "../core/metrics";
import { analyzeSignal } from "../core/signalAnalysis";
import {
  generateModulatedWaveform,
  type SchemeType,
  type SignalModulationConfig,
} from "../core/signalGeneration";
import type { SystemSnapshot } from "../types/system";

type SignalTab = "signal" | "fft" | "snr";

interface SignalAnalyzerPageProps {
  snapshot: SystemSnapshot;
}

interface AnalyzedBundle {
  source: "backend_python" | "standalone_browser";
  scheme: SchemeType;
  sampleCount: number;
  sampleRateHz: number;
  durationS: number;
  peakAmplitude: number;
  rmsAmplitude: number;
  meanAmplitude: number;
  signalPower: number;
  noisePower: number;
  snrDb: number | null;
  dominantFrequencyHz: number | null;
  frequencyResolutionHz: number;
  fftBinSpacingHz: number;
  zeroPower: boolean;
  appliedNoiseStd: number;
  ber: number | null;
  erroneousBits: number;
  uncertainCount: number;
  timeData: Array<{ idx: number; clean: number; rx: number }>;
  fftData: Array<{ freqKhz: number; mag: number }>;
}

function parseBits(raw: string): number[] {
  const cleaned = raw.replace(/\s+/g, "");
  if (!cleaned) throw new Error("Enter at least one bit (0 or 1).");
  return Array.from(cleaned).map((ch) => {
    if (ch !== "0" && ch !== "1") {
      throw new Error(`Invalid bit '${ch}'. Only 0 and 1 are allowed.`);
    }
    return Number(ch);
  });
}

export function SignalAnalyzerPage(_props: SignalAnalyzerPageProps) {
  const [tab, setTab] = useState<SignalTab>("signal");
  const [scheme, setScheme] = useState<SchemeType>("OOK");
  const [bitsText, setBitsText] = useState("1011001010101110");
  const [bitRateBps, setBitRateBps] = useState(2_000);
  const [sampleRateHz, setSampleRateHz] = useState(200_000);
  const [carrierHz, setCarrierHz] = useState(40_000);
  const [amplitude, setAmplitude] = useState(1.0);
  const [askHigh, setAskHigh] = useState(1.0);
  const [askLow, setAskLow] = useState(0.25);
  const [fskMark, setFskMark] = useState(42_000);
  const [fskSpace, setFskSpace] = useState(38_000);
  const [attenuation, setAttenuation] = useState(1.0);
  const [targetSnrDb, setTargetSnrDb] = useState("10");
  const [windowName, setWindowName] = useState<WindowType>("hann");
  const [zeroPad, setZeroPad] = useState(1);
  const [seed, setSeed] = useState(42);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bundle, setBundle] = useState<AnalyzedBundle | null>(null);

  const handleAnalyze = async () => {
    setError(null);
    setRunning(true);
    try {
      const bits = parseBits(bitsText);
      const parsedSnr =
        targetSnrDb.trim() === "" ? null : Number.parseFloat(targetSnrDb.trim());
      if (parsedSnr !== null && Number.isNaN(parsedSnr)) {
        throw new Error("Target SNR (dB) must be a valid number or blank for noise-free.");
      }

      const modCfg: SignalModulationConfig = {
        scheme,
        bitRateBps,
        sampleRateHz,
        carrierFrequencyHz: carrierHz,
        amplitude,
        askHighAmplitude: askHigh,
        askLowAmplitude: askLow,
        fskMarkFrequencyHz: fskMark,
        fskSpaceFrequencyHz: fskSpace,
        initialPhaseRad: 0,
        continuousPhaseFsk: true,
      };
      const gen = generateModulatedWaveform(bits, modCfg);
      const ch = simulateChannel(
        gen.waveform,
        {
          noiseStd: 0,
          targetSnrDb: parsedSnr,
          attenuation,
          bitErrorProbability: 0,
          burstErrorProbability: 0,
          burstLengthBits: 0,
          burstAmplitude: 0,
          seed,
        },
        gen.samplesPerBit,
        amplitude,
        "passband"
      );
      const stats = analyzeSignal(ch.receivedSignal, sampleRateHz, {
        cleanReference: ch.attenuatedCleanSignal,
        windowName,
        zeroPaddingFactor: zeroPad,
      });
      const fft = computeFftAnalysis(ch.receivedSignal, sampleRateHz, {
        windowName,
        zeroPaddingFactor: zeroPad,
      });
      const demod = demodulateSignal(ch.receivedSignal, modCfg);
      const errs = countBitErrors(bits, demod.bits);

      const timeStep = Math.max(1, Math.ceil(gen.waveform.length / 260));
      const timeData: Array<{ idx: number; clean: number; rx: number }> = [];
      for (let i = 0; i < Math.min(gen.waveform.length, 1024); i += timeStep) {
        timeData.push({
          idx: i,
          clean: Number(gen.waveform[i].toFixed(4)),
          rx: Number(ch.receivedSignal[i].toFixed(4)),
        });
      }
      const fftStep = Math.max(1, Math.ceil(fft.frequenciesHz.length / 260));
      const fftData: Array<{ freqKhz: number; mag: number }> = [];
      for (let k = 0; k < fft.frequenciesHz.length; k += fftStep) {
        fftData.push({
          freqKhz: Number((fft.frequenciesHz[k] / 1000).toFixed(2)),
          mag: Number(fft.magnitudes[k].toFixed(4)),
        });
      }
      setBundle({
        source: "standalone_browser",
        scheme,
        sampleCount: stats.sampleCount,
        sampleRateHz: stats.sampleRateHz,
        durationS: stats.durationS,
        peakAmplitude: stats.peakAmplitude,
        rmsAmplitude: stats.rmsAmplitude,
        meanAmplitude: stats.meanAmplitude,
        signalPower: ch.signalPower,
        noisePower: ch.noisePower,
        snrDb: ch.snrDb,
        dominantFrequencyHz: fft.dominantFrequencyHz,
        frequencyResolutionHz: fft.frequencyResolutionHz,
        fftBinSpacingHz: fft.fftBinSpacingHz,
        zeroPower: stats.zeroPower,
        appliedNoiseStd: ch.appliedNoiseStd,
        ber: bits.length > 0 ? errs / bits.length : null,
        erroneousBits: errs,
        uncertainCount: demod.uncertainIndices.length,
        timeData,
        fftData,
      });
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
            <Activity className="h-4 w-4 text-ul-accent" />
            Signal, FFT & SNR Analyzer (Phase 3)
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Analyzes generated mathematical OOK/ASK/FSK waveforms only — does not
            characterize physical TCT40-16R transducers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="info">SIMULATED</StatusBadge>
          <StatusBadge tone="warning">BROWSER TS ENGINE</StatusBadge>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "signal" as const, label: "Signal Analyzer", icon: Waves },
          { id: "fft" as const, label: "FFT Analyzer", icon: BarChart2 },
          { id: "snr" as const, label: "SNR Analyzer", icon: Activity },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
              tab === id
                ? "border-ul-accent/40 bg-ul-pill text-cyan-200"
                : "border-navy-700 bg-navy-900 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Controls */}
      <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs text-slate-400">
            Modulation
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
          <label className="text-xs text-slate-400 sm:col-span-2">
            Bit Sequence
            <input
              type="text"
              value={bitsText}
              onChange={(e) => setBitsText(e.target.value)}
              className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-400">
            Target SNR (dB, blank=clean)
            <input
              type="text"
              value={targetSnrDb}
              onChange={(e) => setTargetSnrDb(e.target.value)}
              className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-400">
            Bit Rate (bps)
            <input
              type="number"
              value={bitRateBps}
              onChange={(e) => setBitRateBps(Number(e.target.value))}
              className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-400">
            Sample Rate (Hz)
            <input
              type="number"
              value={sampleRateHz}
              onChange={(e) => setSampleRateHz(Number(e.target.value))}
              className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </label>
          {scheme === "FSK" ? (
            <>
              <label className="text-xs text-slate-400">
                Mark Freq (Hz, bit 1)
                <input
                  type="number"
                  value={fskMark}
                  onChange={(e) => setFskMark(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-400">
                Space Freq (Hz, bit 0)
                <input
                  type="number"
                  value={fskSpace}
                  onChange={(e) => setFskSpace(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                />
              </label>
            </>
          ) : (
            <label className="text-xs text-slate-400">
              Carrier Freq (Hz)
              <input
                type="number"
                value={carrierHz}
                onChange={(e) => setCarrierHz(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
          )}
          {scheme === "ASK" ? (
            <>
              <label className="text-xs text-slate-400">
                ASK High Amp
                <input
                  type="number"
                  step={0.1}
                  value={askHigh}
                  onChange={(e) => setAskHigh(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                />
              </label>
              <label className="text-xs text-slate-400">
                ASK Low Amp
                <input
                  type="number"
                  step={0.05}
                  value={askLow}
                  onChange={(e) => setAskLow(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                />
              </label>
            </>
          ) : (
            <label className="text-xs text-slate-400">
              Amplitude
              <input
                type="number"
                step={0.1}
                value={amplitude}
                onChange={(e) => setAmplitude(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
          )}
          <label className="text-xs text-slate-400">
            Attenuation (×)
            <input
              type="number"
              step={0.1}
              value={attenuation}
              onChange={(e) => setAttenuation(Number(e.target.value))}
              className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-400">
            FFT Window
            <select
              value={windowName}
              onChange={(e) => setWindowName(e.target.value as WindowType)}
              className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            >
              <option value="hann">Hann</option>
              <option value="hamming">Hamming</option>
              <option value="blackman">Blackman</option>
              <option value="rectangular">Rectangular</option>
            </select>
          </label>
          <label className="text-xs text-slate-400">
            Zero Padding (×)
            <input
              type="number"
              min={1}
              max={8}
              value={zeroPad}
              onChange={(e) => setZeroPad(Number(e.target.value))}
              className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-400">
            Random Seed
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={running}
            className="rounded-md border rounded-full bg-ul-cta px-5 py-2 text-[13px] font-medium text-ul-cta-ink transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {running ? "Analyzing..." : "Generate & Analyze Signal"}
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {bundle && tab === "signal" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Peak / RMS Amplitude"
              value={`${bundle.peakAmplitude.toFixed(3)}`}
              subtitle={`RMS ${bundle.rmsAmplitude.toFixed(3)} · Mean ${bundle.meanAmplitude.toFixed(4)}`}
              badge={bundle.source === "backend_python" ? "PYTHON" : "TS"}
            />
            <MetricCard
              label="Duration / Samples"
              value={`${(bundle.durationS * 1000).toFixed(2)}`}
              unit="ms"
              subtitle={`${bundle.sampleCount} samples @ ${(bundle.sampleRateHz / 1000).toFixed(1)} kHz`}
            />
            <MetricCard
              label="Dominant Frequency"
              value={
                bundle.dominantFrequencyHz !== null
                  ? `${(bundle.dominantFrequencyHz / 1000).toFixed(2)}`
                  : "—"
              }
              unit="kHz"
              subtitle={`Resolution ${bundle.frequencyResolutionHz.toFixed(1)} Hz`}
            />
            <MetricCard
              label="Demodulated BER"
              value={bundle.ber !== null ? bundle.ber.toFixed(4) : "N/A"}
              subtitle={`${bundle.erroneousBits} errors · ${bundle.uncertainCount} uncertain`}
            />
          </div>
          <section className="rounded-lg border border-navy-700 bg-navy-850 p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Time-Domain {bundle.scheme} Waveform (SIMULATED)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={bundle.timeData}>
                  <CartesianGrid stroke="rgb(var(--ul-border))" strokeDasharray="3 3" />
                  <XAxis dataKey="idx" stroke="#64748b" fontSize={11} label={{ value: "Sample Index", position: "insideBottom", offset: -3, fill: "#64748b", fontSize: 10 }} />
                  <YAxis stroke="#64748b" fontSize={11} label={{ value: "Amplitude", angle: -90, position: "insideLeft", fill: "#64748b", fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: "rgb(var(--ul-card))", borderColor: "rgb(var(--ul-border))", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="clean" name="Clean Signal" stroke="rgb(var(--ul-accent))" dot={false} strokeWidth={1.5} isAnimationActive={false} />
                  <Line type="monotone" dataKey="rx" name="Received Signal" stroke="var(--ul-text-muted)" dot={false} strokeWidth={1.2} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      {bundle && tab === "fft" && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <MetricCard
              label="Dominant Frequency"
              value={
                bundle.dominantFrequencyHz !== null
                  ? `${(bundle.dominantFrequencyHz / 1000).toFixed(2)}`
                  : "—"
              }
              unit="kHz"
              subtitle="Normalized single-sided amplitude FFT"
            />
            <MetricCard
              label="Frequency Resolution"
              value={`${bundle.frequencyResolutionHz.toFixed(1)}`}
              unit="Hz"
              subtitle={`fs / N = ${(bundle.sampleRateHz / 1000).toFixed(1)} kHz / ${bundle.sampleCount}`}
            />
            <MetricCard
              label="FFT Bin Spacing"
              value={`${bundle.fftBinSpacingHz.toFixed(1)}`}
              unit="Hz"
              subtitle={`Window: ${windowName} · Zero-pad ×${zeroPad}`}
            />
          </div>
          <section className="rounded-lg border border-navy-700 bg-navy-850 p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Single-Sided Magnitude Spectrum — Mathematical Signal (SIMULATED)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={bundle.fftData}>
                  <CartesianGrid stroke="rgb(var(--ul-border))" strokeDasharray="3 3" />
                  <XAxis dataKey="freqKhz" stroke="#64748b" fontSize={11} label={{ value: "Frequency (kHz)", position: "insideBottom", offset: -3, fill: "#64748b", fontSize: 10 }} />
                  <YAxis stroke="#64748b" fontSize={11} label={{ value: "Magnitude", angle: -90, position: "insideLeft", fill: "#64748b", fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: "rgb(var(--ul-card))", borderColor: "rgb(var(--ul-border))", fontSize: 12 }} />
                  <Line type="monotone" dataKey="mag" name="Amplitude |X(f)|" stroke="rgb(var(--ul-accent))" dot={false} strokeWidth={1.6} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      {bundle && tab === "snr" && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Estimated SNR"
            value={bundle.snrDb !== null ? bundle.snrDb.toFixed(2) : "∞"}
            unit={bundle.snrDb !== null ? "dB" : undefined}
            subtitle="10 · log10(Signal Power / Noise Power)"
            badge="SIMULATED"
          />
          <MetricCard
            label="Signal Power"
            value={bundle.signalPower.toFixed(4)}
            subtitle="Attenuated clean reference mean(x²)"
          />
          <MetricCard
            label="Noise Power"
            value={bundle.noisePower.toFixed(5)}
            subtitle={`Applied AWGN σ = ${bundle.appliedNoiseStd.toFixed(4)}`}
          />
          <MetricCard
            label="Attenuation Factor"
            value={`${attenuation.toFixed(2)}×`}
            subtitle="Attenuation scales signal separately from noise."
          />
        </div>
      )}
    </div>
  );
}
