/**
 * Mathematical OOK modulation for standalone browser simulation.
 * Output represents a theoretical software simulation, NOT transducer measurements.
 */

export interface ModulationConfig {
  bitRateBps: number;
  samplesPerBit: number;
  amplitude: number;
  carrierFrequencyHz: number;
  includeCarrier?: boolean;
  carrierSamplesPerCycle?: number;
  maxCarrierPreviewBits?: number;
}

export interface OOKModulationResult {
  bits: number[];
  envelope: number[];
  timeS: number[];
  sampleRateHz: number;
  durationS: number;
  amplitude: number;
  carrierFrequencyHz: number;
  samplesPerBit: number;
  carrierWaveform: number[] | null;
  carrierPreviewBits: number | null;
  signalOrigin: "SIMULATED_MATHEMATICAL";
}

export const DEFAULT_MODULATION_CONFIG: ModulationConfig = {
  bitRateBps: 100,
  samplesPerBit: 8,
  amplitude: 1.0,
  carrierFrequencyHz: 40_000,
  includeCarrier: false,
  carrierSamplesPerCycle: 8,
  maxCarrierPreviewBits: 64,
};

export function modulateOok(
  bits: number[],
  partialConfig: Partial<ModulationConfig> = {}
): OOKModulationResult {
  const cfg: ModulationConfig = { ...DEFAULT_MODULATION_CONFIG, ...partialConfig };
  if (cfg.bitRateBps <= 0) throw new Error("bitRateBps must be > 0.");
  if (!Number.isInteger(cfg.samplesPerBit) || cfg.samplesPerBit < 1) {
    throw new Error("samplesPerBit must be an integer >= 1.");
  }
  if (cfg.amplitude <= 0) throw new Error("amplitude must be > 0.");
  if (cfg.carrierFrequencyHz <= 0) throw new Error("carrierFrequencyHz must be > 0.");

  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== 0 && bits[i] !== 1) {
      throw new Error(`Bit at index ${i} must be 0 or 1, got ${String(bits[i])}.`);
    }
  }

  const sampleRateHz = cfg.bitRateBps * cfg.samplesPerBit;
  const bitDurationS = 1 / cfg.bitRateBps;
  const envelope: number[] = [];
  const timeS: number[] = [];

  for (let b = 0; b < bits.length; b++) {
    const level = bits[b] === 1 ? cfg.amplitude : 0;
    for (let s = 0; s < cfg.samplesPerBit; s++) {
      envelope.push(level);
      timeS.push((b * cfg.samplesPerBit + s) / sampleRateHz);
    }
  }

  let carrierWaveform: number[] | null = null;
  let carrierPreviewBits: number | null = null;

  if (cfg.includeCarrier && bits.length > 0) {
    const spc = cfg.carrierSamplesPerCycle ?? 8;
    const maxBits = cfg.maxCarrierPreviewBits ?? 64;
    const previewCount = Math.min(bits.length, maxBits);
    const carrierSampleRate = cfg.carrierFrequencyHz * spc;
    const rawPerBit = Math.round(carrierSampleRate * bitDurationS);
    const perBit = rawPerBit > 64 ? 64 : Math.max(rawPerBit, spc * 4);
    carrierWaveform = [];
    for (let b = 0; b < previewCount; b++) {
      const env = bits[b] === 1 ? cfg.amplitude : 0;
      for (let s = 0; s < perBit; s++) {
        const t = (b * perBit + s) / carrierSampleRate;
        carrierWaveform.push(env * Math.sin(2 * Math.PI * cfg.carrierFrequencyHz * t));
      }
    }
    carrierPreviewBits = previewCount;
  }

  return {
    bits: bits.slice(),
    envelope,
    timeS,
    sampleRateHz,
    durationS: bits.length * bitDurationS,
    amplitude: cfg.amplitude,
    carrierFrequencyHz: cfg.carrierFrequencyHz,
    samplesPerBit: cfg.samplesPerBit,
    carrierWaveform,
    carrierPreviewBits,
    signalOrigin: "SIMULATED_MATHEMATICAL",
  };
}
