/**
 * Deterministic standalone browser channel simulation (Mulberry32 + Box-Muller AWGN).
 * Supports both Phase 2 OOK envelopes and Phase 3 passband OOK/ASK/FSK waveforms.
 * Distinguishes linear attenuation cleanly from additive noise and supports targetSnrDb.
 */

import { calculateSnrDb, computeSignalPower, noiseStdForTargetSnrDb } from "./snr";

export type SignalDomain = "envelope" | "passband";

export interface ChannelConfig {
  noiseStd: number;
  targetSnrDb?: number | null;
  attenuation: number;
  bitErrorProbability: number;
  burstErrorProbability: number;
  burstLengthBits: number;
  burstAmplitude: number;
  seed: number | null;
}

export interface ChannelResult {
  receivedSignal: number[];
  attenuatedCleanSignal: number[];
  flippedBitIndices: number[];
  burstBitIndices: number[];
  signalPower: number;
  noisePower: number;
  snrDb: number | null;
  appliedNoiseStd: number;
  seedUsed: number | null;
}

function createRng(seed: number | null): () => number {
  if (seed === null || Number.isNaN(seed)) {
    return () => Math.random();
  }
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianSample(rng: () => number): number {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

export function simulateChannel(
  signal: number[],
  config: ChannelConfig,
  samplesPerBit: number,
  signalAmplitude = 1.0,
  signalDomain: SignalDomain = "envelope"
): ChannelResult {
  if (config.noiseStd < 0) throw new Error("noiseStd must be >= 0.");
  if (config.targetSnrDb !== undefined && config.targetSnrDb !== null && config.noiseStd > 0) {
    throw new Error("Specify either noiseStd or targetSnrDb, not both simultaneously.");
  }
  if (config.attenuation < 0) throw new Error("attenuation must be >= 0.");
  if (config.bitErrorProbability < 0 || config.bitErrorProbability > 1) {
    throw new Error("bitErrorProbability must be in [0, 1].");
  }
  if (config.burstErrorProbability < 0 || config.burstErrorProbability > 1) {
    throw new Error("burstErrorProbability must be in [0, 1].");
  }
  if (samplesPerBit < 1) throw new Error("samplesPerBit must be >= 1.");

  const rng = createRng(config.seed);
  const disturbed = signal.slice();
  const numBits = Math.floor(signal.length / samplesPerBit);
  const flippedBitIndices: number[] = [];
  const burstSet = new Set<number>();

  if (config.bitErrorProbability > 0 && numBits > 0) {
    for (let b = 0; b < numBits; b++) {
      if (rng() < config.bitErrorProbability) {
        const start = b * samplesPerBit;
        for (let s = 0; s < samplesPerBit; s++) {
          disturbed[start + s] =
            signalDomain === "envelope" ? signalAmplitude - disturbed[start + s] : 0;
        }
        flippedBitIndices.push(b);
      }
    }
  }

  const attenuatedClean = signal.map((v) => v * config.attenuation);
  const attenuatedSignal = disturbed.map((v) => v * config.attenuation);
  const burst = new Array<number>(attenuatedSignal.length).fill(0);

  if (
    config.burstErrorProbability > 0 &&
    config.burstLengthBits > 0 &&
    config.burstAmplitude !== 0
  ) {
    let b = 0;
    while (b < numBits) {
      if (rng() < config.burstErrorProbability) {
        const end = Math.min(b + config.burstLengthBits, numBits);
        for (let k = b; k < end; k++) {
          const polarity = rng() < 0.5 ? -1 : 1;
          const start = k * samplesPerBit;
          for (let s = 0; s < samplesPerBit; s++) {
            burst[start + s] = polarity * config.burstAmplitude;
          }
          burstSet.add(k);
        }
        b = end;
      } else {
        b++;
      }
    }
  }

  const signalPower = computeSignalPower(attenuatedClean);
  const effectiveStd =
    config.targetSnrDb !== undefined && config.targetSnrDb !== null
      ? noiseStdForTargetSnrDb(signalPower, config.targetSnrDb)
      : config.noiseStd;

  const receivedSignal = attenuatedSignal.map((v, i) => {
    const noise = effectiveStd > 0 ? gaussianSample(rng) * effectiveStd : 0;
    return v + burst[i] + noise;
  });

  const effectiveNoise = receivedSignal.map((v, i) => v - attenuatedClean[i]);
  const noisePower = computeSignalPower(effectiveNoise);

  return {
    receivedSignal,
    attenuatedCleanSignal: attenuatedClean,
    flippedBitIndices,
    burstBitIndices: Array.from(burstSet).sort((a, b) => a - b),
    signalPower,
    noisePower,
    snrDb: calculateSnrDb(signalPower, noisePower),
    appliedNoiseStd: effectiveStd,
    seedUsed: config.seed,
  };
}
