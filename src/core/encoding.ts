/**
 * UTF-8 text, byte, hex, and MSB-first binary encoding utilities.
 * Mirrors backend/core/encoding.py exactly.
 */

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder("utf-8", { fatal: true });

export function encodeTextUtf8(text: string): Uint8Array {
  // Reject lone UTF-16 surrogates strictly rather than silently replacing with U+FFFD.
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        throw new Error(`Invalid Unicode surrogate at index ${i}.`);
      }
      i++;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      throw new Error(`Unexpected trailing Unicode surrogate at index ${i}.`);
    }
  }
  // Copy into the active realm's Uint8Array (prevents cross-realm prototype mismatch in jsdom).
  return new Uint8Array(utf8Encoder.encode(text));
}

export function decodeBytesUtf8(bytes: Uint8Array): string {
  try {
    return utf8Decoder.decode(bytes);
  } catch (err) {
    throw new Error(
      `Invalid or incomplete UTF-8 byte sequence: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

export function bytesToBits(bytes: Uint8Array): number[] {
  const bits: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i];
    for (let shift = 7; shift >= 0; shift--) {
      bits.push((byte >> shift) & 1);
    }
  }
  return bits;
}

export function bitsToBytes(bits: number[]): Uint8Array {
  if (bits.length % 8 !== 0) {
    throw new Error(
      `Incomplete byte sequence: expected a multiple of 8 bits, got ${bits.length} bits.`
    );
  }
  const out = new Uint8Array(bits.length / 8);
  for (let offset = 0; offset < bits.length; offset += 8) {
    let value = 0;
    for (let j = 0; j < 8; j++) {
      const bit = bits[offset + j];
      if (bit !== 0 && bit !== 1) {
        throw new Error(`Bit values must be 0 or 1, got ${String(bit)}.`);
      }
      value = (value << 1) | bit;
    }
    out[offset / 8] = value;
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array, separator = " "): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, "0"))
    .join(separator);
}

export function bytesToBinaryString(bytes: Uint8Array, separator = " "): string {
  return Array.from(bytes)
    .map((b) => b.toString(2).padStart(8, "0"))
    .join(separator);
}

export function hexToBytes(hex: string): Uint8Array {
  const cleaned = hex.replace(/[\s-]/g, "").replace(/^0[xX]/, "");
  if (cleaned.length % 2 !== 0) {
    throw new Error(`Hex string must contain an even number of digits, got ${cleaned.length}.`);
  }
  if (!/^[0-9a-fA-F]*$/.test(cleaned)) {
    throw new Error("Invalid hexadecimal characters.");
  }
  const out = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}
