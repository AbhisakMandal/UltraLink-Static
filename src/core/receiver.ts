/**
 * Bit-stream receiver state machine mirroring backend/simulation/receiver.py.
 */

import { crc16CcittFalse } from "./crc";
import { bitsToBytes, bytesToBits, decodeBytesUtf8 } from "./encoding";
import { MAX_PAYLOAD_BYTES, PREAMBLE_BYTES, SYNC_WORD_BYTES } from "./packet";

const PREAMBLE_BITS = bytesToBits(PREAMBLE_BYTES);
const SYNC_BITS = bytesToBits(SYNC_WORD_BYTES);

export type ReceptionState =
  | "WAITING"
  | "PREAMBLE_DETECTED"
  | "SYNC_DETECTED"
  | "RECEIVING"
  | "CRC_VALID"
  | "CRC_ERROR"
  | "INVALID_PACKET"
  | "TIMEOUT";

export interface ReceptionResult {
  state: ReceptionState;
  stateHistory: ReceptionState[];
  preambleBitIndex: number | null;
  syncBitIndex: number | null;
  lengthBytes: number | null;
  sequenceNumber: number | null;
  decodedText: string | null;
  expectedCrcHex: string | null;
  receivedCrcHex: string | null;
  crcValid: boolean;
  errorMessage: string | null;
  timeout: boolean;
}

function findSubsequence(haystack: number[], needle: number[], start = 0): number | null {
  const limit = haystack.length - needle.length;
  for (let i = start; i <= limit; i++) {
    let matched = true;
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) {
        matched = false;
        break;
      }
    }
    if (matched) return i;
  }
  return null;
}

function toHex4(value: number): string {
  return value.toString(16).toUpperCase().padStart(4, "0");
}

export function receivePacketFromBits(bits: number[], timedOut = false): ReceptionResult {
  const history: ReceptionState[] = ["WAITING"];

  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== 0 && bits[i] !== 1) {
      history.push("INVALID_PACKET");
      return {
        state: "INVALID_PACKET",
        stateHistory: history,
        preambleBitIndex: null,
        syncBitIndex: null,
        lengthBytes: null,
        sequenceNumber: null,
        decodedText: null,
        expectedCrcHex: null,
        receivedCrcHex: null,
        crcValid: false,
        errorMessage: `Invalid bit symbol at index ${i}: ${String(bits[i])}.`,
        timeout: false,
      };
    }
  }

  const preambleIdx = findSubsequence(bits, PREAMBLE_BITS, 0);
  if (preambleIdx === null) {
    const finalState: ReceptionState = timedOut ? "TIMEOUT" : "WAITING";
    if (timedOut) history.push("TIMEOUT");
    return {
      state: finalState,
      stateHistory: history,
      preambleBitIndex: null,
      syncBitIndex: null,
      lengthBytes: null,
      sequenceNumber: null,
      decodedText: null,
      expectedCrcHex: null,
      receivedCrcHex: null,
      crcValid: false,
      errorMessage: timedOut
        ? "Timed out waiting for preamble 0x55555555."
        : "Preamble 0x55555555 not detected in received bit stream.",
      timeout: timedOut,
    };
  }

  history.push("PREAMBLE_DETECTED");
  const syncIdx = findSubsequence(bits, SYNC_BITS, preambleIdx + PREAMBLE_BITS.length);
  if (syncIdx === null) {
    const finalState: ReceptionState = timedOut ? "TIMEOUT" : "INVALID_PACKET";
    history.push(finalState);
    return {
      state: finalState,
      stateHistory: history,
      preambleBitIndex: preambleIdx,
      syncBitIndex: null,
      lengthBytes: null,
      sequenceNumber: null,
      decodedText: null,
      expectedCrcHex: null,
      receivedCrcHex: null,
      crcValid: false,
      errorMessage: timedOut
        ? "Timed out waiting for sync word 0xD391 after preamble."
        : "Sync word 0xD391 not found after preamble.",
      timeout: timedOut,
    };
  }

  history.push("SYNC_DETECTED", "RECEIVING");
  const headerStart = syncIdx + SYNC_BITS.length;
  if (bits.length < headerStart + 24) {
    const finalState: ReceptionState = timedOut ? "TIMEOUT" : "INVALID_PACKET";
    history.push(finalState);
    return {
      state: finalState,
      stateHistory: history,
      preambleBitIndex: preambleIdx,
      syncBitIndex: syncIdx,
      lengthBytes: null,
      sequenceNumber: null,
      decodedText: null,
      expectedCrcHex: null,
      receivedCrcHex: null,
      crcValid: false,
      errorMessage: "Incomplete packet: truncated LENGTH or SEQUENCE field.",
      timeout: timedOut,
    };
  }

  const lenBytes = bitsToBytes(bits.slice(headerStart, headerStart + 16));
  const payloadLength = (lenBytes[0] << 8) | lenBytes[1];
  const sequenceNumber = bitsToBytes(bits.slice(headerStart + 16, headerStart + 24))[0];

  if (payloadLength > MAX_PAYLOAD_BYTES) {
    history.push("INVALID_PACKET");
    return {
      state: "INVALID_PACKET",
      stateHistory: history,
      preambleBitIndex: preambleIdx,
      syncBitIndex: syncIdx,
      lengthBytes: payloadLength,
      sequenceNumber,
      decodedText: null,
      expectedCrcHex: null,
      receivedCrcHex: null,
      crcValid: false,
      errorMessage: `Invalid payload length ${payloadLength}: exceeds maximum ${MAX_PAYLOAD_BYTES} bytes.`,
      timeout: false,
    };
  }

  const payloadStart = headerStart + 24;
  const crcStart = payloadStart + payloadLength * 8;
  const packetEnd = crcStart + 16;

  if (bits.length < packetEnd) {
    const finalState: ReceptionState = timedOut ? "TIMEOUT" : "INVALID_PACKET";
    history.push(finalState);
    return {
      state: finalState,
      stateHistory: history,
      preambleBitIndex: preambleIdx,
      syncBitIndex: syncIdx,
      lengthBytes: payloadLength,
      sequenceNumber,
      decodedText: null,
      expectedCrcHex: null,
      receivedCrcHex: null,
      crcValid: false,
      errorMessage: `Incomplete packet: expected ${packetEnd - syncIdx} bits from SYNC to CRC end, got ${bits.length - syncIdx} bits.`,
      timeout: timedOut,
    };
  }

  const payloadBytes = bitsToBytes(bits.slice(payloadStart, crcStart));
  const crcBytes = bitsToBytes(bits.slice(crcStart, packetEnd));
  const receivedCrc = (crcBytes[0] << 8) | crcBytes[1];
  const crcInput = bitsToBytes(bits.slice(syncIdx, crcStart));
  const expectedCrc = crc16CcittFalse(crcInput);

  if (receivedCrc !== expectedCrc) {
    history.push("CRC_ERROR");
    return {
      state: "CRC_ERROR",
      stateHistory: history,
      preambleBitIndex: preambleIdx,
      syncBitIndex: syncIdx,
      lengthBytes: payloadLength,
      sequenceNumber,
      decodedText: null,
      expectedCrcHex: toHex4(expectedCrc),
      receivedCrcHex: toHex4(receivedCrc),
      crcValid: false,
      errorMessage: `CRC-16/CCITT-FALSE mismatch: expected 0x${toHex4(expectedCrc)}, got 0x${toHex4(receivedCrc)}.`,
      timeout: false,
    };
  }

  try {
    const decodedText = decodeBytesUtf8(payloadBytes);
    history.push("CRC_VALID");
    return {
      state: "CRC_VALID",
      stateHistory: history,
      preambleBitIndex: preambleIdx,
      syncBitIndex: syncIdx,
      lengthBytes: payloadLength,
      sequenceNumber,
      decodedText,
      expectedCrcHex: toHex4(expectedCrc),
      receivedCrcHex: toHex4(receivedCrc),
      crcValid: true,
      errorMessage: null,
      timeout: false,
    };
  } catch (err) {
    history.push("INVALID_PACKET");
    return {
      state: "INVALID_PACKET",
      stateHistory: history,
      preambleBitIndex: preambleIdx,
      syncBitIndex: syncIdx,
      lengthBytes: payloadLength,
      sequenceNumber,
      decodedText: null,
      expectedCrcHex: toHex4(expectedCrc),
      receivedCrcHex: toHex4(receivedCrc),
      crcValid: true,
      errorMessage: `Valid CRC, but UTF-8 decoding failed: ${err instanceof Error ? err.message : String(err)}`,
      timeout: false,
    };
  }
}
