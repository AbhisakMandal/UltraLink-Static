import { describe, expect, it } from "vitest";
import golden from "../../shared/golden_vectors.json";
import { simulateChannel } from "../core/channel";
import { crc16CcittFalse } from "../core/crc";
import { demodulateOok } from "../core/demodulation";
import {
  bitsToBytes,
  bytesToBits,
  bytesToHex,
  decodeBytesUtf8,
  encodeTextUtf8,
} from "../core/encoding";
import { computeLinkMetrics, countBitErrors } from "../core/metrics";
import { modulateOok } from "../core/modulation";
import {
  decodePacket,
  decodeTextPacket,
  encodePacket,
  encodeTextPacket,
  MAX_PAYLOAD_BYTES,
} from "../core/packet";
import { receivePacketFromBits } from "../core/receiver";
import { runStandaloneSimulation } from "../core/simulation";

describe("UltraLink Phase 2 TypeScript Engine (Shared Golden Vectors)", () => {
  it("matches CRC-16/CCITT-FALSE mandatory and shared golden vectors", () => {
    expect(crc16CcittFalse(encodeTextUtf8("123456789"))).toBe(0x29b1);

    for (const vec of golden.crc16_ccitt_false) {
      const hex = crc16CcittFalse(encodeTextUtf8(vec.text))
        .toString(16)
        .toUpperCase()
        .padStart(4, "0");
      expect(hex).toBe(vec.crc_hex);
    }
  });

  it("matches UTF-8 encoding and MSB-first bit ordering golden vectors", () => {
    for (const vec of golden.encoding) {
      const encoded = encodeTextUtf8(vec.text);
      expect(bytesToHex(encoded)).toBe(vec.utf8_hex);
      expect(bytesToBits(encoded)).toEqual(vec.bits_msb);
      expect(bitsToBytes(vec.bits_msb)).toEqual(encoded);
      expect(decodeBytesUtf8(encoded)).toBe(vec.text);
    }
  });

  it("matches packet framing golden vectors and rejects corrupted/invalid frames", () => {
    for (const vec of golden.packets) {
      const pkt = encodeTextPacket(vec.message, vec.sequence);
      expect(bytesToHex(pkt.rawBytes)).toBe(vec.raw_hex);
      expect(pkt.crc.toString(16).toUpperCase().padStart(4, "0")).toBe(vec.crc_hex);

      const decoded = decodeTextPacket(pkt.rawBytes);
      expect(decoded.text).toBe(vec.message);
      expect(decoded.packet.sequenceNumber).toBe(vec.sequence);
    }

    // Max payload (1024 bytes)
    const maxPayload = new Uint8Array(MAX_PAYLOAD_BYTES).fill(0x55);
    const maxPkt = encodePacket(maxPayload, 255);
    expect(maxPkt.rawBytes.length).toBe(1035);
    expect(decodePacket(maxPkt.rawBytes).payload).toEqual(maxPayload);

    // Corrupted payload
    const valid = encodeTextPacket("Test", 1).rawBytes.slice();
    valid[9] ^= 0x01;
    expect(() => decodePacket(valid)).toThrow(/CRC-16/);

    // Invalid sync
    const badSync = encodeTextPacket("Test", 1).rawBytes.slice();
    badSync[4] = 0x00;
    expect(() => decodePacket(badSync)).toThrow(/sync word/i);

    // Incomplete
    expect(() => decodePacket(valid.slice(0, 5))).toThrow(/Incomplete packet/i);
  });

  it("matches OOK envelope golden vectors and handles noisy/seeded simulation", () => {
    for (const vec of golden.ook) {
      const mod = modulateOok(vec.bits, {
        samplesPerBit: vec.samples_per_bit,
        amplitude: vec.amplitude,
      });
      expect(mod.envelope).toEqual(vec.envelope);
      const demod = demodulateOok(mod.envelope, {
        samplesPerBit: vec.samples_per_bit,
        threshold: vec.amplitude * 0.5,
        uncertaintyMargin: 0.08,
      });
      expect(demod.bits).toEqual(vec.bits);
      expect(demod.incomplete).toBe(false);
    }

    const clean = runStandaloneSimulation({
      message: "UltraLink Ω",
      sequenceNumber: 2,
      bitRateBps: 100,
      samplesPerBit: 6,
      amplitude: 1.0,
      carrierFrequencyHz: 40_000,
      includeCarrier: true,
      threshold: 0.5,
      channel: {
        noiseStd: 0,
        attenuation: 1,
        bitErrorProbability: 0,
        burstErrorProbability: 0,
        burstLengthBits: 0,
        burstAmplitude: 0,
        seed: 42,
      },
    });
    expect(clean.reception.state).toBe("CRC_VALID");
    expect(clean.reception.decodedText).toBe("UltraLink Ω");
    expect(clean.metrics.bitErrorRate).toBe(0);

    // Reproducible seeded noise
    const env = modulateOok([1, 0, 1, 1, 0, 0, 1, 0], { samplesPerBit: 4 }).envelope;
    const chCfg = {
      noiseStd: 0.25,
      attenuation: 0.9,
      bitErrorProbability: 0.25,
      burstErrorProbability: 0.1,
      burstLengthBits: 2,
      burstAmplitude: 0.5,
      seed: 1337,
    };
    const r1 = simulateChannel(env, chCfg, 4, 1.0);
    const r2 = simulateChannel(env, chCfg, 4, 1.0);
    expect(r1.receivedSignal).toEqual(r2.receivedSignal);
    expect(r1.flippedBitIndices).toEqual(r2.flippedBitIndices);
  });

  it("matches shared metrics golden vectors and separates TX duration from latency", () => {
    const known = computeLinkMetrics({
      totalTransmittedBits: 100,
      totalReceivedBits: 100,
      erroneousBits: 5,
      totalTransmittedPackets: 10,
      successfulPackets: 8,
      failedPackets: 2,
      validPayloadBits: 160,
      bitRateBps: 50,
    });
    expect(known.bitErrorRate).toBe(golden.metrics.known_errors.bit_error_rate);
    expect(known.packetSuccessRate).toBe(golden.metrics.known_errors.packet_success_rate);
    expect(known.packetLossRate).toBe(golden.metrics.known_errors.packet_loss_rate);
    expect(known.payloadThroughputBps).toBe(golden.metrics.known_errors.payload_throughput_bps);
    expect(known.transmissionDurationMs).toBe(golden.metrics.known_errors.transmission_duration_ms);
    expect(known.latencyMs).toBeNull();

    const withPartialTs = computeLinkMetrics({
      totalTransmittedBits: 100,
      totalReceivedBits: 100,
      erroneousBits: 0,
      totalTransmittedPackets: 1,
      successfulPackets: 1,
      failedPackets: 0,
      validPayloadBits: 16,
      bitRateBps: 100,
      sendTimestampMs: 1000,
    });
    expect(withPartialTs.transmissionDurationMs).toBe(1000);
    expect(withPartialTs.latencyMs).toBeNull();

    const withTimestamps = computeLinkMetrics({
      totalTransmittedBits: 100,
      totalReceivedBits: 100,
      erroneousBits: 0,
      totalTransmittedPackets: 1,
      successfulPackets: 1,
      failedPackets: 0,
      validPayloadBits: 16,
      bitRateBps: 100,
      sendTimestampMs: 1000,
      receiveTimestampMs: 1025.5,
    });
    expect(withTimestamps.transmissionDurationMs).toBe(1000);
    expect(withTimestamps.latencyMs).toBeCloseTo(25.5);

    const withDelay = computeLinkMetrics({
      totalTransmittedBits: 100,
      totalReceivedBits: 100,
      erroneousBits: 0,
      totalTransmittedPackets: 1,
      successfulPackets: 1,
      failedPackets: 0,
      validPayloadBits: 16,
      bitRateBps: 50,
      simulatedDelayMs: 12.5,
    });
    expect(withDelay.transmissionDurationMs).toBe(2000);
    expect(withDelay.latencyMs).toBeCloseTo(12.5);

    const zero = computeLinkMetrics({
      totalTransmittedBits: 0,
      totalReceivedBits: 0,
      erroneousBits: 0,
      totalTransmittedPackets: 0,
      successfulPackets: 0,
      failedPackets: 0,
      validPayloadBits: 0,
    });
    expect(zero.bitErrorRate).toBeNull();
    expect(zero.packetSuccessRate).toBeNull();
    expect(zero.packetLossRate).toBeNull();
    expect(zero.payloadThroughputBps).toBeNull();
    expect(zero.transmissionDurationMs).toBeNull();
    expect(zero.latencyMs).toBeNull();
    expect(countBitErrors([1, 0, 1], [1, 1, 1])).toBe(1);

    const timeoutRes = receivePacketFromBits([0, 1, 0], true);
    expect(timeoutRes.state).toBe("TIMEOUT");
  });
});
