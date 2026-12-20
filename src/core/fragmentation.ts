/**
 * UTF-8-safe fragmentation (64 B UNO payload limit) and receiver-side reassembly.
 * Reuses web/src/core/packet.ts and web/src/core/encoding.ts without duplicating CRC.
 */

import { decodeBytesUtf8, encodeTextUtf8 } from "./encoding";
import { encodePacket, type Packet } from "./packet";

export const HW_MAX_PAYLOAD_BYTES = 64;

export interface ReassemblyResult {
  complete: boolean;
  text: string | null;
  payloadBytes: Uint8Array;
  packetCount: number;
  sequenceNumbers: number[];
  missingSequences: number[];
  duplicateSequences: number[];
  error: string | null;
}

export function splitUtf8Text(text: string, maxPayloadBytes = HW_MAX_PAYLOAD_BYTES): string[] {
  if (!text) return [];
  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;
  for (const ch of text) {
    const chBytes = encodeTextUtf8(ch).length;
    if (currentBytes + chBytes > maxPayloadBytes && current.length > 0) {
      chunks.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

export function fragmentMessage(
  message: string,
  startSeq = 0,
  maxPayloadBytes = HW_MAX_PAYLOAD_BYTES
): Packet[] {
  const chunks = splitUtf8Text(message, maxPayloadBytes);
  return chunks.map((chunk, idx) =>
    encodePacket(encodeTextUtf8(chunk), (startSeq + idx) % 256)
  );
}

export function reassemblePackets(
  packets: Packet[],
  expectedStartSeq?: number
): ReassemblyResult {
  if (packets.length === 0) {
    return {
      complete: false,
      text: null,
      payloadBytes: new Uint8Array(),
      packetCount: 0,
      sequenceNumbers: [],
      missingSequences: [],
      duplicateSequences: [],
      error: "No packets supplied for reassembly.",
    };
  }

  const bySeq = new Map<number, Packet>();
  const duplicates: number[] = [];
  for (const pkt of packets) {
    if (bySeq.has(pkt.sequenceNumber)) {
      duplicates.push(pkt.sequenceNumber);
    } else {
      bySeq.set(pkt.sequenceNumber, pkt);
    }
  }

  const start = expectedStartSeq ?? packets[0].sequenceNumber;
  const ordered = Array.from(bySeq.entries()).sort(
    (a, b) => ((a[0] - start + 256) % 256) - ((b[0] - start + 256) % 256)
  );
  const maxDist = (ordered[ordered.length - 1][0] - start + 256) % 256;
  const missing: number[] = [];
  for (let d = 0; d <= maxDist; d++) {
    const seq = (start + d) % 256;
    if (!bySeq.has(seq)) missing.push(seq);
  }

  const totalLen = ordered.reduce((acc, [, p]) => acc + p.payload.length, 0);
  const combined = new Uint8Array(totalLen);
  let offset = 0;
  for (const [, p] of ordered) {
    combined.set(p.payload, offset);
    offset += p.payload.length;
  }

  if (missing.length > 0) {
    return {
      complete: false,
      text: null,
      payloadBytes: combined,
      packetCount: ordered.length,
      sequenceNumbers: ordered.map(([s]) => s),
      missingSequences: missing,
      duplicateSequences: duplicates,
      error: `Missing sequence number(s): ${missing.join(", ")}.`,
    };
  }

  try {
    const text = decodeBytesUtf8(combined);
    return {
      complete: true,
      text,
      payloadBytes: combined,
      packetCount: ordered.length,
      sequenceNumbers: ordered.map(([s]) => s),
      missingSequences: [],
      duplicateSequences: duplicates,
      error: null,
    };
  } catch (err) {
    return {
      complete: false,
      text: null,
      payloadBytes: combined,
      packetCount: ordered.length,
      sequenceNumbers: ordered.map(([s]) => s),
      missingSequences: [],
      duplicateSequences: duplicates,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
