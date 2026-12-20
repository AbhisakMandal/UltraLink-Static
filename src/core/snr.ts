/**
 * Standalone TypeScript signal power, noise power, and SNR utilities.
 * Mirrors backend/analytics/snr.py.
 */

export interface SNRAnalysisResult {
  signalPower: number;
  noisePower: number;
  snrLinear: number | null;
  snrDb: number | null;
  dataOrigin: "SIMULATED";
}

function assertFiniteArray(values: number[], name: string): void {
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i])) {
      throw new Error(`${name} contains NaN or Inf values.`);
    }
  }
}

export function computeSignalPower(signal: number[]): number {
  assertFiniteArray(signal, "signal");
  if (signal.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < signal.length; i++) {
    sum += signal[i] * signal[i];
  }
  return sum / signal.length;
}

export function computeNoisePower(noise: number[]): number {
  assertFiniteArray(noise, "noise");
  if (noise.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < noise.length; i++) {
    sum += noise[i] * noise[i];
  }
  return sum / noise.length;
}

export function calculateSnrLinear(signalPower: number, noisePower: number): number | null {
  if (signalPower < 0 || noisePower < 0) {
    throw new Error("Signal power and noise power must be non-negative.");
  }
  if (signalPower === 0 || noisePower === 0) return null;
  return signalPower / noisePower;
}

export function calculateSnrDb(signalPower: number, noisePower: number): number | null {
  const linear = calculateSnrLinear(signalPower, noisePower);
  return linear === null ? null : 10 * Math.log10(linear);
}

export function noiseStdForTargetSnrDb(signalPower: number, targetSnrDb: number): number {
  if (signalPower < 0 || !Number.isFinite(signalPower)) {
    throw new Error(`signalPower must be finite and >= 0, got ${signalPower}.`);
  }
  if (!Number.isFinite(targetSnrDb)) {
    throw new Error(`targetSnrDb must be finite, got ${targetSnrDb}.`);
  }
  if (signalPower === 0) return 0;
  return Math.sqrt(signalPower / Math.pow(10, targetSnrDb / 10));
}

export function analyzeSnr(cleanSignal: number[], receivedSignal: number[]): SNRAnalysisResult {
  assertFiniteArray(cleanSignal, "cleanSignal");
  assertFiniteArray(receivedSignal, "receivedSignal");
  if (cleanSignal.length !== receivedSignal.length) {
    throw new Error(
      `Signal length mismatch: clean (${cleanSignal.length}) != received (${receivedSignal.length}).`
    );
  }
  const noise = receivedSignal.map((v, i) => v - cleanSignal[i]);
  const signalPower = computeSignalPower(cleanSignal);
  const noisePower = computeNoisePower(noise);
  return {
    signalPower,
    noisePower,
    snrLinear: calculateSnrLinear(signalPower, noisePower),
    snrDb: calculateSnrDb(signalPower, noisePower),
    dataOrigin: "SIMULATED",
  };
}
