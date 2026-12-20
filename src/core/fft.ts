/**
 * Single-sided radix-2 Cooley-Tukey FFT analyzer for standalone browser simulation.
 *
 * Difference vs Python/NumPy:
 * NumPy supports arbitrary-length rfft(); this browser implementation pads up to the
 * next power of two >= signal.length * zeroPaddingFactor for radix-2 speed, and reports
 * BOTH intrinsic frequencyResolutionHz (fs / signal.length) and fftBinSpacingHz (fs / nFft).
 */

export type WindowType = "hann" | "hamming" | "blackman" | "rectangular";

export interface FFTAnalysisResult {
  frequenciesHz: number[];
  magnitudes: number[];
  powerSpectrumDb: Array<number | null>;
  dominantFrequencyHz: number | null;
  dominantMagnitude: number;
  frequencyResolutionHz: number;
  fftBinSpacingHz: number;
  sampleCount: number;
  nFft: number;
  sampleRateHz: number;
  windowName: WindowType;
  normalization: "single_sided_coherent_gain";
  dataOrigin: "SIMULATED";
}

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

function buildWindow(name: WindowType, length: number): number[] {
  if (length <= 1 || name === "rectangular") {
    return new Array<number>(length).fill(1);
  }
  const out = new Array<number>(length);
  const denom = length - 1;
  for (let i = 0; i < length; i++) {
    const angle = (2 * Math.PI * i) / denom;
    if (name === "hann") {
      out[i] = 0.5 - 0.5 * Math.cos(angle);
    } else if (name === "hamming") {
      out[i] = 0.54 - 0.46 * Math.cos(angle);
    } else {
      out[i] = 0.42 - 0.5 * Math.cos(angle) + 0.08 * Math.cos(2 * angle);
    }
  }
  return out;
}

function radix2Fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  // Bit-reversal permutation
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wlenRe = Math.cos(ang);
    const wlenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      const half = len >> 1;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
        const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextWRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nextWRe;
      }
    }
  }
}

export function computeFftAnalysis(
  samples: number[],
  sampleRateHz: number,
  options: {
    windowName?: WindowType;
    zeroPaddingFactor?: number;
    ignoreDcForDominant?: boolean;
  } = {}
): FFTAnalysisResult {
  const windowName = options.windowName ?? "hann";
  const zeroPaddingFactor = options.zeroPaddingFactor ?? 1;
  const ignoreDc = options.ignoreDcForDominant ?? true;

  if (!Number.isFinite(sampleRateHz) || sampleRateHz <= 0) {
    throw new Error(`sampleRateHz must be finite and > 0, got ${sampleRateHz}.`);
  }
  if (zeroPaddingFactor < 1) {
    throw new Error("zeroPaddingFactor must be >= 1.");
  }
  if (samples.length === 0) {
    throw new Error("Cannot compute FFT of an empty signal.");
  }
  for (let i = 0; i < samples.length; i++) {
    if (!Number.isFinite(samples[i])) {
      throw new Error("Signal contains NaN or Inf values.");
    }
  }

  const nFft = nextPowerOfTwo(Math.max(2, samples.length * zeroPaddingFactor));
  const win = buildWindow(windowName, samples.length);
  let coherentGain = 0;
  const re = new Float64Array(nFft);
  const im = new Float64Array(nFft);

  for (let i = 0; i < samples.length; i++) {
    coherentGain += win[i];
    re[i] = samples[i] * win[i];
  }
  if (coherentGain <= 0) throw new Error("Window coherent gain must be positive.");

  radix2Fft(re, im);

  const numBins = Math.floor(nFft / 2) + 1;
  const frequenciesHz = new Array<number>(numBins);
  const magnitudes = new Array<number>(numBins);
  const powerSpectrumDb = new Array<number | null>(numBins);

  for (let k = 0; k < numBins; k++) {
    frequenciesHz[k] = (k * sampleRateHz) / nFft;
    let mag = Math.hypot(re[k], im[k]) / coherentGain;
    if (k > 0 && k < numBins - 1) mag *= 2;
    magnitudes[k] = mag;
    powerSpectrumDb[k] = mag > 0 ? 20 * Math.log10(mag) : null;
  }

  const start = ignoreDc && numBins > 1 ? 1 : 0;
  let peakIdx = start;
  let peakMag = magnitudes[start];
  for (let k = start + 1; k < numBins; k++) {
    if (magnitudes[k] > peakMag) {
      peakMag = magnitudes[k];
      peakIdx = k;
    }
  }

  return {
    frequenciesHz,
    magnitudes,
    powerSpectrumDb,
    dominantFrequencyHz: peakMag > 0 ? frequenciesHz[peakIdx] : null,
    dominantMagnitude: peakMag,
    frequencyResolutionHz: sampleRateHz / samples.length,
    fftBinSpacingHz: sampleRateHz / nFft,
    sampleCount: samples.length,
    nFft,
    sampleRateHz,
    windowName,
    normalization: "single_sided_coherent_gain",
    dataOrigin: "SIMULATED",
  };
}
