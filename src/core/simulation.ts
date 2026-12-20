/**
 * Unified simulation result type + standalone browser runner matching backend API shape.
 */

import { type ChannelConfig, simulateChannel } from "./channel";
import { demodulateOok } from "./demodulation";
import { bytesToBinaryString, bytesToBits, bytesToHex } from "./encoding";
import { computeLinkMetrics, countBitErrors, type LinkMetrics } from "./metrics";
import { modulateOok } from "./modulation";
import { encodeTextPacket, PREAMBLE_BYTES, SYNC_WORD_BYTES } from "./packet";
import { type ReceptionResult, receivePacketFromBits } from "./receiver";

export interface SimulationRunParams {
  message: string;
  sequenceNumber: number;
  bitRateBps: number;
  samplesPerBit: number;
  amplitude: number;
  carrierFrequencyHz: number;
  includeCarrier: boolean;
  threshold: number;
  simulatedDelayMs?: number | null;
  channel: ChannelConfig;
}

export interface SimulationRunOutput {
  dataOrigin: "SIMULATED";
  executionSource: "standalone_browser" | "backend_python";
  packet: {
    preambleHex: string;
    syncHex: string;
    lengthBytes: number;
    sequenceNumber: number;
    payloadHex: string;
    crcHex: string;
    totalBytes: number;
    totalBits: number;
    rawHex: string;
  };
  binaryGrouped: string;
  txBits: number[];
  rxBits: number[];
  snrDb: number | null;
  flippedBitIndices: number[];
  burstBitIndices: number[];
  receivedSignalStrength: number;
  uncertainIndices: number[];
  reception: ReceptionResult;
  metrics: LinkMetrics;
  timeS: number[];
  txEnvelope: number[];
  rxSignal: number[];
  waveformsTruncated: boolean;
  carrierWaveform: number[] | null;
  carrierPreviewBits: number | null;
}

const MAX_POINTS = 2048;

export function runStandaloneSimulation(params: SimulationRunParams): SimulationRunOutput {
  const packet = encodeTextPacket(params.message, params.sequenceNumber);
  const txBits = bytesToBits(packet.rawBytes);
  const mod = modulateOok(txBits, {
    bitRateBps: params.bitRateBps,
    samplesPerBit: params.samplesPerBit,
    amplitude: params.amplitude,
    carrierFrequencyHz: params.carrierFrequencyHz,
    includeCarrier: params.includeCarrier,
  });
  const ch = simulateChannel(mod.envelope, params.channel, params.samplesPerBit, params.amplitude);
  const demod = demodulateOok(ch.receivedSignal, {
    samplesPerBit: params.samplesPerBit,
    threshold: params.threshold,
    uncertaintyMargin: 0.08,
  });
  const rx = receivePacketFromBits(demod.bits);
  const errBits = countBitErrors(txBits, demod.bits);
  const succeeded = rx.state === "CRC_VALID";
  const validPayloadBits = succeeded && rx.lengthBytes !== null ? rx.lengthBytes * 8 : 0;

  const metrics = computeLinkMetrics({
    totalTransmittedBits: txBits.length,
    totalReceivedBits: demod.bits.length,
    erroneousBits: errBits,
    totalTransmittedPackets: 1,
    successfulPackets: succeeded ? 1 : 0,
    failedPackets: succeeded ? 0 : 1,
    validPayloadBits,
    bitRateBps: params.bitRateBps,
    simulatedDelayMs: params.simulatedDelayMs ?? null,
  });

  return {
    dataOrigin: "SIMULATED",
    executionSource: "standalone_browser",
    packet: {
      preambleHex: bytesToHex(PREAMBLE_BYTES),
      syncHex: bytesToHex(SYNC_WORD_BYTES),
      lengthBytes: packet.payload.length,
      sequenceNumber: packet.sequenceNumber,
      payloadHex: packet.payload.length > 0 ? bytesToHex(packet.payload) : "",
      crcHex: packet.crc.toString(16).toUpperCase().padStart(4, "0"),
      totalBytes: packet.rawBytes.length,
      totalBits: txBits.length,
      rawHex: bytesToHex(packet.rawBytes),
    },
    binaryGrouped: bytesToBinaryString(packet.rawBytes),
    txBits,
    rxBits: demod.bits,
    snrDb: ch.snrDb,
    flippedBitIndices: ch.flippedBitIndices,
    burstBitIndices: ch.burstBitIndices,
    receivedSignalStrength: demod.receivedSignalStrength,
    uncertainIndices: demod.uncertainIndices,
    reception: rx,
    metrics,
    timeS: mod.timeS.slice(0, MAX_POINTS),
    txEnvelope: mod.envelope.slice(0, MAX_POINTS),
    rxSignal: ch.receivedSignal.slice(0, MAX_POINTS),
    waveformsTruncated: ch.receivedSignal.length > MAX_POINTS,
    carrierWaveform: mod.carrierWaveform ? mod.carrierWaveform.slice(0, MAX_POINTS) : null,
    carrierPreviewBits: mod.carrierPreviewBits,
  };
}
