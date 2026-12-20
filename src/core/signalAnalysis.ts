/**
 * Combined time-domain, SNR, and FFT signal analysis mirroring backend/analytics/signal_analysis.py.
 */

import { computeFftAnalysis, type WindowType } from "./fft";
import { analyzeSnr, computeSignalPower } from "./snr";

export interface SignalAnalysisResult {
  sampleCount: number;
  sampleRateHz: number;
  durationS: number;
  peakAmplitude: number;
  rmsAmplitude: number;
  meanAmplitude: number;
  signalPower: number;
  noisePower: number | null;
  estimatedSnrDb: number | null;
  dominantFrequencyHz: number | null;
  frequencyResolutionHz: number;
  fftBinSpacingHz: number;
  zeroPower: boolean;
  dataOrigin: "SIMULATED";
}

export function analyzeSignal(
  samples: number[],
  sampleRateHz: number,
  options: {
    cleanReference?: number[];
    windowName?: WindowType;
    zeroPaddingFactor?: number;
  } = {}
): SignalAnalysisResult {
  if (!Number.isFinite(sampleRateHz) || sampleRateHz <= 0) {
    throw new Error(`sampleRateHz must be finite and > 0, got ${sampleRateHz}.`);
  }
  if (samples.length === 0) {
    throw new Error("Cannot analyze an empty signal array.");
  }

  let peak = 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    if (!Number.isFinite(v)) throw new Error("Signal contains NaN or Inf values.");
    const abs = Math.abs(v);
    if (abs > peak) peak = abs;
    sum += v;
  }

  const rawPower = computeSignalPower(samples);
  const rms = Math.sqrt(rawPower);
  let signalPower = rawPower;
  let noisePower: number | null = null;
  let estimatedSnrDb: number | null = null;

  if (options.cleanReference) {
    const snr = analyzeSnr(options.cleanReference, samples);
    signalPower = snr.signalPower;
    noisePower = snr.noisePower;
    estimatedSnrDb = snr.snrDb;
  }

  const fft = computeFftAnalysis(samples, sampleRateHz, {
    windowName: options.windowName ?? "hann",
    zeroPaddingFactor: options.zeroPaddingFactor ?? 1,
  });

  return {
    sampleCount: samples.length,
    sampleRateHz,
    durationS: samples.length / sampleRateHz,
    peakAmplitude: peak,
    rmsAmplitude: rms,
    meanAmplitude: sum / samples.length,
    signalPower,
    noisePower,
    estimatedSnrDb,
    dominantFrequencyHz: fft.dominantFrequencyHz,
    frequencyResolutionHz: fft.frequencyResolutionHz,
    fftBinSpacingHz: fft.fftBinSpacingHz,
    zeroPower: rawPower === 0,
    dataOrigin: "SIMULATED",
  };
}
