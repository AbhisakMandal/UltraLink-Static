/**
 * UltraLink Phase 2 binary packet framing matching backend/core/packet.py exactly.
 * Frame: PREAMBLE(4B: 55 55 55 55) | SYNC(2B: D3 91) | LENGTH(2B BE) | SEQUENCE(1B) | PAYLOAD(0..1024B) | CRC(2B BE)
 * CRC covers SYNC + LENGTH + SEQUENCE + PAYLOAD.
 */

import { crc16CcittFalse } from "./crc";
import { bytesToHex, decodeBytesUtf8, encodeTextUtf8 } from "./encoding";

export const PREAMBLE_BYTES = new Uint8Array([0x55, 0x55, 0x55, 0x55]);
export const SYNC_WORD_BYTES = new Uint8Array([0xd3, 0x91]);
export const HEADER_OVERHEAD_BYTES = 11;
export const MAX_PAYLOAD_BYTES = 1024;
export const MAX_SEQUENCE_NUMBER = 255;

export type PacketErrorCode =
  | "INVALID_LENGTH"
  | "INVALID_SEQUENCE"
  | "INVALID_PREAMBLE"
  | "INVALID_SYNC"
  | "INCOMPLETE_PACKET"
  | "CRC_ERROR"
  | "INVALID_UTF8"
  | "INVALID_PACKET";

export class PacketError extends Error {
  public readonly code: PacketErrorCode;

  constructor(message: string, code: PacketErrorCode = "INVALID_PACKET") {
    super(message);
    this.name = "PacketError";
    this.code = code;
  }
}

export interface Packet {
  sequenceNumber: number;
  payload: Uint8Array;
  crc: number;
  preamble: Uint8Array;
  sync: Uint8Array;
  rawBytes: Uint8Array;
}

export function encodePacket(payload: Uint8Array, sequenceNumber = 0): Packet {
  if (!Number.isInteger(sequenceNumber) || sequenceNumber < 0 || sequenceNumber > MAX_SEQUENCE_NUMBER) {
    throw new PacketError(
      `Sequence number ${sequenceNumber} out of range (0..${MAX_SEQUENCE_NUMBER}).`,
      "INVALID_SEQUENCE"
    );
  }
  if (payload.length > MAX_PAYLOAD_BYTES) {
    throw new PacketError(
      `Payload length ${payload.length} bytes exceeds maximum ${MAX_PAYLOAD_BYTES} bytes.`,
      "INVALID_LENGTH"
    );
  }

  const crcInputLen = 2 + 2 + 1 + payload.length;
  const crcInput = new Uint8Array(crcInputLen);
  crcInput.set(SYNC_WORD_BYTES, 0);
  crcInput[2] = (payload.length >> 8) & 0xff;
  crcInput[3] = payload.length & 0xff;
  crcInput[4] = sequenceNumber & 0xff;
  crcInput.set(payload, 5);

  const crc = crc16CcittFalse(crcInput);
  const raw = new Uint8Array(HEADER_OVERHEAD_BYTES + payload.length);
  raw.set(PREAMBLE_BYTES, 0);
  raw.set(crcInput, 4);
  raw[raw.length - 2] = (crc >> 8) & 0xff;
  raw[raw.length - 1] = crc & 0xff;

  return {
    sequenceNumber,
    payload: payload.slice(),
    crc,
    preamble: PREAMBLE_BYTES.slice(),
    sync: SYNC_WORD_BYTES.slice(),
    rawBytes: raw,
  };
}

export function encodeTextPacket(message: string, sequenceNumber = 0): Packet {
  return encodePacket(encodeTextUtf8(message), sequenceNumber);
}

export function decodePacket(frame: Uint8Array, strictPreamble = true): Packet {
  if (frame.length < HEADER_OVERHEAD_BYTES) {
    throw new PacketError(
      `Incomplete packet: expected at least ${HEADER_OVERHEAD_BYTES} bytes, got ${frame.length} bytes.`,
      "INCOMPLETE_PACKET"
    );
  }

  const preamble = frame.slice(0, 4);
  if (strictPreamble && !preamble.every((v, idx) => v === PREAMBLE_BYTES[idx])) {
    throw new PacketError(
      `Invalid preamble: expected ${bytesToHex(PREAMBLE_BYTES)}, got ${bytesToHex(preamble)}.`,
      "INVALID_PREAMBLE"
    );
  }

  const sync = frame.slice(4, 6);
  if (sync[0] !== SYNC_WORD_BYTES[0] || sync[1] !== SYNC_WORD_BYTES[1]) {
    throw new PacketError(
      `Invalid sync word: expected ${bytesToHex(SYNC_WORD_BYTES)}, got ${bytesToHex(sync)}.`,
      "INVALID_SYNC"
    );
  }

  const payloadLength = (frame[6] << 8) | frame[7];
  if (payloadLength > MAX_PAYLOAD_BYTES) {
    throw new PacketError(
      `Invalid payload length ${payloadLength}: exceeds maximum ${MAX_PAYLOAD_BYTES} bytes.`,
      "INVALID_LENGTH"
    );
  }

  const expectedTotal = HEADER_OVERHEAD_BYTES + payloadLength;
  if (frame.length < expectedTotal) {
    throw new PacketError(
      `Incomplete packet: expected ${expectedTotal} bytes for payload length ${payloadLength}, got ${frame.length} bytes.`,
      "INCOMPLETE_PACKET"
    );
  }
  if (frame.length > expectedTotal) {
    throw new PacketError(
      `Packet length mismatch: expected ${expectedTotal} bytes for payload length ${payloadLength}, got ${frame.length} bytes.`,
      "INVALID_LENGTH"
    );
  }

  const sequenceNumber = frame[8];
  const payloadEnd = 9 + payloadLength;
  const payload = frame.slice(9, payloadEnd);
  const receivedCrc = (frame[payloadEnd] << 8) | frame[payloadEnd + 1];
  const computedCrc = crc16CcittFalse(frame.slice(4, payloadEnd));

  if (receivedCrc !== computedCrc) {
    throw new PacketError(
      `CRC-16/CCITT-FALSE mismatch: expected 0x${computedCrc.toString(16).toUpperCase().padStart(4, "0")}, got 0x${receivedCrc.toString(16).toUpperCase().padStart(4, "0")}.`,
      "CRC_ERROR"
    );
  }

  return {
    sequenceNumber,
    payload,
    crc: receivedCrc,
    preamble,
    sync,
    rawBytes: frame.slice(),
  };
}

export function decodeTextPacket(frame: Uint8Array): { packet: Packet; text: string } {
  const packet = decodePacket(frame);
  try {
    return { packet, text: decodeBytesUtf8(packet.payload) };
  } catch (err) {
    throw new PacketError(err instanceof Error ? err.message : String(err), "INVALID_UTF8");
  }
}
