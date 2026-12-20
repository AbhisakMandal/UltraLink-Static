/**
 * Shared TypeScript types for UltraLink Hardware Design & Interactive Simulation.
 */

export type EngineeringStatus =
  | "APPROVED FOR SIMULATION"
  | "APPROVED FOR LOW-VOLTAGE BENCH TEST"
  | "NOT APPROVED FOR POWER-UP"
  | "REQUIRES DATASHEET CONFIRMATION"
  | "REQUIRES PHYSICAL MEASUREMENT";

export type ProvenanceTag =
  | "SIMULATED"
  | "ANALYTICAL ESTIMATE"
  | "DATASHEET-BASED"
  | "USER-DEFINED"
  | "HARDWARE-MEASURED"
  | "NOT AVAILABLE";

export type FeasibilityStatus =
  | "FULLY ADJUSTABLE"
  | "ADJUSTABLE WITH LIMITATIONS"
  | "FIXED BY HARDWARE"
  | "NOT SIMULATABLE IN THIS ENVIRONMENT"
  | "REQUIRES PHYSICAL MEASUREMENT";

export type ParameterCategory =
  | "communication"
  | "tx-electrical"
  | "rx-electrical"
  | "acoustic"
  | "power-thermal";

export type SimulationMode =
  | "digital"
  | "tx-signal"
  | "rx-detection"
  | "full-link"
  | "power-thermal";

export interface ComponentHotspot {
  refDes: string;
  name: string;
  partNumber: string;
  category: "MCU" | "Display" | "Input" | "Driver" | "Transducer" | "Analog" | "Power" | "Passive";
  /** Percentage position (0-100) on the schematic SVG for clickable overlay pin */
  xPct: number;
  yPct: number;
  functionSummary: string;
  pinout: string[];
  specs: Array<{ label: string; value: string; status: "VERIFIED FROM DATASHEET" | "CALCULATED" | "PROPOSED" | "ASSUMED" | "REQUIRES PHYSICAL CONFIRMATION" }>;
  datasheetRef: string;
  assumptions: string;
  verificationStatus: EngineeringStatus;
  notes: string;
}

export interface CircuitDefinition {
  id: "tx" | "rx" | "system";
  title: string;
  subtitle: string;
  revision: string;
  svgPath: string;
  pngPath: string;
  legacySvgPath?: string;
  legacyPngPath?: string;
  aspectRatio: string;
  overallStatuses: EngineeringStatus[];
  summary: string;
  sections: Array<{ code: string; heading: string; bullets: string[] }>;
  components: ComponentHotspot[];
}

export type ParameterBasisTag =
  | "DATASHEET-BASED"
  | "CALCULATED"
  | "ASSUMED"
  | "USER-DEFINED"
  | "FIXED BY HARDWARE";

export interface ParameterMeta {
  key: keyof SimParameters;
  category: ParameterCategory;
  label: string;
  unit: string;
  defaultValue: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  type: "number" | "slider" | "text" | "boolean" | "select";
  options?: string[];
  basis: ParameterBasisTag;
  feasibility: FeasibilityStatus;
  effect: string;
  limitationReason: string;
  futureSupport?: string;
}

export interface SimParameters {
  // A. Communication
  message: string;
  modulationMethod: "OOK" | "ASK" | "FSK";
  carrierFreqHz: number;
  bitRateBps: number;
  preambleBytes: number;
  syncWordHex: string;
  injectCrcError: boolean;
  interBitGuardMs: number;
  interPacketDelayMs: number;
  ookDutyPercent: number;

  // B. TX Electrical
  txSupplyV: number;
  txCurrentLimitMa: number;
  dampingResOhm: number;
  dampingResRatingW: number;
  transducerCapPf: number;
  assumedRmOhm: number;
  supplyRippleMv: number;

  // C. RX Electrical
  rxEchoAmpMvRms: number;
  rxAmpGainNominal: number;
  rxInputCouplingNf: number;
  rxBiasV: number;
  rxHpfHz: number;
  rxLpfHz: number;
  rxCompThresholdV: number;
  rxHysteresisMv: number;
  rxPullUpOhm: number;
  rxNoiseMvRms: number;
  rxSamplesPerBit: number;

  // D. Acoustic Channel
  distanceM: number;
  attenuationDbPerM: number;
  envNoiseMvRms: number;
  alignmentFactor: number;
  bitErrorProb: number;
  packetLossProb: number;
  timingJitterPct: number;
  useAcousticAttenuation: boolean;

  // E. Power & Thermal
  adapterVoltageV: number;
  logicLoadMa: number;
  regulatorOutV: number;
  ambientTempC: number;
  ldoThermalResistanceCPerW: number;
}

export interface CalculatedMetric {
  id: string;
  label: string;
  value: string;
  unit?: string;
  formula: string;
  inputs: string;
  assumptions: string;
  limit?: string;
  provenance: ProvenanceTag;
  severity: "ok" | "warn" | "error" | "info";
}

export interface SimulationWarning {
  code: string;
  severity: "warning" | "error" | "info";
  title: string;
  detail: string;
  area: ParameterCategory;
}

export interface SimulationResult {
  valid: boolean;
  errors: string[];
  warnings: SimulationWarning[];
  metrics: CalculatedMetric[];
  fragments: Array<{ index: number; total: number; bytes: number; text: string; frameBytes: number; crcHex: string; txDurationMs: number }>;
  totalBits: number;
  totalFrameBytes: number;
  txDurationMs: number;
  throughputBps: number;
  txStatusText: string;
  rxDecodeStatus: "CRC_VALID" | "CRC_ERROR" | "PACKET_LOST" | "INVALID_FRAME" | "NO_SIGNAL";
  rxDecodedText: string;
  txBits: number[];
  rxBits: number[];
  bitErrors: number;
  expectedCrcHex: string;
  receivedCrcHex: string;
  goldenVectorCheck: { input: string; expected: string; actual: string; pass: boolean };
  waveforms: Array<{
    tMs: number;
    bitIdx: number;
    bit: number;
    txA: number;
    txB: number;
    txDiff: number;
    rxRawMv: number;
    rxAmpV: number;
    rxEnvV: number;
    rxThresholdV: number;
    rxDig: number;
  }>;
  freqResponse: Array<{
    freqKhz: number;
    gainDb: number;
    hpfDb: number;
    lpfDb: number;
  }>;
  theoreticalBer: number | null;
  powerThermal: {
    vDrvV: number;
    vHeadroomV: number;
    ldoPdW: number;
    ldoTjC: number;
    txCapPowerMw: number;
    txResPowerMw: number;
    txShortResPowerW: number;
    driverPdMw: number;
    driverTjC: number;
    txPeakCurrentMa: number;
    txRmsCurrentMa: number;
    effEchoAtRxMvRms: number;
    effectiveRxGain: number;
    snrDb: number | null;
    envPeakV: number;
    tauEnvUs: number;
  };
  provenanceSummary: string;
}

export interface SimulationPreset {
  id: string;
  name: string;
  description: string;
  overrides: Partial<SimParameters>;
}
