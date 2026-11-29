import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_DIMENSION = 4096;

export function assertPng(bytes: Buffer, maxBytes: number): { width: number; height: number } {
  if (bytes.length === 0) {
    throw new BadRequestException('El archivo de la firma está vacío');
  }
  if (bytes.length > maxBytes) {
    throw new PayloadTooLargeException('La firma supera el tamaño permitido');
  }
  if (bytes.length < 8 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new BadRequestException('La firma debe ser una imagen PNG');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let sawHeader = false;
  let sawEnd = false;

  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.subarray(offset + 4, offset + 8).toString('ascii');
    const next = offset + 12 + length;
    if (next > bytes.length) {
      throw new BadRequestException('La imagen PNG está dañada');
    }
    if (type === 'IHDR') {
      if (sawHeader || length !== 13) {
        throw new BadRequestException('La imagen PNG está dañada');
      }
      width = bytes.readUInt32BE(offset + 8);
      height = bytes.readUInt32BE(offset + 12);
      sawHeader = true;
    }
    if (type === 'IEND') {
      if (length !== 0 || next !== bytes.length) {
        throw new BadRequestException('La imagen PNG está dañada');
      }
      sawEnd = true;
    }
    offset = next;
  }

  if (!sawHeader || !sawEnd || offset !== bytes.length) {
    throw new BadRequestException('La imagen PNG está dañada');
  }
  if (
    width < 1 ||
    height < 1 ||
    width > MAX_DIMENSION ||
    height > MAX_DIMENSION
  ) {
    throw new BadRequestException('Las dimensiones de la firma no son válidas');
  }
  return { width, height };
}
