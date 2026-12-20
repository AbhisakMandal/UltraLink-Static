import { describe, expect, it } from "vitest";
import { simulateChannel } from "../core/channel";
import { demodulateSignal } from "../core/demodulation";
import {
  runStandaloneBerVsSnr,
  runStandaloneBerVsSnrAsync,
  runStandaloneExperimentPreset,
  runStandaloneModulationComparison,
} from "../core/experiments";
import { computeFftAnalysis } from "../core/fft";
import { analyzeSignal } from "../core/signalAnalysis";
import {
  DEFAULT_SIGNAL_MOD_CONFIG,
  generateModulatedWaveform,
  generateSineWave,
  type SchemeType,
  validateSignalModConfig,
} from "../core/signalGeneration";
import { calculateSnrDb } from "../core/snr";

describe("UltraLink Phase 3 Standalone TypeScript Engine", () => {
  it("performs clean round-trip modulation and demodulation for OOK, ASK, and FSK", () => {
    const schemes: SchemeType[] = ["OOK", "ASK", "FSK"];
    const bits = [1, 0, 1, 1, 0, 0, 1, 0];

    for (const scheme of schemes) {
      const cfg = {
        ...DEFAULT_SIGNAL_MOD_CONFIG,
        scheme,
        initialPhaseRad: 0.5,
      };
      const gen = generateModulatedWaveform(bits, cfg);
      expect(gen.waveform.length).toBe(bits.length * 100);
      const rx = demodulateSignal(gen.waveform, cfg);
      expect(rx.bits).toEqual(bits);
      expect(rx.incomplete).toBe(false);
    }

    // Nyquist violation check
    expect(() =>
      validateSignalModConfig({
        ...DEFAULT_SIGNAL_MOD_CONFIG,
        scheme: "FSK",
        fskMarkFrequencyHz: 110_000,
        sampleRateHz: 200_000,
      })
    ).toThrow(/Nyquist/);
  });

  it("computes accurate sine-wave RMS, power, FFT dominant frequency, and resolution", () => {
    const fs = 200_000;
    const freq = 40_000;
    const amp = 2.0;
    const { waveform } = generateSineWave({
      frequencyHz: freq,
      amplitude: amp,
      durationS: 0.01,
      sampleRateHz: fs,
    });
    const stats = analyzeSignal(waveform, fs, { windowName: "hann", zeroPaddingFactor: 2 });
    // At fs=200 kHz and f=40 kHz (5 samples/cycle), peak sampled point is at 72° = amp * sin(2π/5).
    const expectedSampledPeak = amp * Math.sin((2 * Math.PI) / 5);
    expect(stats.peakAmplitude).toBeCloseTo(expectedSampledPeak, 5);
    expect(stats.rmsAmplitude).toBeCloseTo(amp / Math.SQRT2, 5);
    expect(stats.signalPower).toBeCloseTo((amp * amp) / 2, 5);
    expect(stats.dominantFrequencyHz).not.toBeNull();
    expect(Math.abs((stats.dominantFrequencyHz ?? 0) - freq)).toBeLessThanOrEqual(
      stats.frequencyResolutionHz
    );

    const fft = computeFftAnalysis(waveform, fs, { windowName: "hann" });
    // Radix-2 pads 2000 -> 2048 (bin 409.6), causing expected Hann scalloping (~1.811 vs 2.0).
    expect(fft.nFft).toBe(2048);
    expect(fft.dominantMagnitude).toBeGreaterThan(1.75);
    expect(fft.dominantMagnitude).toBeLessThanOrEqual(2.01);

    // Exact bin-centered tone on a power-of-2 FFT grid (bin 400 = 40 kHz @ fs=204.8 kHz, N=2048).
    const exactTone = generateSineWave({
      frequencyHz: 40_000,
      amplitude: 2.0,
      durationS: 0.01,
      sampleRateHz: 204_800,
    });
    const exactFft = computeFftAnalysis(exactTone.waveform, 204_800, { windowName: "hann" });
    expect(exactFft.dominantFrequencyHz).toBeCloseTo(40_000, 5);
    expect(exactFft.dominantMagnitude).toBeCloseTo(2.0, 2);

    expect(calculateSnrDb(0, 1)).toBeNull();
    expect(calculateSnrDb(1, 0)).toBeNull();
  });

  it("separates attenuation from noise and ensures reproducible BER experiments & comparison", () => {
    const { waveform } = generateSineWave({
      frequencyHz: 40_000,
      amplitude: 1.0,
      durationS: 0.005,
      sampleRateHz: 200_000,
    });
    const attOnly = simulateChannel(
      waveform,
      {
        noiseStd: 0,
        attenuation: 0.5,
        bitErrorProbability: 0,
        burstErrorProbability: 0,
        burstLengthBits: 0,
        burstAmplitude: 0,
        seed: 7,
      },
      100,
      1.0,
      "passband"
    );
    expect(attOnly.noisePower).toBe(0);
    expect(attOnly.snrDb).toBeNull();

    const expA = runStandaloneBerVsSnr({
      scheme: "OOK",
      snrMinDb: -4,
      snrMaxDb: 8,
      snrStepDb: 4,
      bitRateBps: 2_000,
      sampleRateHz: 200_000,
      numBits: 60,
      repetitions: 2,
      seed: 42,
    });
    const expB = runStandaloneBerVsSnr({
      scheme: "OOK",
      snrMinDb: -4,
      snrMaxDb: 8,
      snrStepDb: 4,
      bitRateBps: 2_000,
      sampleRateHz: 200_000,
      numBits: 60,
      repetitions: 2,
      seed: 42,
    });
    expect(expA).toEqual(expB);
    expect(expA.points.length).toBe(4);

    const cmp = runStandaloneModulationComparison({
      numBits: 48,
      bitRateBps: 2_000,
      sampleRateHz: 200_000,
      targetSnrDb: 8,
      seed: 99,
    });
    expect(cmp.entries.map((e) => e.scheme)).toEqual(["OOK", "ASK", "FSK"]);
    expect(cmp.entries[0].transmissionDurationMs).toBeCloseTo(24);
  });

  it("supports configurable BER sample counts and all 5 standalone presets", async () => {
    const asyncExp = await runStandaloneBerVsSnrAsync({
      scheme: "OOK",
      snrMinDb: 0,
      snrMaxDb: 0,
      snrStepDb: 1,
      bitRateBps: 2_000,
      sampleRateHz: 200_000,
      numBits: 150,
      repetitions: 3,
      seed: 19,
    });
    expect(asyncExp.points[0].totalTransmittedBits).toBe(450);

    for (const preset of [
      "noise_vs_ber",
      "snr_vs_reliability",
      "modulation_comparison",
      "bitrate_vs_ber",
      "packet_size_vs_tx_time",
    ] as const) {
      const res = await runStandaloneExperimentPreset({
        name: `Test ${preset}`,
        preset,
        scheme: "OOK",
        snrMinDb: -4,
        snrMaxDb: 4,
        snrStepDb: 4,
        bitRateBps: 2_000,
        sampleRateHz: 200_000,
        numBits: 32,
        repetitions: 1,
        seed: 7,
        targetSnrDb: 8,
      });
      expect(res.dataOrigin).toBe("SIMULATED");
      expect(res.persisted).toBe(false);
    }

    await expect(
      runStandaloneExperimentPreset({
        name: "Distance",
        preset: "distance_vs_psr",
        scheme: "OOK",
        snrMinDb: 0,
        snrMaxDb: 4,
        snrStepDb: 4,
        bitRateBps: 2_000,
        sampleRateHz: 200_000,
        numBits: 32,
        repetitions: 1,
        seed: 7,
        targetSnrDb: 8,
      })
    ).rejects.toThrow(/calibrated acoustic propagation/i);
  });
});
