/**
 * CRC-16/CCITT-FALSE checksum matching backend/core/crc.py bit-for-bit.
 * Polynomial: 0x1021 | Init: 0xFFFF | RefIn/RefOut: false | XorOut: 0x0000
 * Mandatory check vector: ASCII "123456789" -> 0x29B1
 */

export const CRC16_POLYNOMIAL = 0x1021;
export const CRC16_INIT = 0xffff;
export const CRC16_XOR_OUT = 0x0000;

export function crc16CcittFalse(data: Uint8Array): number {
  let crc = CRC16_INIT;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ CRC16_POLYNOMIAL) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return (crc ^ CRC16_XOR_OUT) & 0xffff;
}

export function verifyCrc16CcittFalse(data: Uint8Array, expectedCrc: number): boolean {
  if (!Number.isInteger(expectedCrc) || expectedCrc < 0 || expectedCrc > 0xffff) {
    throw new Error(`expectedCrc out of uint16 range: ${expectedCrc}.`);
  }
  return crc16CcittFalse(data) === expectedCrc;
}
