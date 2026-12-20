/**
 * Standalone TypeScript BER vs SNR experiments and OOK/ASK/FSK comparison.
 * Mirrors backend/simulation/experiments.py and modulation_comparison.py.
 * Uses deterministic Mulberry32 PRNG (independent from NumPy's PCG64).
 */

import { simulateChannel } from "./channel";
import { demodulateSignal } from "./demodulation";
import { calculateTransmissionDurationMs, countBitErrors } from "./metrics";
import { analyzeSignal } from "./signalAnalysis";
import {
  DEFAULT_SIGNAL_MOD_CONFIG,
  estimateBandwidthHz,
  generateModulatedWaveform,
  type SchemeType,
  type SignalModulationConfig,
  validateSignalModConfig,
} from "./signalGeneration";

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface BerSnrPoint {
  targetSnrDb: number;
  measuredSnrDbAvg: number | null;
  totalTransmittedBits: number;
  totalErroneousBits: number;
  ber: number | null;
  uncertainSymbols: number;
  repetitions: number;
}

export interface BerSnrExperimentResult {
  scheme: SchemeType;
  points: BerSnrPoint[];
  bitRateBps: number;
  sampleRateHz: number;
  samplesPerBit: number;
  numBitsPerRepetition: number;
  repetitions: number;
  seed: number;
  statisticalNote: string;
  executionSource: "standalone_browser" | "backend_python";
  dataOrigin: "SIMULATED";
}

export function runStandaloneBerVsSnr(input: {
  scheme: SchemeType;
  snrMinDb: number;
  snrMaxDb: number;
  snrStepDb: number;
  bitRateBps: number;
  sampleRateHz: number;
  numBits: number;
  repetitions: number;
  seed: number;
  carrierFrequencyHz?: number;
  amplitude?: number;
  askHighAmplitude?: number;
  askLowAmplitude?: number;
  fskMarkFrequencyHz?: number;
  fskSpaceFrequencyHz?: number;
}): BerSnrExperimentResult {
  if (input.snrStepDb <= 0) throw new Error("snrStepDb must be > 0.");
  if (input.snrMaxDb < input.snrMinDb) throw new Error("snrMaxDb must be >= snrMinDb.");
  if (input.numBits < 1 || input.repetitions < 1) {
    throw new Error("numBits and repetitions must be >= 1.");
  }

  const modCfg: SignalModulationConfig = {
    ...DEFAULT_SIGNAL_MOD_CONFIG,
    scheme: input.scheme,
    bitRateBps: input.bitRateBps,
    sampleRateHz: input.sampleRateHz,
    carrierFrequencyHz: input.carrierFrequencyHz ?? DEFAULT_SIGNAL_MOD_CONFIG.carrierFrequencyHz,
    amplitude: input.amplitude ?? DEFAULT_SIGNAL_MOD_CONFIG.amplitude,
    askHighAmplitude: input.askHighAmplitude ?? DEFAULT_SIGNAL_MOD_CONFIG.askHighAmplitude,
    askLowAmplitude: input.askLowAmplitude ?? DEFAULT_SIGNAL_MOD_CONFIG.askLowAmplitude,
    fskMarkFrequencyHz: input.fskMarkFrequencyHz ?? DEFAULT_SIGNAL_MOD_CONFIG.fskMarkFrequencyHz,
    fskSpaceFrequencyHz: input.fskSpaceFrequencyHz ?? DEFAULT_SIGNAL_MOD_CONFIG.fskSpaceFrequencyHz,
  };
  const spb = validateSignalModConfig(modCfg);

  const count = Math.floor((input.snrMaxDb - input.snrMinDb) / input.snrStepDb + 1e-9) + 1;
  const masterRng = createSeededRng(input.seed);
  const points: BerSnrPoint[] = [];

  for (let s = 0; s < count; s++) {
    const targetSnrDb = Number((input.snrMinDb + s * input.snrStepDb).toFixed(6));
    let totalTx = 0;
    let totalErr = 0;
    let totalUncertain = 0;
    const snrs: number[] = [];

    for (let r = 0; r < input.repetitions; r++) {
      const bitSeed = Math.floor(masterRng() * 0x7fffffff);
      const chSeed = Math.floor(masterRng() * 0x7fffffff);
      const bitRng = createSeededRng(bitSeed);
      const bits = Array.from({ length: input.numBits }, () => (bitRng() < 0.5 ? 0 : 1));
      const gen = generateModulatedWaveform(bits, modCfg);
      const ch = simulateChannel(
        gen.waveform,
        {
          noiseStd: 0,
          targetSnrDb,
          attenuation: 1,
          bitErrorProbability: 0,
          burstErrorProbability: 0,
          burstLengthBits: 0,
          burstAmplitude: 0,
          seed: chSeed,
        },
        spb,
        modCfg.amplitude,
        "passband"
      );
      const demod = demodulateSignal(ch.receivedSignal, modCfg);
      totalTx += bits.length;
      totalErr += countBitErrors(bits, demod.bits);
      totalUncertain += demod.uncertainIndices.length;
      if (ch.snrDb !== null) snrs.push(ch.snrDb);
    }

    points.push({
      targetSnrDb,
      measuredSnrDbAvg: snrs.length > 0 ? snrs.reduce((a, b) => a + b, 0) / snrs.length : null,
      totalTransmittedBits: totalTx,
      totalErroneousBits: totalErr,
      ber: totalTx > 0 ? totalErr / totalTx : null,
      uncertainSymbols: totalUncertain,
      repetitions: input.repetitions,
    });
  }

  return {
    scheme: input.scheme,
    points,
    bitRateBps: input.bitRateBps,
    sampleRateHz: input.sampleRateHz,
    samplesPerBit: spb,
    numBitsPerRepetition: input.numBits,
    repetitions: input.repetitions,
    seed: input.seed,
    statisticalNote:
      "Simulated BER values are unsmoothed and exhibit natural statistical variation. " +
      "Very low BER estimates require substantially more transmitted bits.",
    executionSource: "standalone_browser",
    dataOrigin: "SIMULATED",
  };
}

export interface SchemeComparisonEntry {
  scheme: SchemeType;
  totalBits: number;
  erroneousBits: number;
  ber: number | null;
  uncertainSymbols: number;
  targetSnrDb: number | null;
  measuredSnrDb: number | null;
  signalPower: number;
  peakAmplitude: number;
  rmsAmplitude: number;
  estimatedBandwidthHz: number;
  bitRateBps: number;
  samplesPerBit: number;
  transmissionDurationMs: number | null;
  dataOrigin: "SIMULATED";
}

export interface ModulationComparisonResult {
  inputBits: number[];
  entries: SchemeComparisonEntry[];
  seed: number;
  targetSnrDb: number | null;
  comparisonNotes: string[];
  executionSource: "standalone_browser" | "backend_python";
  dataOrigin: "SIMULATED";
}

import { HEADER_OVERHEAD_BYTES } from "./packet";

export type ExperimentPreset =
  | "noise_vs_ber"
  | "snr_vs_reliability"
  | "modulation_comparison"
  | "bitrate_vs_ber"
  | "packet_size_vs_tx_time"
  | "distance_vs_psr";

export interface ExperimentRunResult {
  name: string;
  preset: ExperimentPreset;
  notes: string;
  persisted: boolean;
  persistenceNote: string;
  executionSource: "standalone_browser" | "backend_python";
  dataOrigin: "SIMULATED";
  results: Record<string, unknown>;
}

const yieldToEventLoop = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });

/**
 * Chunked async version yielding between SNR points so large experiments keep the UI responsive.
 */
export async function runStandaloneBerVsSnrAsync(input: {
  scheme: SchemeType;
  snrMinDb: number;
  snrMaxDb: number;
  snrStepDb: number;
  bitRateBps: number;
  sampleRateHz: number;
  numBits: number;
  repetitions: number;
  seed: number;
  carrierFrequencyHz?: number;
  amplitude?: number;
  askHighAmplitude?: number;
  askLowAmplitude?: number;
  fskMarkFrequencyHz?: number;
  fskSpaceFrequencyHz?: number;
}): Promise<BerSnrExperimentResult> {
  if (input.snrStepDb <= 0) throw new Error("snrStepDb must be > 0.");
  if (input.snrMaxDb < input.snrMinDb) throw new Error("snrMaxDb must be >= snrMinDb.");
  if (input.numBits < 1 || input.repetitions < 1) {
    throw new Error("numBits and repetitions must be >= 1.");
  }

  const modCfg: SignalModulationConfig = {
    ...DEFAULT_SIGNAL_MOD_CONFIG,
    scheme: input.scheme,
    bitRateBps: input.bitRateBps,
    sampleRateHz: input.sampleRateHz,
    carrierFrequencyHz: input.carrierFrequencyHz ?? DEFAULT_SIGNAL_MOD_CONFIG.carrierFrequencyHz,
    amplitude: input.amplitude ?? DEFAULT_SIGNAL_MOD_CONFIG.amplitude,
    askHighAmplitude: input.askHighAmplitude ?? DEFAULT_SIGNAL_MOD_CONFIG.askHighAmplitude,
    askLowAmplitude: input.askLowAmplitude ?? DEFAULT_SIGNAL_MOD_CONFIG.askLowAmplitude,
    fskMarkFrequencyHz: input.fskMarkFrequencyHz ?? DEFAULT_SIGNAL_MOD_CONFIG.fskMarkFrequencyHz,
    fskSpaceFrequencyHz: input.fskSpaceFrequencyHz ?? DEFAULT_SIGNAL_MOD_CONFIG.fskSpaceFrequencyHz,
  };
  const spb = validateSignalModConfig(modCfg);

  const count = Math.floor((input.snrMaxDb - input.snrMinDb) / input.snrStepDb + 1e-9) + 1;
  const masterRng = createSeededRng(input.seed);
  const points: BerSnrPoint[] = [];

  for (let s = 0; s < count; s++) {
    const targetSnrDb = Number((input.snrMinDb + s * input.snrStepDb).toFixed(6));
    let totalTx = 0;
    let totalErr = 0;
    let totalUncertain = 0;
    const snrs: number[] = [];

    for (let r = 0; r < input.repetitions; r++) {
      const bitSeed = Math.floor(masterRng() * 0x7fffffff);
      const chSeed = Math.floor(masterRng() * 0x7fffffff);
      const bitRng = createSeededRng(bitSeed);
      const bits = Array.from({ length: input.numBits }, () => (bitRng() < 0.5 ? 0 : 1));
      const gen = generateModulatedWaveform(bits, modCfg);
      const ch = simulateChannel(
        gen.waveform,
        {
          noiseStd: 0,
          targetSnrDb,
          attenuation: 1,
          bitErrorProbability: 0,
          burstErrorProbability: 0,
          burstLengthBits: 0,
          burstAmplitude: 0,
          seed: chSeed,
        },
        spb,
        modCfg.amplitude,
        "passband"
      );
      const demod = demodulateSignal(ch.receivedSignal, modCfg);
      totalTx += bits.length;
      totalErr += countBitErrors(bits, demod.bits);
      totalUncertain += demod.uncertainIndices.length;
      if (ch.snrDb !== null) snrs.push(ch.snrDb);
      await yieldToEventLoop();
    }

    points.push({
      targetSnrDb,
      measuredSnrDbAvg: snrs.length > 0 ? snrs.reduce((a, b) => a + b, 0) / snrs.length : null,
      totalTransmittedBits: totalTx,
      totalErroneousBits: totalErr,
      ber: totalTx > 0 ? totalErr / totalTx : null,
      uncertainSymbols: totalUncertain,
      repetitions: input.repetitions,
    });
  }

  return {
    scheme: input.scheme,
    points,
    bitRateBps: input.bitRateBps,
    sampleRateHz: input.sampleRateHz,
    samplesPerBit: spb,
    numBitsPerRepetition: input.numBits,
    repetitions: input.repetitions,
    seed: input.seed,
    statisticalNote:
      "Simulated BER values are unsmoothed and exhibit natural statistical variation. " +
      "Very low BER estimates require substantially more transmitted bits.",
    executionSource: "standalone_browser",
    dataOrigin: "SIMULATED",
  };
}

export async function runStandaloneExperimentPreset(params: {
  name: string;
  preset: ExperimentPreset;
  notes?: string;
  scheme: SchemeType;
  snrMinDb: number;
  snrMaxDb: number;
  snrStepDb: number;
  bitRateBps: number;
  sampleRateHz: number;
  numBits: number;
  repetitions: number;
  seed: number;
  targetSnrDb: number;
}): Promise<ExperimentRunResult> {
  if (params.preset === "distance_vs_psr") {
    throw new Error(
      "Preset 'distance_vs_psr' requires a calibrated acoustic propagation model " +
        "and is not currently supported prior to physical bench testing."
    );
  }

  let results: Record<string, unknown>;
  if (params.preset === "noise_vs_ber" || params.preset === "snr_vs_reliability") {
    const exp = await runStandaloneBerVsSnrAsync({
      scheme: params.scheme,
      snrMinDb: params.snrMinDb,
      snrMaxDb: params.snrMaxDb,
      snrStepDb: params.snrStepDb,
      bitRateBps: params.bitRateBps,
      sampleRateHz: params.sampleRateHz,
      numBits: params.numBits,
      repetitions: params.repetitions,
      seed: params.seed,
    });
    results = {
      scheme: exp.scheme,
      points: exp.points.map((p) => ({
        target_snr_db: p.targetSnrDb,
        measured_snr_db_avg: p.measuredSnrDbAvg,
        total_transmitted_bits: p.totalTransmittedBits,
        total_erroneous_bits: p.totalErroneousBits,
        ber: p.ber,
        uncertain_symbols: p.uncertainSymbols,
        repetitions: p.repetitions,
        ...(params.preset === "snr_vs_reliability"
          ? { reliability: p.ber !== null ? 1 - p.ber : null }
          : {}),
      })),
      bit_rate_bps: exp.bitRateBps,
      sample_rate_hz: exp.sampleRateHz,
      samples_per_bit: exp.samplesPerBit,
      num_bits_per_repetition: exp.numBitsPerRepetition,
      repetitions: exp.repetitions,
      seed: exp.seed,
      statistical_note: exp.statisticalNote,
      data_origin: "SIMULATED",
    };
  } else if (params.preset === "modulation_comparison") {
    const cmp = runStandaloneModulationComparison({
      numBits: params.numBits,
      bitRateBps: params.bitRateBps,
      sampleRateHz: params.sampleRateHz,
      targetSnrDb: params.targetSnrDb,
      seed: params.seed,
    });
    results = {
      input_bits: cmp.inputBits,
      entries: cmp.entries.map((e) => ({
        scheme: e.scheme,
        total_bits: e.totalBits,
        erroneous_bits: e.erroneousBits,
        ber: e.ber,
        uncertain_symbols: e.uncertainSymbols,
        target_snr_db: e.targetSnrDb,
        measured_snr_db: e.measuredSnrDb,
        signal_power: e.signalPower,
        peak_amplitude: e.peakAmplitude,
        rms_amplitude: e.rmsAmplitude,
        estimated_bandwidth_hz: e.estimatedBandwidthHz,
        bit_rate_bps: e.bitRateBps,
        samples_per_bit: e.samplesPerBit,
        transmission_duration_ms: e.transmissionDurationMs,
        data_origin: "SIMULATED",
      })),
      seed: cmp.seed,
      target_snr_db: cmp.targetSnrDb,
      comparison_notes: cmp.comparisonNotes,
      data_origin: "SIMULATED",
    };
  } else if (params.preset === "bitrate_vs_ber") {
    const bitRates = [1_000, 2_000, 4_000, 5_000];
    const sweepPoints: Array<Record<string, unknown>> = [];
    for (const br of bitRates) {
      const exp = await runStandaloneBerVsSnrAsync({
        scheme: params.scheme,
        snrMinDb: params.targetSnrDb,
        snrMaxDb: params.targetSnrDb,
        snrStepDb: 1,
        bitRateBps: br,
        sampleRateHz: params.sampleRateHz,
        numBits: params.numBits,
        repetitions: params.repetitions,
        seed: params.seed,
      });
      const pt = exp.points[0];
      sweepPoints.push({
        bit_rate_bps: br,
        target_snr_db: pt.targetSnrDb,
        total_transmitted_bits: pt.totalTransmittedBits,
        total_erroneous_bits: pt.totalErroneousBits,
        ber: pt.ber,
        uncertain_symbols: pt.uncertainSymbols,
      });
    }
    results = {
      scheme: params.scheme,
      points: sweepPoints,
      sample_rate_hz: params.sampleRateHz,
      seed: params.seed,
      data_origin: "SIMULATED",
    };
  } else {
    // packet_size_vs_tx_time
    const sizes = [0, 16, 64, 128, 256, 512, 1024];
    results = {
      bit_rate_bps: params.bitRateBps,
      header_overhead_bytes: HEADER_OVERHEAD_BYTES,
      points: sizes.map((sz) => ({
        payload_bytes: sz,
        total_bits: (sz + HEADER_OVERHEAD_BYTES) * 8,
        transmission_duration_ms: calculateTransmissionDurationMs(
          (sz + HEADER_OVERHEAD_BYTES) * 8,
          params.bitRateBps
        ),
      })),
      data_origin: "SIMULATED",
    };
  }

  return {
    name: params.name,
    preset: params.preset,
    notes: params.notes ?? "",
    persisted: false,
    persistenceNote: "SQLite experiment persistence is scheduled for Phase 5.",
    executionSource: "standalone_browser",
    dataOrigin: "SIMULATED",
    results,
  };
}

export function runStandaloneModulationComparison(input: {
  numBits: number;
  bitRateBps: number;
  sampleRateHz: number;
  targetSnrDb: number | null;
  seed: number;
  bits?: number[];
}): ModulationComparisonResult {
  const rng = createSeededRng(input.seed);
  const bits =
    input.bits && input.bits.length > 0
      ? input.bits.slice()
      : Array.from({ length: input.numBits }, () => (rng() < 0.5 ? 0 : 1));

  const schemes: SchemeType[] = ["OOK", "ASK", "FSK"];
  const entries: SchemeComparisonEntry[] = schemes.map((scheme) => {
    const cfg: SignalModulationConfig = {
      ...DEFAULT_SIGNAL_MOD_CONFIG,
      scheme,
      bitRateBps: input.bitRateBps,
      sampleRateHz: input.sampleRateHz,
    };
    const spb = validateSignalModConfig(cfg);
    const gen = generateModulatedWaveform(bits, cfg);
    const ch = simulateChannel(
      gen.waveform,
      {
        noiseStd: 0,
        targetSnrDb: input.targetSnrDb,
        attenuation: 1,
        bitErrorProbability: 0,
        burstErrorProbability: 0,
        burstLengthBits: 0,
        burstAmplitude: 0,
        seed: input.seed,
      },
      spb,
      cfg.amplitude,
      "passband"
    );
    const demod = demodulateSignal(ch.receivedSignal, cfg);
    const stats = analyzeSignal(ch.receivedSignal, input.sampleRateHz, {
      cleanReference: ch.attenuatedCleanSignal,
    });
    const errs = countBitErrors(bits, demod.bits);
    return {
      scheme,
      totalBits: bits.length,
      erroneousBits: errs,
      ber: bits.length > 0 ? errs / bits.length : null,
      uncertainSymbols: demod.uncertainIndices.length,
      targetSnrDb: input.targetSnrDb,
      measuredSnrDb: stats.estimatedSnrDb,
      signalPower: stats.signalPower,
      peakAmplitude: stats.peakAmplitude,
      rmsAmplitude: stats.rmsAmplitude,
      estimatedBandwidthHz: estimateBandwidthHz(cfg),
      bitRateBps: input.bitRateBps,
      samplesPerBit: spb,
      transmissionDurationMs: calculateTransmissionDurationMs(bits.length, input.bitRateBps),
      dataOrigin: "SIMULATED",
    };
  });

  return {
    inputBits: bits,
    entries,
    seed: input.seed,
    targetSnrDb: input.targetSnrDb,
    comparisonNotes: [
      "All three schemes were evaluated using identical input bits, bit rate, sample rate, and seed.",
      "No single modulation scheme is universally superior; selection depends on hardware, bandwidth, power, and noise.",
    ],
    executionSource: "standalone_browser",
    dataOrigin: "SIMULATED",
  };
}
