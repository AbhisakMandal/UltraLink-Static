import { describe, expect, it } from "vitest";
import { DEFAULT_SIM_PARAMS, SIMULATION_PRESETS } from "../hardware/parameterCatalog";
import { runHardwareSimulation } from "../hardware/simulationEngine";

describe("UltraLink Hardware Simulation Engine", () => {
  it("passes mandatory CRC-16/CCITT-FALSE golden test vector 123456789 -> 0x29B1", () => {
    const res = runHardwareSimulation(DEFAULT_SIM_PARAMS);
    expect(res.goldenVectorCheck.input).toBe("123456789");
    expect(res.goldenVectorCheck.expected).toBe("0x29B1");
    expect(res.goldenVectorCheck.actual).toBe("0x29B1");
    expect(res.goldenVectorCheck.pass).toBe(true);
    expect(res.valid).toBe(true);
    expect(res.txStatusText).toContain("RECEIVER STATUS UNKNOWN");
  });

  it("handles empty message, 1-char message, exact 64 B payload, and >64 B fragmentation without truncation", () => {
    const empty = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, message: "" });
    expect(empty.fragments).toHaveLength(1);
    expect(empty.fragments[0].bytes).toBe(0);
    expect(empty.fragments[0].frameBytes).toBe(11);

    const one = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, message: "X" });
    expect(one.fragments).toHaveLength(1);
    expect(one.fragments[0].bytes).toBe(1);
    expect(one.fragments[0].frameBytes).toBe(12);
    expect(one.rxDecodeStatus).toBe("CRC_VALID");
    expect(one.rxDecodedText).toBe("X");

    const exact64 = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, message: "A".repeat(64) });
    expect(exact64.fragments).toHaveLength(1);
    expect(exact64.fragments[0].bytes).toBe(64);
    expect(exact64.fragments[0].frameBytes).toBe(75);
    expect(exact64.txDurationMs).toBeCloseTo(6000, 1);

    const over64 = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, message: "B".repeat(130) });
    expect(over64.fragments).toHaveLength(3);
    expect(over64.fragments.map((f) => f.bytes)).toEqual([64, 64, 2]);
    expect(over64.warnings.some((w) => w.code === "PAYLOAD_FRAG")).toBe(true);
  });

  it("detects CRC errors, weak signal, noise, and packet loss honestly", () => {
    const crcBad = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, injectCrcError: true });
    expect(crcBad.rxDecodeStatus).toBe("CRC_ERROR");
    expect(crcBad.txStatusText).toContain("UNKNOWN");

    const lost = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, packetLossProb: 0.9 });
    expect(lost.rxDecodeStatus).toBe("PACKET_LOST");

    const weak = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, rxEchoAmpMvRms: 0.3, rxCompThresholdV: 0.8 });
    expect(weak.rxDecodeStatus).toBe("NO_SIGNAL");
    expect(weak.warnings.some((w) => w.code === "WEAK_ENV")).toBe(true);

    const noisy = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, rxNoiseMvRms: 1.5, envNoiseMvRms: 1.5, bitErrorProb: 0.05 });
    expect(noisy.powerThermal.snrDb).not.toBeNull();
    expect(noisy.powerThermal.snrDb!).toBeLessThan(10);
  });

  it("flags invalid carrier frequency, out-of-range voltage, excessive current, LDO thermal limits, and invalid LM393 threshold", () => {
    const badCarrier = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, carrierFreqHz: 5000 });
    expect(badCarrier.valid).toBe(false);
    expect(badCarrier.errors.length).toBeGreaterThan(0);

    const overV = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, txSupplyV: 20, dampingResOhm: 0 });
    expect(overV.warnings.some((w) => w.code === "TX_OV")).toBe(true);
    expect(overV.warnings.some((w) => w.code === "TX_IPK")).toBe(true);

    const overI = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, logicLoadMa: 600 });
    expect(overI.warnings.some((w) => w.code === "F1_OVERCURRENT")).toBe(true);

    const thermalFail = runHardwareSimulation({
      ...DEFAULT_SIM_PARAMS,
      adapterVoltageV: 12.0,
      logicLoadMa: 105,
      ambientTempC: 40,
      ldoThermalResistanceCPerW: 160,
    });
    expect(thermalFail.powerThermal.ldoTjC).toBeGreaterThan(145);
    expect(thermalFail.warnings.some((w) => w.code === "LDO_OVERTEMP" || w.code === "LDO_THERMAL_SHUTDOWN")).toBe(true);

    const badThresh = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, rxCompThresholdV: 3.3 });
    expect(badThresh.warnings.some((w) => w.code === "LM393_VICR")).toBe(true);
  });

  it("evaluates every simulation preset cleanly", () => {
    for (const preset of SIMULATION_PRESETS) {
      const res = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, ...preset.overrides });
      expect(res.goldenVectorCheck.pass).toBe(true);
      expect(res.metrics.length).toBeGreaterThanOrEqual(8);
      expect(res.waveforms.length).toBeGreaterThan(0);
      expect(res.freqResponse.length).toBeGreaterThan(20);
      expect(res.theoreticalBer).not.toBeNull();
    }
  });

  it("handles ASK/FSK simulation-only modes and computes monotonic BPF response", () => {
    const ask = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, modulationMethod: "ASK" });
    expect(ask.warnings.some((w) => w.code === "MOD_SIM_ONLY")).toBe(true);

    const fsk = runHardwareSimulation({ ...DEFAULT_SIM_PARAMS, modulationMethod: "FSK" });
    expect(fsk.warnings.some((w) => w.code === "MOD_SIM_ONLY")).toBe(true);

    const pt40 = fsk.freqResponse.find((p) => p.freqKhz === 40);
    const pt10 = fsk.freqResponse.find((p) => p.freqKhz === 10);
    const pt100 = fsk.freqResponse.find((p) => p.freqKhz === 100);
    expect(pt40 && pt10 && pt100).toBeTruthy();
    expect(pt40!.gainDb).toBeGreaterThan(pt10!.gainDb);
    expect(pt40!.gainDb).toBeGreaterThan(pt100!.gainDb);
  });
});
