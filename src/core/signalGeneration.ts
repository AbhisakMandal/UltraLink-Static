/**
 * Mathematical OOK, ASK, and binary FSK passband waveform generator.
 * Mirrors backend/core/signal_generation.py with strict Nyquist validation.
 */

export type SchemeType = "OOK" | "ASK" | "FSK";

export interface SignalModulationConfig {
  scheme: SchemeType;
  bitRateBps: number;
  sampleRateHz: number;
  samplesPerBit?: number | null;
  carrierFrequencyHz: number;
  amplitude: number;
  askHighAmplitude: number;
  askLowAmplitude: number;
  fskMarkFrequencyHz: number;
  fskSpaceFrequencyHz: number;
  initialPhaseRad: number;
  continuousPhaseFsk: boolean;
}

export const DEFAULT_SIGNAL_MOD_CONFIG: SignalModulationConfig = {
  scheme: "OOK",
  bitRateBps: 2_000,
  sampleRateHz: 200_000,
  samplesPerBit: null,
  carrierFrequencyHz: 40_000,
  amplitude: 1.0,
  askHighAmplitude: 1.0,
  askLowAmplitude: 0.25,
  fskMarkFrequencyHz: 42_000,
  fskSpaceFrequencyHz: 38_000,
  initialPhaseRad: 0,
  continuousPhaseFsk: true,
};

export interface GeneratedWaveform {
  scheme: SchemeType;
  bits: number[];
  timeS: number[];
  waveform: number[];
  carrierReference: number[];
  envelope: number[];
  sampleRateHz: number;
  bitRateBps: number;
  samplesPerBit: number;
  durationS: number;
  signalOrigin: "SIMULATED_MATHEMATICAL";
}

export function validateSignalModConfig(cfg: SignalModulationConfig): number {
  if (!Number.isFinite(cfg.bitRateBps) || cfg.bitRateBps <= 0) {
    throw new Error(`bitRateBps must be finite and > 0, got ${cfg.bitRateBps}.`);
  }
  if (!Number.isFinite(cfg.sampleRateHz) || cfg.sampleRateHz <= 0) {
    throw new Error(`sampleRateHz must be finite and > 0, got ${cfg.sampleRateHz}.`);
  }
  if (!Number.isFinite(cfg.initialPhaseRad)) {
    throw new Error(`initialPhaseRad must be finite, got ${cfg.initialPhaseRad}.`);
  }

  const ratio = cfg.sampleRateHz / cfg.bitRateBps;
  let spb: number;
  if (cfg.samplesPerBit !== null && cfg.samplesPerBit !== undefined) {
    if (!Number.isInteger(cfg.samplesPerBit) || cfg.samplesPerBit < 1) {
      throw new Error(`samplesPerBit must be an integer >= 1, got ${cfg.samplesPerBit}.`);
    }
    const expectedFs = cfg.bitRateBps * cfg.samplesPerBit;
    if (Math.abs(cfg.sampleRateHz - expectedFs) > 1e-6) {
      throw new Error(
        `Inconsistent sampling config: sampleRateHz (${cfg.sampleRateHz}) != bitRateBps * samplesPerBit (${expectedFs}).`
      );
    }
    spb = cfg.samplesPerBit;
  } else {
    const rounded = Math.round(ratio);
    if (rounded < 1 || Math.abs(ratio - rounded) > 1e-6) {
      throw new Error(
        `sampleRateHz (${cfg.sampleRateHz}) must be an integer multiple of bitRateBps (${cfg.bitRateBps}).`
      );
    }
    spb = rounded;
  }

  const nyquist = cfg.sampleRateHz / 2;
  if (cfg.scheme === "OOK" || cfg.scheme === "ASK") {
    if (!Number.isFinite(cfg.carrierFrequencyHz) || cfg.carrierFrequencyHz <= 0) {
      throw new Error("carrierFrequencyHz must be finite and > 0.");
    }
    if (cfg.carrierFrequencyHz >= nyquist) {
      throw new Error(
        `Nyquist violation: carrierFrequencyHz (${cfg.carrierFrequencyHz} Hz) must be < ${nyquist} Hz.`
      );
    }
  }

  if (cfg.scheme === "OOK") {
    if (!Number.isFinite(cfg.amplitude) || cfg.amplitude <= 0) {
      throw new Error("amplitude must be finite and > 0.");
    }
  } else if (cfg.scheme === "ASK") {
    if (!Number.isFinite(cfg.askLowAmplitude) || cfg.askLowAmplitude < 0) {
      throw new Error("askLowAmplitude must be finite and >= 0.");
    }
    if (!Number.isFinite(cfg.askHighAmplitude) || cfg.askHighAmplitude <= cfg.askLowAmplitude) {
      throw new Error("askHighAmplitude must exceed askLowAmplitude.");
    }
  } else {
    if (!Number.isFinite(cfg.amplitude) || cfg.amplitude <= 0) {
      throw new Error("amplitude must be finite and > 0.");
    }
    if (cfg.fskMarkFrequencyHz <= 0 || cfg.fskSpaceFrequencyHz <= 0) {
      throw new Error("FSK mark and space frequencies must be positive.");
    }
    if (Math.abs(cfg.fskMarkFrequencyHz - cfg.fskSpaceFrequencyHz) < 1e-9) {
      throw new Error("FSK mark and space frequencies must differ.");
    }
    const maxFreq = Math.max(cfg.fskMarkFrequencyHz, cfg.fskSpaceFrequencyHz);
    if (maxFreq >= nyquist) {
      throw new Error(
        `Nyquist violation: FSK frequency (${maxFreq} Hz) must be < ${nyquist} Hz.`
      );
    }
  }

  return spb;
}

export function estimateBandwidthHz(cfg: SignalModulationConfig): number {
  validateSignalModConfig(cfg);
  if (cfg.scheme === "OOK" || cfg.scheme === "ASK") {
    return 2 * cfg.bitRateBps;
  }
  return Math.abs(cfg.fskMarkFrequencyHz - cfg.fskSpaceFrequencyHz) + 2 * cfg.bitRateBps;
}

export function generateSineWave(input: {
  frequencyHz: number;
  amplitude: number;
  durationS: number;
  sampleRateHz: number;
  initialPhaseRad?: number;
}): { timeS: number[]; waveform: number[] } {
  const { frequencyHz, amplitude, durationS, sampleRateHz, initialPhaseRad = 0 } = input;
  if (frequencyHz <= 0 || sampleRateHz <= 0 || durationS < 0 || amplitude < 0) {
    throw new Error("Invalid sine wave parameters.");
  }
  if (frequencyHz >= sampleRateHz / 2) {
    throw new Error(`Nyquist violation: ${frequencyHz} Hz >= ${sampleRateHz / 2} Hz.`);
  }
  const n = Math.round(durationS * sampleRateHz);
  const timeS: number[] = new Array(n);
  const waveform: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRateHz;
    timeS[i] = t;
    waveform[i] = amplitude * Math.sin(2 * Math.PI * frequencyHz * t + initialPhaseRad);
  }
  return { timeS, waveform };
}

export function generateModulatedWaveform(
  bits: number[],
  partialConfig: Partial<SignalModulationConfig> = {}
): GeneratedWaveform {
  const cfg: SignalModulationConfig = { ...DEFAULT_SIGNAL_MOD_CONFIG, ...partialConfig };
  const spb = validateSignalModConfig(cfg);

  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== 0 && bits[i] !== 1) {
      throw new Error(`Bit at index ${i} must be 0 or 1, got ${String(bits[i])}.`);
    }
  }

  const total = bits.length * spb;
  const durationS = bits.length / cfg.bitRateBps;
  const timeS = new Array<number>(total);
  const waveform = new Array<number>(total);
  const carrierReference = new Array<number>(total);
  const envelope = new Array<number>(total);

  if (cfg.scheme === "OOK" || cfg.scheme === "ASK") {
    for (let b = 0; b < bits.length; b++) {
      const env =
        cfg.scheme === "OOK"
          ? bits[b] === 1
            ? cfg.amplitude
            : 0
          : bits[b] === 1
            ? cfg.askHighAmplitude
            : cfg.askLowAmplitude;
      for (let s = 0; s < spb; s++) {
        const idx = b * spb + s;
        const t = idx / cfg.sampleRateHz;
        const c = Math.sin(2 * Math.PI * cfg.carrierFrequencyHz * t + cfg.initialPhaseRad);
        timeS[idx] = t;
        carrierReference[idx] = c;
        envelope[idx] = env;
        waveform[idx] = env * c;
      }
    }
  } else {
    const centerFreq = 0.5 * (cfg.fskMarkFrequencyHz + cfg.fskSpaceFrequencyHz);
    let phase = cfg.initialPhaseRad;
    for (let b = 0; b < bits.length; b++) {
      const freq = bits[b] === 1 ? cfg.fskMarkFrequencyHz : cfg.fskSpaceFrequencyHz;
      for (let s = 0; s < spb; s++) {
        const idx = b * spb + s;
        const t = idx / cfg.sampleRateHz;
        timeS[idx] = t;
        carrierReference[idx] = Math.sin(2 * Math.PI * centerFreq * t + cfg.initialPhaseRad);
        envelope[idx] = cfg.amplitude;
        if (cfg.continuousPhaseFsk) {
          waveform[idx] = cfg.amplitude * Math.sin(phase);
          phase += (2 * Math.PI * freq) / cfg.sampleRateHz;
        } else {
          waveform[idx] =
            cfg.amplitude * Math.sin((2 * Math.PI * freq * s) / cfg.sampleRateHz + cfg.initialPhaseRad);
        }
      }
    }
  }

  return {
    scheme: cfg.scheme,
    bits: bits.slice(),
    timeS,
    waveform,
    carrierReference,
    envelope,
    sampleRateHz: cfg.sampleRateHz,
    bitRateBps: cfg.bitRateBps,
    samplesPerBit: spb,
    durationS,
    signalOrigin: "SIMULATED_MATHEMATICAL",
  };
}
