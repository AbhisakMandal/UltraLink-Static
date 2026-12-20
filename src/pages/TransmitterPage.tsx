import { useState } from "react";
import { Play, Radio, ShieldCheck } from "lucide-react";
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
import {
  runStandaloneSimulation,
  type SimulationRunOutput,
} from "../core/simulation";
import { recordSimulationRun } from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";

interface TransmitterPageProps {
  snapshot: SystemSnapshot;
}

export function TransmitterPage(_props: TransmitterPageProps) {
  const [message, setMessage] = useState("UltraLink 40kHz");
  const [sequenceNumber, setSequenceNumber] = useState(1);
  const [bitRateBps, setBitRateBps] = useState(100);
  const [samplesPerBit, setSamplesPerBit] = useState(8);
  const [amplitude, setAmplitude] = useState(1.0);
  const [carrierHz, setCarrierHz] = useState(40_000);
  const [includeCarrier, setIncludeCarrier] = useState(false);

  const [noiseStd, setNoiseStd] = useState(0.05);
  const [attenuation, setAttenuation] = useState(1.0);
  const [bitErrorProb, setBitErrorProb] = useState(0.0);
  const [burstProb, setBurstProb] = useState(0.0);
  const [burstLength, setBurstLength] = useState(4);
  const [burstAmp, setBurstAmp] = useState(0.5);
  const [seedText, setSeedText] = useState("42");
  const [threshold, setThreshold] = useState(0.5);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SimulationRunOutput | null>(null);

  const handleRun = async () => {
    setError(null);
    setRunning(true);
    try {
      const parsedSeed =
        seedText.trim() === "" ? null : Number.parseInt(seedText.trim(), 10);
      if (parsedSeed !== null && Number.isNaN(parsedSeed)) {
        throw new Error("Random seed must be an integer or blank.");
      }

      const params = {
        message,
        sequenceNumber,
        bitRateBps,
        samplesPerBit,
        amplitude,
        carrierFrequencyHz: carrierHz,
        includeCarrier,
        threshold,
        channel: {
          noiseStd,
          attenuation,
          bitErrorProbability: bitErrorProb,
          burstErrorProbability: burstProb,
          burstLengthBits: burstLength,
          burstAmplitude: burstAmp,
          seed: parsedSeed,
        },
      };

      const output = runStandaloneSimulation(params);
      recordSimulationRun(output, `OOK TX "${message.slice(0, 24)}"`);

      setResult(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const chartData = result
    ? result.txEnvelope.slice(0, 240).map((tx, idx) => ({
        sample: idx,
        tx,
        rx: Number((result.rxSignal[idx] ?? 0).toFixed(4)),
      }))
    : [];

  const carrierData =
    result?.carrierWaveform?.slice(0, 240).map((val, idx) => ({
      sample: idx,
      carrier: Number(val.toFixed(4)),
    })) ?? [];

  const rxTone =
    result?.reception.state === "CRC_VALID"
      ? "success"
      : result?.reception.state === "CRC_ERROR" ||
          result?.reception.state === "INVALID_PACKET" ||
          result?.reception.state === "TIMEOUT"
        ? "danger"
        : "warning";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700 bg-navy-900/70 p-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            <Radio className="h-4 w-4 text-ul-accent" />
            OOK Digital Communication Simulator (Phase 2)
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Mathematical software simulation only — waveforms do not represent
            actual TCT40-16R transducer measurements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="info">SIMULATED</StatusBadge>
          <StatusBadge tone="warning">BROWSER TS ENGINE</StatusBadge>
        </div>
      </div>

      {/* Controls */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Message & OOK Modulation
          </h2>
          <div>
            <label
              htmlFor="tx-message"
              className="mb-1 block text-xs text-slate-300"
            >
              Payload Message (UTF-8, max 1024 bytes)
            </label>
            <input
              id="tx-message"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded border border-navy-600 bg-navy-950 px-3 py-2 font-mono text-sm text-slate-100 focus:border-signal-cyan focus:outline-none"
              placeholder="Enter ASCII or Unicode text..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="text-xs text-slate-400">
              Seq (0–255)
              <input
                type="number"
                min={0}
                max={255}
                value={sequenceNumber}
                onChange={(e) => setSequenceNumber(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Bit Rate (bps)
              <input
                type="number"
                min={1}
                step={10}
                value={bitRateBps}
                onChange={(e) => setBitRateBps(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Samples / Bit
              <input
                type="number"
                min={1}
                max={64}
                value={samplesPerBit}
                onChange={(e) => setSamplesPerBit(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Amplitude
              <input
                type="number"
                min={0.1}
                step={0.1}
                value={amplitude}
                onChange={(e) => setAmplitude(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Carrier (Hz)
              <input
                type="number"
                min={1000}
                step={1000}
                value={carrierHz}
                onChange={(e) => setCarrierHz(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Rx Threshold
              <input
                type="number"
                step={0.05}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={includeCarrier}
              onChange={(e) => setIncludeCarrier(e.target.checked)}
              className="rounded border-navy-600 bg-navy-950 accent-cyan-400"
            />
            Generate optional mathematical ~40 kHz carrier preview (simulated)
          </label>
        </section>

        <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Simulated Channel Impairments
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="text-xs text-slate-400">
              Noise Std (σ)
              <input
                type="number"
                min={0}
                step={0.05}
                value={noiseStd}
                onChange={(e) => setNoiseStd(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Attenuation (×)
              <input
                type="number"
                min={0}
                step={0.1}
                value={attenuation}
                onChange={(e) => setAttenuation(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Bit Error Prob
              <input
                type="number"
                min={0}
                max={1}
                step={0.01}
                value={bitErrorProb}
                onChange={(e) => setBitErrorProb(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Burst Prob
              <input
                type="number"
                min={0}
                max={1}
                step={0.01}
                value={burstProb}
                onChange={(e) => setBurstProb(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Burst Len (bits)
              <input
                type="number"
                min={0}
                value={burstLength}
                onChange={(e) => setBurstLength(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              Burst Amp
              <input
                type="number"
                min={0}
                step={0.1}
                value={burstAmp}
                onChange={(e) => setBurstAmp(Number(e.target.value))}
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
            <label className="w-40 text-xs text-slate-400">
              Random Seed
              <input
                type="text"
                value={seedText}
                onChange={(e) => setSeedText(e.target.value)}
                placeholder="e.g. 42"
                className="mt-1 w-full rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-md border rounded-full bg-ul-cta px-5 py-2 text-[13px] font-medium text-ul-cta-ink transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {running ? "Simulating..." : "Run Simulated Transmission"}
            </button>
          </div>
        </section>
      </div>

      {error && (
        <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {result && (
        <>
          {/* Metrics */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Reception & CRC"
              value={result.reception.state}
              subtitle={
                result.reception.crcValid
                  ? `CRC 0x${result.reception.receivedCrcHex} verified`
                  : (result.reception.errorMessage ?? "Validation failed")
              }
              badge="SIMULATED"
              badgeTone={rxTone}
            />
            <MetricCard
              label="Bit Error Rate (BER)"
              value={
                result.metrics.bitErrorRate !== null
                  ? result.metrics.bitErrorRate.toFixed(5)
                  : "N/A"
              }
              subtitle={`${result.metrics.erroneousBits} / ${result.metrics.totalTransmittedBits} bits erroneous`}
            />
            <MetricCard
              label="Packet Success / Loss"
              value={
                result.metrics.packetSuccessRate !== null
                  ? `${(result.metrics.packetSuccessRate * 100).toFixed(0)}%`
                  : "N/A"
              }
              subtitle={`Loss rate: ${
                result.metrics.packetLossRate !== null
                  ? `${(result.metrics.packetLossRate * 100).toFixed(0)}%`
                  : "N/A"
              }`}
            />
            <MetricCard
              label="Payload Throughput"
              value={
                result.metrics.payloadThroughputBps !== null
                  ? result.metrics.payloadThroughputBps.toFixed(1)
                  : "N/A"
              }
              unit="bps"
              subtitle={`TX ${
                result.metrics.transmissionDurationMs !== null
                  ? `${result.metrics.transmissionDurationMs.toFixed(0)} ms`
                  : "N/A"
              } · Latency ${
                result.metrics.latencyMs !== null
                  ? `${result.metrics.latencyMs.toFixed(2)} ms`
                  : "N/A"
              } · SNR ${
                result.snrDb !== null ? `${result.snrDb.toFixed(2)} dB` : "∞ (clean)"
              }`}
            />
          </div>

          {/* Decoded output + Packet breakdown */}
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Encoded Packet ({result.packet.totalBytes} B / {result.packet.totalBits} bits)
                </h3>
                <span className="font-mono text-[11px] text-cyan-300">
                  CRC 0x{result.packet.crcHex}
                </span>
              </div>
              <div className="rounded border border-navy-700 bg-navy-950 p-2.5 font-mono text-[11px] text-slate-200 break-all">
                {result.packet.rawHex}
              </div>
              <div className="text-[11px] text-slate-400">
                Binary (MSB-first, first 128 bits):
              </div>
              <div className="rounded border border-navy-700 bg-navy-950 p-2.5 font-mono text-[10px] text-cyan-300 break-all">
                {result.txBits.slice(0, 128).join("")}
                {result.txBits.length > 128 ? "…" : ""}
              </div>
            </section>

            <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Receiver Output ({result.executionSource})
                </h3>
                <StatusBadge tone={rxTone}>{result.reception.state}</StatusBadge>
              </div>
              <div className="rounded border border-navy-700 bg-navy-950 p-2.5 font-mono text-sm text-slate-100 min-h-[42px]">
                {result.reception.decodedText !== null
                  ? result.reception.decodedText
                  : "(no valid decoded text)"}
              </div>
              <div className="text-[11px] text-slate-400 space-y-1">
                <div>
                  State trace:{" "}
                  <span className="font-mono text-slate-300">
                    {result.reception.stateHistory.join(" → ")}
                  </span>
                </div>
                <div>
                  RSS:{" "}
                  <span className="font-mono text-slate-200">
                    {result.receivedSignalStrength.toFixed(3)}
                  </span>{" "}
                  · Uncertain symbols:{" "}
                  <span className="font-mono text-slate-200">
                    {result.uncertainIndices.length}
                  </span>{" "}
                  · Flipped:{" "}
                  <span className="font-mono text-slate-200">
                    {result.flippedBitIndices.length}
                  </span>{" "}
                  · Burst:{" "}
                  <span className="font-mono text-slate-200">
                    {result.burstBitIndices.length}
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Waveforms */}
          <section className="rounded-lg border border-navy-700 bg-navy-850 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Baseband OOK Envelope (TX) vs Received Signal (RX) — First 240 Samples
              </h3>
              <StatusBadge tone="info">SIMULATED WAVEFORM</StatusBadge>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid stroke="rgb(var(--ul-border))" strokeDasharray="3 3" />
                  <XAxis dataKey="sample" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgb(var(--ul-card))",
                      borderColor: "rgb(var(--ul-border))",
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="stepAfter"
                    dataKey="tx"
                    name="TX OOK Envelope"
                    stroke="rgb(var(--ul-accent))"
                    dot={false}
                    strokeWidth={1.75}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="rx"
                    name="RX Noisy Signal"
                    stroke="var(--ul-text-muted)"
                    dot={false}
                    strokeWidth={1.3}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {includeCarrier && carrierData.length > 0 && (
            <section className="rounded-lg border border-navy-700 bg-navy-850 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Optional Mathematical {carrierHz} Hz Carrier Preview — First 240 Samples
                </h3>
                <StatusBadge tone="warning">THEORETICAL SINE</StatusBadge>
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={carrierData}>
                    <CartesianGrid stroke="rgb(var(--ul-border))" strokeDasharray="3 3" />
                    <XAxis dataKey="sample" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Line
                      type="monotone"
                      dataKey="carrier"
                      name="Simulated Carrier"
                      stroke="rgb(var(--ul-accent))"
                      dot={false}
                      strokeWidth={1.2}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
