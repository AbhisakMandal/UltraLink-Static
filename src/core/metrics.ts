/**
 * Zero-denominator safe BER, packet rate, throughput, duration, and latency metrics.
 * Mirrors backend/analytics/metrics.py exactly.
 *
 * Important distinction:
 * - transmissionDurationMs = (totalTransmittedBits / bitRateBps) * 1000
 * - latencyMs is ONLY populated when both sendTimestampMs & receiveTimestampMs are
 *   provided OR an explicit simulatedDelayMs is configured. Otherwise null.
 */

export interface LinkMetrics {
  totalTransmittedBits: number;
  totalReceivedBits: number;
  erroneousBits: number;
  bitErrorRate: number | null;
  totalTransmittedPackets: number;
  successfulPackets: number;
  failedPackets: number;
  packetSuccessRate: number | null;
  packetLossRate: number | null;
  payloadThroughputBps: number | null;
  transmissionDurationMs: number | null;
  latencyMs: number | null;
  dataOrigin: "SIMULATED";
}

export function calculateTransmissionDurationMs(
  totalTransmittedBits: number,
  bitRateBps: number | null | undefined
): number | null {
  if (totalTransmittedBits < 0) {
    throw new Error(`totalTransmittedBits must be >= 0, got ${totalTransmittedBits}.`);
  }
  if (bitRateBps === null || bitRateBps === undefined) {
    return null;
  }
  if (bitRateBps <= 0) {
    throw new Error(`bitRateBps must be > 0, got ${bitRateBps}.`);
  }
  return (totalTransmittedBits / bitRateBps) * 1000;
}

export function calculateLatencyMs(input: {
  sendTimestampMs?: number | null;
  receiveTimestampMs?: number | null;
  simulatedDelayMs?: number | null;
}): number | null {
  const { sendTimestampMs, receiveTimestampMs, simulatedDelayMs } = input;
  if (
    sendTimestampMs !== null &&
    sendTimestampMs !== undefined &&
    receiveTimestampMs !== null &&
    receiveTimestampMs !== undefined
  ) {
    if (receiveTimestampMs < sendTimestampMs) {
      throw new Error(
        `receiveTimestampMs (${receiveTimestampMs}) cannot precede sendTimestampMs (${sendTimestampMs}).`
      );
    }
    return receiveTimestampMs - sendTimestampMs;
  }

  if (simulatedDelayMs !== null && simulatedDelayMs !== undefined) {
    if (simulatedDelayMs < 0) {
      throw new Error(`simulatedDelayMs must be >= 0, got ${simulatedDelayMs}.`);
    }
    return simulatedDelayMs;
  }

  return null;
}

export function countBitErrors(txBits: number[], rxBits: number[]): number {
  const overlap = Math.min(txBits.length, rxBits.length);
  let errors = 0;
  for (let i = 0; i < overlap; i++) {
    if (txBits[i] !== rxBits[i]) errors++;
  }
  return errors + Math.abs(txBits.length - rxBits.length);
}

export function computeLinkMetrics(input: {
  totalTransmittedBits: number;
  totalReceivedBits: number;
  erroneousBits: number;
  totalTransmittedPackets: number;
  successfulPackets: number;
  failedPackets: number;
  validPayloadBits: number;
  bitRateBps?: number | null;
  sendTimestampMs?: number | null;
  receiveTimestampMs?: number | null;
  simulatedDelayMs?: number | null;
}): LinkMetrics {
  const transmissionDurationMs = calculateTransmissionDurationMs(
    input.totalTransmittedBits,
    input.bitRateBps
  );
  const txDurationS = transmissionDurationMs !== null ? transmissionDurationMs / 1000 : 0;
  const latencyMs = calculateLatencyMs({
    sendTimestampMs: input.sendTimestampMs,
    receiveTimestampMs: input.receiveTimestampMs,
    simulatedDelayMs: input.simulatedDelayMs,
  });

  return {
    totalTransmittedBits: input.totalTransmittedBits,
    totalReceivedBits: input.totalReceivedBits,
    erroneousBits: input.erroneousBits,
    bitErrorRate:
      input.totalTransmittedBits > 0 ? input.erroneousBits / input.totalTransmittedBits : null,
    totalTransmittedPackets: input.totalTransmittedPackets,
    successfulPackets: input.successfulPackets,
    failedPackets: input.failedPackets,
    packetSuccessRate:
      input.totalTransmittedPackets > 0
        ? input.successfulPackets / input.totalTransmittedPackets
        : null,
    packetLossRate:
      input.totalTransmittedPackets > 0
        ? input.failedPackets / input.totalTransmittedPackets
        : null,
    payloadThroughputBps: txDurationS > 0 ? input.validPayloadBits / txDurationS : null,
    transmissionDurationMs,
    latencyMs,
    dataOrigin: "SIMULATED",
  };
}
