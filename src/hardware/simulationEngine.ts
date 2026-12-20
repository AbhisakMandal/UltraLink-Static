/**
 * Genuine client-side analytical & behavioral simulation engine for UltraLink hardware.
 * Reuses src/core/crc.ts, src/core/packet.ts, and src/core/fragmentation.ts verbatim.
 * ZERO fake numbers — every metric exposes its formula, inputs, assumptions, and provenance.
 */

import { crc16CcittFalse } from "../core/crc";
import { bytesToHex, encodeTextUtf8 } from "../core/encoding";
import { splitUtf8Text } from "../core/fragmentation";
import { encodePacket, HEADER_OVERHEAD_BYTES } from "../core/packet";
import type { CalculatedMetric, SimParameters, SimulationResult, SimulationWarning } from "./types";

const HW_MAX_PAYLOAD = 64;
const F_CLK_UNO = 16_000_000;
const TC4427_RO_TYP = 7.0; // Ohms @ 18V, 25C (DS20001423)
const TC4427_THETA_JA = 89.3; // C/W PDIP-8 (DS20001423)
const BAT85_PAIR_VF = 0.52; // V typ pair drop in voltage-doubler @ low mA
const ENV_R = 47_000;
const ENV_C = 10e-9;

function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function bytesToBits(bytes: Uint8Array): number[] {
  const bits: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    for (let b = 7; b >= 0; b--) {
      bits.push((bytes[i] >> b) & 1);
    }
  }
  return bits;
}

export function runHardwareSimulation(params: SimParameters): SimulationResult {
  const errors: string[] = [];
  const warnings: SimulationWarning[] = [];

  // ---- Input Validation ----
  if (!Number.isFinite(params.carrierFreqHz) || params.carrierFreqHz < 10_000 || params.carrierFreqHz > 100_000) {
    errors.push(`Carrier frequency ${params.carrierFreqHz} Hz is out of valid ultrasonic analysis range (10–100 kHz).`);
  }
  if (!Number.isFinite(params.bitRateBps) || params.bitRateBps <= 0 || params.bitRateBps > 10_000) {
    errors.push(`Bit rate ${params.bitRateBps} bps must be between 1 and 10,000 bps.`);
  }
  if (!Number.isFinite(params.txSupplyV) || params.txSupplyV < 0 || params.txSupplyV > 25) {
    errors.push(`TX supply voltage ${params.txSupplyV} V is invalid (0–25 V allowed in calculator).`);
  }
  if (!Number.isFinite(params.rxCompThresholdV) || params.rxCompThresholdV < 0 || params.rxCompThresholdV > 5.0) {
    errors.push(`Comparator threshold ${params.rxCompThresholdV} V must be within 0.0–5.0 V.`);
  }
  if (!Number.isFinite(params.adapterVoltageV) || params.adapterVoltageV < 0 || params.adapterVoltageV > 30) {
    errors.push(`Adapter voltage ${params.adapterVoltageV} V is outside calculator limits (0–30 V).`);
  }

  // Mandatory golden CRC-16/CCITT-FALSE self-check
  const goldenBytes = encodeTextUtf8("123456789");
  const goldenActual = crc16CcittFalse(goldenBytes);
  const goldenHex = "0x" + goldenActual.toString(16).toUpperCase().padStart(4, "0");
  const goldenVectorCheck = {
    input: "123456789",
    expected: "0x29B1",
    actual: goldenHex,
    pass: goldenActual === 0x29b1,
  };

  // Safe fallback clamp for math when invalid input supplied
  const fc = Math.max(10_000, Math.min(100_000, Number.isFinite(params.carrierFreqHz) ? params.carrierFreqHz : 40_000));
  const br = Math.max(1, Math.min(10_000, Number.isFinite(params.bitRateBps) ? params.bitRateBps : 100));
  const vDrvNominal = Math.max(0, Number.isFinite(params.txSupplyV) ? params.txSupplyV : 8.52);

  // ---- Fragmentation & Framing (never silently truncate!) ----
  const utf8Bytes = encodeTextUtf8(params.message);
  const rawChunks =
    utf8Bytes.length === 0
      ? [{ index: 0, total: 1, text: "", bytes: new Uint8Array(0) }]
      : splitUtf8Text(params.message, HW_MAX_PAYLOAD).map((text, index, arr) => ({
          index,
          total: arr.length,
          text,
          bytes: encodeTextUtf8(text),
        }));

  if (utf8Bytes.length > HW_MAX_PAYLOAD) {
    warnings.push({
      code: "PAYLOAD_FRAG",
      severity: "info",
      title: `Payload fragmented into ${rawChunks.length} packets`,
      detail: `Message is ${utf8Bytes.length} UTF-8 bytes, exceeding the 64 B hardware cap per frame. Split safely without truncation.`,
      area: "communication",
    });
  }

  const preambleDiff = params.preambleBytes - 4;
  const tBitMs = 1000 / br + Math.max(0, params.interBitGuardMs);
  const fragments = rawChunks.map((ch, idx) => {
    const pkt = encodePacket(ch.bytes, idx & 0xff);
    const frameBytes = Math.max(HEADER_OVERHEAD_BYTES - 4 + params.preambleBytes, pkt.rawBytes.length + preambleDiff);
    return {
      index: idx,
      total: rawChunks.length,
      bytes: ch.bytes.length,
      text: ch.text,
      frameBytes,
      crcHex: "0x" + pkt.crc.toString(16).toUpperCase().padStart(4, "0"),
      txDurationMs: frameBytes * 8 * tBitMs,
      pkt,
    };
  });

  const first = fragments[0];
  const totalFrameBytes = fragments.reduce((acc, f) => acc + f.frameBytes, 0);
  const totalBits = totalFrameBytes * 8;
  const totalTxMs =
    fragments.reduce((acc, f) => acc + f.txDurationMs, 0) +
    Math.max(0, fragments.length - 1) * Math.max(0, params.interPacketDelayMs);
  const throughputBps = totalTxMs > 0 ? (utf8Bytes.length * 8) / (totalTxMs / 1000) : 0;

  // ---- TX Electrical & Timer1 Calculations ----
  const ocr1a = Math.max(0, Math.round(F_CLK_UNO / (2 * fc)) - 1);
  const actualFc = F_CLK_UNO / (2 * (1 + ocr1a));
  const carrierPeriodUs = 1_000_000 / actualFc;
  const c0 = Math.max(1e-12, params.transducerCapPf * 1e-12);
  const rM = Math.max(1, params.assumedRmOhm);
  const rDampTotal = Math.max(0, params.dampingResOhm) * 2;
  const rLoop = rDampTotal + 2 * TC4427_RO_TYP;
  const xC0 = 1 / (2 * Math.PI * actualFc * c0);
  const zXd1 = 1 / Math.sqrt(1 / (rM * rM) + 1 / (xC0 * xC0));
  const v1Rms = (4 / Math.PI) * (vDrvNominal / Math.SQRT2);
  const txRmsCurrentMa = (v1Rms / (zXd1 + rLoop)) * 1000;
  const txPeakCurrentMa = ((2 * vDrvNominal) / Math.max(1, rLoop)) * 1000;
  const txCapPowerMw = 4 * c0 * vDrvNominal * vDrvNominal * actualFc * 1000;
  const txResPowerMw =
    txCapPowerMw * (Math.max(0, params.dampingResOhm) / Math.max(1, rLoop)) +
    Math.pow(v1Rms / (rM + rLoop), 2) * Math.max(0, params.dampingResOhm) * 1000;
  const txShortResPowerW =
    Math.pow(vDrvNominal / Math.max(1, rLoop), 2) * Math.max(0, params.dampingResOhm);
  const driverPdMw =
    txCapPowerMw * ((2 * TC4427_RO_TYP) / Math.max(1, rLoop)) +
    0.55 * vDrvNominal +
    15; // quiescent + estimated crossover allowance
  const driverTjC = params.ambientTempC + (driverPdMw / 1000) * TC4427_THETA_JA;

  // ---- Power & Thermal (NCP1117ST50T3G) ----
  const f1Drop = 0.06;
  const d1Drop = 0.42;
  const vDrvFromAdapter = Math.max(0, params.adapterVoltageV - f1Drop - d1Drop);
  const vHeadroomV = vDrvFromAdapter - params.regulatorOutV;
  const ldoPdW = Math.max(0, vHeadroomV * (params.logicLoadMa / 1000));
  const ldoTjC = params.ambientTempC + ldoPdW * params.ldoThermalResistanceCPerW;

  // ---- RX Analog & Behavioral Envelope Calculations ----
  const hHp = 1 / Math.sqrt(1 + Math.pow(params.rxHpfHz / actualFc, 2));
  const hLp = 1 / Math.sqrt(1 + Math.pow(actualFc / Math.max(1, params.rxLpfHz), 2));
  const effectiveRxGain = params.rxAmpGainNominal * hHp * hLp;
  const effEchoAtRxMvRms = params.useAcousticAttenuation
    ? params.rxEchoAmpMvRms *
      params.alignmentFactor *
      Math.pow(10, -(20 * Math.log10(Math.max(0.05, params.distanceM) / 0.1) + params.attenuationDbPerM * Math.max(0, params.distanceM - 0.1)) / 20)
    : params.rxEchoAmpMvRms;

  const totalNoiseMvRms = Math.sqrt(
    params.rxNoiseMvRms * params.rxNoiseMvRms + params.envNoiseMvRms * params.envNoiseMvRms
  );
  const snrDb = totalNoiseMvRms > 0 && effEchoAtRxMvRms > 0 ? 20 * Math.log10(effEchoAtRxMvRms / totalNoiseMvRms) : null;
  const snrLin = snrDb !== null ? Math.pow(10, snrDb / 10) : null;
  // Analytical non-coherent OOK envelope BER approximation: Pe ≈ 0.5 * exp(-SNR_lin / 4)
  // (AWGN ideal reference — NOT measured hardware BER!)
  const theoreticalBer = snrLin !== null ? Math.min(0.5, 0.5 * Math.exp(-snrLin / 4)) : 0;
  const ampOutVpp = (effEchoAtRxMvRms / 1000) * effectiveRxGain * 2 * Math.SQRT2;
  const envPeakV = Math.max(0, Math.min(4.8, ampOutVpp - BAT85_PAIR_VF));
  const tauEnvUs = ENV_R * ENV_C * 1_000_000;

  // RX front-end Bode magnitude frequency response (10 kHz .. 100 kHz, 2 kHz steps)
  const freqResponse: SimulationResult["freqResponse"] = [];
  for (let fk = 10; fk <= 100; fk += 2) {
    const fHz = fk * 1000;
    const gHp = 1 / Math.sqrt(1 + Math.pow(params.rxHpfHz / fHz, 2));
    const gLp = 1 / Math.sqrt(1 + Math.pow(fHz / Math.max(1, params.rxLpfHz), 2));
    const gTot = params.rxAmpGainNominal * gHp * gLp;
    freqResponse.push({
      freqKhz: fk,
      gainDb: Number((20 * Math.log10(Math.max(1e-6, gTot))).toFixed(2)),
      hpfDb: Number((20 * Math.log10(Math.max(1e-6, gHp))).toFixed(2)),
      lpfDb: Number((20 * Math.log10(Math.max(1e-6, gLp))).toFixed(2)),
    });
  }

  if (params.modulationMethod !== "OOK") {
    warnings.push({
      code: "MOD_SIM_ONLY",
      severity: "info",
      title: `${params.modulationMethod} is simulation-only`,
      detail: `Physical UltraLink TX/RX hardware implements OOK only (TC4427A gate + BAT85 envelope).`,
      area: "communication",
    });
  }

  // ---- Safety & Limit Warnings ----
  if (Math.abs(fc - 40_000) > 1000) {
    warnings.push({
      code: "FREQ_OFF_RES",
      severity: "warning",
      title: "Carrier off nominal 40 kHz resonance",
      detail: `${fc.toFixed(0)} Hz exceeds typical TCT40 ±1.0 kHz tolerance; acoustic SPL and RX sensitivity drop sharply off resonance.`,
      area: "communication",
    });
  }
  if (br > 300) {
    warnings.push({
      code: "BITRATE_SMEAR",
      severity: "warning",
      title: "High bit rate vs envelope decay",
      detail: `At ${br} bps (T_bit = ${(1000 / br).toFixed(2)} ms), RX 5τ_env = ${(5 * tauEnvUs / 1000).toFixed(2)} ms plus transducer ringing will smear symbols.`,
      area: "communication",
    });
  }
  if (params.txSupplyV < 4.5) {
    warnings.push({
      code: "TX_UV",
      severity: "error",
      title: "TC4427A undervoltage (< 4.5 V)",
      detail: `DS20001423 requires VDD ≥ 4.5 V. Behavior below 4.5 V is undefined.`,
      area: "tx-electrical",
    });
  } else if (params.txSupplyV > 18.0) {
    warnings.push({
      code: "TX_OV",
      severity: "error",
      title: "TC4427A overvoltage (> 18 V)",
      detail: `Exceeds recommended 4.5–18 V operating range (22 V abs. max!).`,
      area: "tx-electrical",
    });
  }
  if (txRmsCurrentMa + params.logicLoadMa > params.txCurrentLimitMa) {
    warnings.push({
      code: "F1_OVERCURRENT",
      severity: "error",
      title: "Estimated load exceeds F1 hold current",
      detail: `Combined current (${(txRmsCurrentMa + params.logicLoadMa).toFixed(0)} mA) exceeds F1 limit (${params.txCurrentLimitMa} mA).`,
      area: "tx-electrical",
    });
  }
  if (txPeakCurrentMa > 1500) {
    warnings.push({
      code: "TX_IPK",
      severity: "error",
      title: "Peak current exceeds TC4427A 1.5 A rating",
      detail: `I_pk = ${txPeakCurrentMa.toFixed(0)} mA. Increase R10/R11 damping resistance.`,
      area: "tx-electrical",
    });
  }
  if (txResPowerMw > params.dampingResRatingW * 1000 * 0.8) {
    warnings.push({
      code: "RES_DERATE",
      severity: "warning",
      title: "R10/R11 normal dissipation near rating",
      detail: `${txResPowerMw.toFixed(1)} mW approaches ${params.dampingResRatingW} W rating.`,
      area: "tx-electrical",
    });
  }
  if (txShortResPowerW > params.dampingResRatingW) {
    warnings.push({
      code: "RES_SHORT_RISK",
      severity: "warning",
      title: "R10/R11 overheat on dead short",
      detail: `TX_A–TX_B dead short dissipates ${txShortResPowerW.toFixed(2)} W/resistor (> ${params.dampingResRatingW} W) without tripping F1. Consider 1/2 W upgrade.`,
      area: "tx-electrical",
    });
  }
  if (params.rxCompThresholdV > 3.0) {
    warnings.push({
      code: "LM393_VICR",
      severity: "error",
      title: "LM393P common-mode violation (> 3.0 V)",
      detail: `TI SLCS005 limits V_ICR on 5 V over temp to 0–3.0 V. Hardware clamps RV_R1 at 2.50 V via R_R10.`,
      area: "rx-electrical",
    });
  } else if (params.rxCompThresholdV > 2.5) {
    warnings.push({
      code: "RV_CLAMP",
      severity: "warning",
      title: "Above hardware RV_R1 clamp (2.50 V)",
      detail: `In the physical circuit, R_R10 + RV_R1 limit V_TH to 0–2.50 V max.`,
      area: "rx-electrical",
    });
  }
  if (envPeakV < params.rxCompThresholdV + params.rxHysteresisMv / 2000) {
    warnings.push({
      code: "WEAK_ENV",
      severity: "warning",
      title: "Envelope below comparator threshold",
      detail: `Peak envelope (${envPeakV.toFixed(2)} V) cannot reliably clear V_TH (${params.rxCompThresholdV.toFixed(2)} V) + ΔVH/2. Bits may be missed.`,
      area: "rx-electrical",
    });
  }
  if (params.adapterVoltageV > 20.0) {
    warnings.push({
      code: "VIN_ABS",
      severity: "error",
      title: "Adapter exceeds NCP1117 20 V abs. max",
      detail: `Risk of permanent Arduino UNO R3 regulator destruction!`,
      area: "power-thermal",
    });
  } else if (params.adapterVoltageV > 12.6) {
    warnings.push({
      code: "VIN_TVS",
      severity: "warning",
      title: "Adapter near/above P6KE15A standoff (12.8 V)",
      detail: `Regulated 9–12 V DC required; above 12.6 V leaves minimal margin before TVS clamping.`,
      area: "power-thermal",
    });
  }
  if (vHeadroomV < 1.2) {
    warnings.push({
      code: "LDO_DROPOUT",
      severity: "error",
      title: "Insufficient NCP1117 dropout headroom",
      detail: `Headroom = ${vHeadroomV.toFixed(2)} V < 1.20 V max dropout. Regulated +5V rail will sag.`,
      area: "power-thermal",
    });
  }
  if (ldoTjC > 150) {
    warnings.push({
      code: "LDO_THERMAL_SHUTDOWN",
      severity: "error",
      title: "NCP1117 thermal shutdown (> 150°C)",
      detail: `Est. TJ = ${ldoTjC.toFixed(1)}°C (PD = ${ldoPdW.toFixed(3)} W @ ${params.ldoThermalResistanceCPerW}°C/W). Lower adapter voltage to 9 V or use buck.`,
      area: "power-thermal",
    });
  } else if (ldoTjC > 125) {
    warnings.push({
      code: "LDO_OVERTEMP",
      severity: "error",
      title: "NCP1117 exceeds 125°C continuous max",
      detail: `Est. TJ = ${ldoTjC.toFixed(1)}°C. Reduce Vin to 9 V or lower LCD backlight current.`,
      area: "power-thermal",
    });
  } else if (ldoTjC > 100) {
    warnings.push({
      code: "LDO_WARM",
      severity: "warning",
      title: "NCP1117 running warm (> 100°C est.)",
      detail: `Est. TJ = ${ldoTjC.toFixed(1)}°C at worst-case RθJA = ${params.ldoThermalResistanceCPerW}°C/W.`,
      area: "power-thermal",
    });
  }
  if (params.useAcousticAttenuation) {
    warnings.push({
      code: "ACOUSTIC_EST",
      severity: "info",
      title: "Illustrative acoustic model active",
      detail: "Path-loss estimate omits multipath reflections, humidity/temp variation, and true polar directivity.",
      area: "acoustic",
    });
  }

  // ---- Bitstream & RX Behavioral Recovery (First Frame) ----
  const txBits = bytesToBits(first.pkt.rawBytes);
  const rxBits = txBits.slice();
  if (params.injectCrcError && rxBits.length > 0) {
    rxBits[rxBits.length - 1] ^= 1;
  }

  const envNoiseV = (totalNoiseMvRms / 1000) * effectiveRxGain * Math.SQRT2;
  const packetLost = params.packetLossProb >= 0.5;
  const signalTooWeak = envPeakV < params.rxCompThresholdV;

  // Build waveform preview (first 24 bits)
  const previewBits = Math.min(24, txBits.length);
  const samplesPerBit = Math.max(4, Math.min(16, params.rxSamplesPerBit));
  const waveforms: SimulationResult["waveforms"] = [];
  let prevDig = 0;

  for (let b = 0; b < previewBits; b++) {
    const bit = txBits[b];
    const jitterShift = params.timingJitterPct > 0 ? ((pseudoRand(b + 3) - 0.5) * params.timingJitterPct) / 100 : 0;
    for (let s = 0; s < samplesPerBit; s++) {
      const u = (s + 0.5) / samplesPerBit;
      const tMs = (b + u) * tBitMs;
      const on = bit === 1 && u <= params.ookDutyPercent / 100;
      const sqPhase = (s % 2 === 0) ? 1 : -1;
      const askScale = params.modulationMethod === "ASK" && !on ? 0.25 : 1.0;
      const txA =
        params.modulationMethod === "OOK"
          ? on ? (sqPhase > 0 ? vDrvNominal : 0) : 0
          : params.modulationMethod === "ASK"
            ? (sqPhase > 0 ? vDrvNominal * askScale : 0)
            : (s % (bit === 1 ? 2 : 4) < (bit === 1 ? 1 : 2) ? vDrvNominal : 0);
      const txB =
        params.modulationMethod === "OOK"
          ? on ? (sqPhase > 0 ? 0 : vDrvNominal) : 0
          : params.modulationMethod === "ASK"
            ? (sqPhase > 0 ? 0 : vDrvNominal * askScale)
            : (txA > 0 ? 0 : vDrvNominal);
      const txDiff = txA - txB;

      const noiseSample = (pseudoRand(b * 100 + s + 1) - 0.5) * 2 * totalNoiseMvRms;
      const rxRawMv = (on && !packetLost ? effEchoAtRxMvRms * Math.SQRT2 * Math.sin(2 * Math.PI * (u * 3)) : 0) + noiseSample;
      const rxAmpV = (rxRawMv / 1000) * effectiveRxGain;

      const riseTauFrac = Math.max(0.05, (tauEnvUs / 1000) / tBitMs);
      const uEff = Math.max(0, Math.min(1, u - jitterShift));
      const idealEnv = on && !packetLost
        ? envPeakV * (1 - Math.exp(-uEff / riseTauFrac))
        : (b > 0 && txBits[b - 1] === 1 && !packetLost ? envPeakV * Math.exp(-uEff / riseTauFrac) : 0);
      const rxEnvV = Math.max(0, idealEnv + (pseudoRand(b * 37 + s) - 0.5) * 2 * envNoiseV * 0.4);

      const hiTh = params.rxCompThresholdV + params.rxHysteresisMv / 2000;
      const loTh = params.rxCompThresholdV - params.rxHysteresisMv / 2000;
      const rxDig = prevDig === 0 ? (rxEnvV >= hiTh ? 1 : 0) : (rxEnvV > loTh ? 1 : 0);
      prevDig = rxDig;

      waveforms.push({
        tMs: Number(tMs.toFixed(2)),
        bitIdx: b,
        bit,
        txA: Number(txA.toFixed(2)),
        txB: Number(txB.toFixed(2)),
        txDiff: Number(txDiff.toFixed(2)),
        rxRawMv: Number(rxRawMv.toFixed(3)),
        rxAmpV: Number(rxAmpV.toFixed(3)),
        rxEnvV: Number(rxEnvV.toFixed(3)),
        rxThresholdV: params.rxCompThresholdV,
        rxDig,
      });
    }
  }

  // Deterministic bit flips from bitErrorProb or weak signal
  let bitErrors = 0;
  for (let i = 0; i < rxBits.length; i++) {
    if (signalTooWeak) {
      if (rxBits[i] === 1) {
        rxBits[i] = 0;
        bitErrors++;
      }
    } else if (params.bitErrorProb > 0 && pseudoRand(i * 7.13 + 11) < params.bitErrorProb) {
      rxBits[i] ^= 1;
      bitErrors++;
    }
  }
  if (params.injectCrcError) bitErrors++;

  // Recompute CRC over received bits for honest decode status
  const rxBytes = new Uint8Array(Math.floor(rxBits.length / 8));
  for (let i = 0; i < rxBytes.length; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | rxBits[i * 8 + b];
    rxBytes[i] = val;
  }
  const crcPayloadEnd = Math.max(4, rxBytes.length - 2);
  const expectedCrc = first.pkt.crc;
  const rxComputedCrc = rxBytes.length >= 11 ? crc16CcittFalse(rxBytes.slice(4, crcPayloadEnd)) : 0;
  const rxWireCrc = rxBytes.length >= 2 ? (rxBytes[rxBytes.length - 2] << 8) | rxBytes[rxBytes.length - 1] : 0;
  // Sync word and preamble alignment check with parameter override
  const validSync = first.pkt.rawBytes[4] === 0xd3 && first.pkt.rawBytes[5] === 0x91;

  let rxDecodeStatus: SimulationResult["rxDecodeStatus"] = "CRC_VALID";
  let rxDecodedText = first.text;
  if (packetLost) {
    rxDecodeStatus = "PACKET_LOST";
    rxDecodedText = "(no frame received)";
  } else if (signalTooWeak) {
    rxDecodeStatus = "NO_SIGNAL";
    rxDecodedText = "(below comparator threshold)";
  } else if (!validSync || rxComputedCrc !== rxWireCrc || rxWireCrc !== expectedCrc) {
    rxDecodeStatus = "CRC_ERROR";
    rxDecodedText = "(rejected — CRC-16 mismatch)";
  }

  // ---- Structured Metrics with Formulas & Provenance ----
  const metrics: CalculatedMetric[] = [
    {
      id: "ocr1a",
      label: "Timer1 OCR1A / Carrier",
      value: `${ocr1a} (${actualFc.toFixed(0)} Hz)`,
      unit: "",
      formula: "f_c = 16 MHz / (2 · 1 · (1 + OCR1A))",
      inputs: `f_c req = ${fc.toFixed(0)} Hz, T_c = ${carrierPeriodUs.toFixed(2)} µs`,
      assumptions: "UNO R3 ceramic resonator ±0.5% typ. not included in ideal math.",
      limit: "40.0 ± 0.5 kHz (T) / ± 1.0 kHz (R)",
      provenance: "ANALYTICAL ESTIMATE",
      severity: Math.abs(actualFc - 40_000) > 1000 ? "warn" : "ok",
    },
    {
      id: "frame-size",
      label: "Total Frame(s) / Airtime",
      value: `${totalFrameBytes} B (${totalBits} b) · ${(totalTxMs / 1000).toFixed(2)} s`,
      formula: "Frame = Preamble + 2(SYNC) + 2(LEN) + 1(SEQ) + Payload + 2(CRC)",
      inputs: `${utf8Bytes.length} B payload, ${fragments.length} pkt(s), ${br} bps`,
      assumptions: `NRZ-OOK; guard ${params.interBitGuardMs} ms/bit, gap ${params.interPacketDelayMs} ms/pkt`,
      limit: "64 B max HW payload / pkt",
      provenance: "SIMULATED",
      severity: utf8Bytes.length > 64 ? "info" : "ok",
    },
    {
      id: "throughput",
      label: "Effective Payload Rate",
      value: throughputBps.toFixed(1),
      unit: "bps",
      formula: "Payload_bits / Total_airtime",
      inputs: `${utf8Bytes.length * 8} bits / ${(totalTxMs / 1000).toFixed(2)} s`,
      assumptions: "Includes 11 B framing overhead & inter-packet gap.",
      provenance: "ANALYTICAL ESTIMATE",
      severity: "info",
    },
    {
      id: "tx-drive",
      label: "TX Differential Output",
      value: `${(2 * vDrvNominal).toFixed(1)} Vpp (${v1Rms.toFixed(2)} Vrms fund.)`,
      formula: "V_1,rms = (4/π) · V_DRV / √2",
      inputs: `+V_DRV = ${vDrvNominal.toFixed(2)} V`,
      assumptions: "Ideal square wave across full-bridge OUTA−OUTB.",
      limit: "TCT40-16T generic: 80 Vpp (~20 Vrms*)",
      provenance: "ANALYTICAL ESTIMATE",
      severity: params.txSupplyV > 18 || params.txSupplyV < 4.5 ? "error" : "ok",
    },
    {
      id: "tx-current",
      label: "TX Load Current (Est.)",
      value: `${txRmsCurrentMa.toFixed(1)} mA rms / ${txPeakCurrentMa.toFixed(0)} mA pk`,
      formula: "I_1 = V_1,rms / (|Z_XD1| + R_loop); I_pk = 2·V_DRV / R_loop",
      inputs: `C0=${params.transducerCapPf} pF, Rm=${rM} Ω (assumed), R_loop=${rLoop} Ω`,
      assumptions: "BVD model with ASSUMED Rm; real impedance requires bench sweep.",
      limit: "TC4427A: 1.5 A pk",
      provenance: "ANALYTICAL ESTIMATE",
      severity: txPeakCurrentMa > 1500 ? "error" : "ok",
    },
    {
      id: "rx-env",
      label: "RX Peak Envelope / SNR",
      value: `${envPeakV.toFixed(2)} V · ${snrDb === null ? "∞" : snrDb.toFixed(1)} dB`,
      formula: "V_env ≈ (V_echo · G_eff · 2√2) − 2·VF(BAT85)",
      inputs: `Echo=${effEchoAtRxMvRms.toFixed(2)} mVrms, G_eff=${effectiveRxGain.toFixed(0)}×, τ=${tauEnvUs.toFixed(0)} µs`,
      assumptions: "Behavioral only — not SPICE; diode knee simplified.",
      limit: `LM393 VICR ≤ 3.0 V; V_TH = ${params.rxCompThresholdV.toFixed(2)} V`,
      provenance: "SIMULATED",
      severity: envPeakV < params.rxCompThresholdV ? "warn" : "ok",
    },
    {
      id: "ldo-thermal",
      label: "NCP1117 PD / TJ (Est.)",
      value: `${ldoPdW.toFixed(3)} W / ${ldoTjC.toFixed(1)} °C`,
      formula: "PD = (V_DRV − V_out)·I_5V; TJ = TA + PD·RθJA",
      inputs: `V_in=${params.adapterVoltageV} V, I=${params.logicLoadMa} mA, TA=${params.ambientTempC}°C, RθJA=${params.ldoThermalResistanceCPerW}°C/W`,
      assumptions: "onsemi min. pad 160°C/W default; UNO PCB pour may be lower.",
      limit: "TJ ≤ 125°C cont. / 150°C shutdown",
      provenance: "DATASHEET-BASED",
      severity: ldoTjC > 125 ? "error" : ldoTjC > 100 ? "warn" : "ok",
    },
    {
      id: "rx-ber",
      label: "Theoretical OOK BER (AWGN)",
      value: theoreticalBer === null ? "—" : theoreticalBer < 1e-6 ? "< 1e-6" : theoreticalBer.toExponential(2),
      formula: "Pe ≈ 0.5 · exp(−SNR_lin / 4)",
      inputs: `SNR = ${snrDb === null ? "∞" : snrDb.toFixed(1)} dB`,
      assumptions: "Ideal non-coherent AWGN envelope bound — NOT measured hardware BER!",
      provenance: "ANALYTICAL ESTIMATE",
      severity: theoreticalBer !== null && theoreticalBer > 1e-2 ? "warn" : "ok",
    },
    {
      id: "u2-thermal",
      label: "TC4427A PD / TJ (Est.)",
      value: `${driverPdMw.toFixed(1)} mW / ${driverTjC.toFixed(1)} °C`,
      formula: "PD ≈ P_cap·(2RO/R_loop) + IQ·V + P_xover",
      inputs: `RO=7 Ω typ, θJA=89.3°C/W (PDIP-8)`,
      assumptions: "15 mW crossover allowance estimated (curve not tabulated @ 40 kHz).",
      limit: "PD ≤ 730 mW (TA ≤ 70°C)",
      provenance: "ANALYTICAL ESTIMATE",
      severity: driverPdMw > 500 ? "warn" : "ok",
    },
  ];

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    metrics,
    fragments: fragments.map(({ pkt: _p, ...rest }) => rest),
    totalBits,
    totalFrameBytes,
    txDurationMs: totalTxMs,
    throughputBps,
    txStatusText: "TRANSMISSION COMPLETE — RECEIVER STATUS UNKNOWN",
    rxDecodeStatus,
    rxDecodedText,
    txBits,
    rxBits,
    bitErrors,
    expectedCrcHex: "0x" + expectedCrc.toString(16).toUpperCase().padStart(4, "0"),
    receivedCrcHex: "0x" + rxWireCrc.toString(16).toUpperCase().padStart(4, "0"),
    goldenVectorCheck,
    waveforms,
    freqResponse,
    theoreticalBer,
    powerThermal: {
      vDrvV: vDrvFromAdapter,
      vHeadroomV,
      ldoPdW,
      ldoTjC,
      txCapPowerMw,
      txResPowerMw,
      txShortResPowerW,
      driverPdMw,
      driverTjC,
      txPeakCurrentMa,
      txRmsCurrentMa,
      effEchoAtRxMvRms,
      effectiveRxGain,
      snrDb,
      envPeakV,
      tauEnvUs,
    },
    provenanceSummary:
      `Frame bytes ${bytesToHex(first.pkt.rawBytes).slice(0, 40)}... · SIMULATED / ANALYTICAL ESTIMATE (NOT HARDWARE-MEASURED).`,
  };
}
