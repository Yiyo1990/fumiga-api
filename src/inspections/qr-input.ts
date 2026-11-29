import { BadRequestException } from '@nestjs/common';

const QR_TOKEN = /^[A-Za-z0-9_-]{43,128}$/;

export function readQrToken(value: string, frontendBaseUrl: string): string {
  const trimmed = value.trim();
  if (QR_TOKEN.test(trimmed)) {
    return trimmed;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new BadRequestException('El token QR no es válido');
  }

  const base = new URL(frontendBaseUrl);
  if (url.origin !== base.origin || url.search !== '' || url.hash !== '') {
    throw new BadRequestException('La URL del QR no corresponde a esta aplicación');
  }

  const match = /^\/scan\/([A-Za-z0-9_-]{43,128})$/.exec(url.pathname);
  const token = match?.[1];
  if (!token) {
    throw new BadRequestException('La URL del QR no corresponde a esta aplicación');
  }
  return token;
}
