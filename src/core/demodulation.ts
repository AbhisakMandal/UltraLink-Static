/**
 * Receiver-side demodulators for OOK (baseband & passband), ASK, and binary FSK.
 * Mirrors backend/core/demodulation.py using phase-invariant quadrature correlation.
 */

import { type SignalModulationConfig, validateSignalModConfig } from "./signalGeneration";

export interface DemodulationConfig {
  samplesPerBit: number;
  threshold: number;
  uncertaintyMargin: number;
}

export interface DemodulationResult {
  bits: number[];
  uncertainIndices: number[];
  receivedSignalStrength: number;
  meanHighAmplitude: number | null;
  meanLowAmplitude: number | null;
  incomplete: boolean;
  errorMessage: string | null;
  scheme?: string;
  signalQuality?: number | null;
}

function quadratureEnvelope(
  samples: number[],
  start: number,
  length: number,
  frequencyHz: number,
  sampleRateHz: number
): number {
  let iSum = 0;
  let qSum = 0;
  const twoPiF = 2 * Math.PI * frequencyHz;
  for (let s = 0; s < length; s++) {
    const angle = (twoPiF * s) / sampleRateHz;
    const x = samples[start + s];
    iSum += x * Math.cos(angle);
    qSum += x * Math.sin(angle);
  }
  return Math.hypot((2 * iSum) / length, (2 * qSum) / length);
}

function rms(samples: number[]): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

export function demodulateOok(
  samples: number[],
  config: DemodulationConfig
): DemodulationResult {
  if (config.samplesPerBit < 1) throw new Error("samplesPerBit must be >= 1.");
  if (samples.length === 0) {
    return {
      bits: [],
      uncertainIndices: [],
      receivedSignalStrength: 0,
      meanHighAmplitude: null,
      meanLowAmplitude: null,
      incomplete: true,
      errorMessage: "Signal buffer is empty; no bits could be demodulated.",
      scheme: "OOK",
      signalQuality: null,
    };
  }

  let absSum = 0;
  for (let i = 0; i < samples.length; i++) absSum += Math.abs(samples[i]);
  const rss = absSum / samples.length;

  if (samples.length < config.samplesPerBit) {
    return {
      bits: [],
      uncertainIndices: [],
      receivedSignalStrength: rss,
      meanHighAmplitude: null,
      meanLowAmplitude: null,
      incomplete: true,
      errorMessage: `Incomplete signal data: ${samples.length} samples < samplesPerBit (${config.samplesPerBit}).`,
      scheme: "OOK",
      signalQuality: null,
    };
  }

  const numSymbols = Math.floor(samples.length / config.samplesPerBit);
  const trailing = samples.length % config.samplesPerBit;
  const bits: number[] = [];
  const uncertainIndices: number[] = [];
  let highSum = 0;
  let highCount = 0;
  let lowSum = 0;
  let lowCount = 0;

  for (let i = 0; i < numSymbols; i++) {
    let sum = 0;
    const start = i * config.samplesPerBit;
    for (let s = 0; s < config.samplesPerBit; s++) {
      sum += samples[start + s];
    }
    const mean = sum / config.samplesPerBit;
    const bit = mean >= config.threshold ? 1 : 0;
    if (Math.abs(mean - config.threshold) <= config.uncertaintyMargin) {
      uncertainIndices.push(i);
    }
    if (bit === 1) {
      highSum += mean;
      highCount++;
    } else {
      lowSum += mean;
      lowCount++;
    }
    bits.push(bit);
  }

  return {
    bits,
    uncertainIndices,
    receivedSignalStrength: rss,
    meanHighAmplitude: highCount > 0 ? highSum / highCount : null,
    meanLowAmplitude: lowCount > 0 ? lowSum / lowCount : null,
    incomplete: trailing > 0,
    errorMessage:
      trailing > 0 ? `Incomplete trailing symbol: ${trailing} extra sample(s) ignored.` : null,
    scheme: "OOK",
    signalQuality: (numSymbols - uncertainIndices.length) / numSymbols,
  };
}

export function demodulateSignal(
  samples: number[],
  config: SignalModulationConfig,
  options: { threshold?: number; uncertaintyMargin?: number } = {}
): DemodulationResult {
  const spb = validateSignalModConfig(config);
  const margin = options.uncertaintyMargin ?? 0.08;

  if (samples.length < spb) {
    return {
      bits: [],
      uncertainIndices: [],
      receivedSignalStrength: rms(samples),
      meanHighAmplitude: null,
      meanLowAmplitude: null,
      incomplete: true,
      errorMessage: `Incomplete signal data: ${samples.length} samples < samplesPerBit (${spb}).`,
      scheme: config.scheme,
      signalQuality: null,
    };
  }

  const numSymbols = Math.floor(samples.length / spb);
  const trailing = samples.length % spb;
  const bits: number[] = [];
  const uncertainIndices: number[] = [];
  let highSum = 0;
  let highCount = 0;
  let lowSum = 0;
  let lowCount = 0;

  if (config.scheme === "OOK" || config.scheme === "ASK") {
    const threshold =
      options.threshold ??
      (config.scheme === "OOK"
        ? 0.5 * config.amplitude
        : 0.5 * (config.askHighAmplitude + config.askLowAmplitude));
    for (let i = 0; i < numSymbols; i++) {
      const amp = quadratureEnvelope(
        samples,
        i * spb,
        spb,
        config.carrierFrequencyHz,
        config.sampleRateHz
      );
      const bit = amp >= threshold ? 1 : 0;
      if (Math.abs(amp - threshold) <= margin) uncertainIndices.push(i);
      if (bit === 1) {
        highSum += amp;
        highCount++;
      } else {
        lowSum += amp;
        lowCount++;
      }
      bits.push(bit);
    }
  } else {
    for (let i = 0; i < numSymbols; i++) {
      const markEnv = quadratureEnvelope(
        samples,
        i * spb,
        spb,
        config.fskMarkFrequencyHz,
        config.sampleRateHz
      );
      const spaceEnv = quadratureEnvelope(
        samples,
        i * spb,
        spb,
        config.fskSpaceFrequencyHz,
        config.sampleRateHz
      );
      const denom = markEnv + spaceEnv;
      const normDiff = denom > 1e-12 ? (markEnv - spaceEnv) / denom : 0;
      const bit = markEnv >= spaceEnv ? 1 : 0;
      if (Math.abs(normDiff) <= margin) uncertainIndices.push(i);
      const winner = Math.max(markEnv, spaceEnv);
      if (bit === 1) {
        highSum += winner;
        highCount++;
      } else {
        lowSum += winner;
        lowCount++;
      }
      bits.push(bit);
    }
  }

  return {
    bits,
    uncertainIndices,
    receivedSignalStrength: rms(samples),
    meanHighAmplitude: highCount > 0 ? highSum / highCount : null,
    meanLowAmplitude: lowCount > 0 ? lowSum / lowCount : null,
    incomplete: trailing > 0,
    errorMessage:
      trailing > 0 ? `Incomplete trailing symbol: ${trailing} extra sample(s) ignored.` : null,
    scheme: config.scheme,
    signalQuality: (numSymbols - uncertainIndices.length) / numSymbols,
  };
}
