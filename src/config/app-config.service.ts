import { Injectable } from '@nestjs/common';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}`);
  }
  return value;
}

function durationToSeconds(name: string, value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match?.[1] || !match[2]) {
    throw new Error(`${name} debe usar el formato 15m, 7d, 1h o 30s`);
  }

  const amount = Number(match[1]);
  const factors: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };
  const factor = factors[match[2]];
  if (!factor || amount <= 0) {
    throw new Error(`${name} debe ser una duración positiva`);
  }
  return amount * factor;
}

@Injectable()
export class AppConfigService {
  readonly jwtAccessSecret: string;
  readonly jwtRefreshSecret: string;
  readonly jwtIssuer: string;
  readonly jwtAudience: string;
  readonly accessTtlSeconds: number;
  readonly refreshTtlSeconds: number;
  readonly cookieSecure: boolean;
  readonly frontendBaseUrl: string;
  readonly signatureStorageDir: string;
  readonly signatureMaxBytes: number;

  constructor() {
    this.jwtAccessSecret = required('JWT_ACCESS_SECRET');
    this.jwtRefreshSecret = required('JWT_REFRESH_SECRET');

    if (this.jwtAccessSecret.length < 32 || this.jwtRefreshSecret.length < 32) {
      throw new Error(
        'JWT_ACCESS_SECRET y JWT_REFRESH_SECRET deben tener al menos 32 caracteres',
      );
    }

    if (this.jwtAccessSecret === this.jwtRefreshSecret) {
      throw new Error(
        'JWT_ACCESS_SECRET y JWT_REFRESH_SECRET deben ser distintos',
      );
    }

    this.jwtIssuer = process.env.JWT_ISSUER?.trim() || 'sifumiga';
    this.jwtAudience = process.env.JWT_AUDIENCE?.trim() || 'sifumiga-api';
    this.accessTtlSeconds = durationToSeconds(
      'JWT_ACCESS_EXPIRES_IN',
      process.env.JWT_ACCESS_EXPIRES_IN?.trim() || '15m',
    );
    this.refreshTtlSeconds = durationToSeconds(
      'JWT_REFRESH_EXPIRES_IN',
      process.env.JWT_REFRESH_EXPIRES_IN?.trim() || '7d',
    );
    this.cookieSecure = process.env.NODE_ENV === 'production';
    this.frontendBaseUrl = this.readFrontendBaseUrl();
    this.signatureStorageDir =
      process.env.SIGNATURE_STORAGE_DIR?.trim() || 'storage/firmas';
    this.signatureMaxBytes = this.readSignatureMaxBytes();
  }

  private readSignatureMaxBytes(): number {
    const raw = process.env.SIGNATURE_MAX_BYTES?.trim() || '1048576';
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 1) {
      throw new Error('SIGNATURE_MAX_BYTES debe ser un entero positivo');
    }
    return value;
  }

  private readFrontendBaseUrl(): string {
    const value = process.env.FRONTEND_BASE_URL?.trim() || 'http://localhost:4200';
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error('FRONTEND_BASE_URL debe ser una URL absoluta');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('FRONTEND_BASE_URL debe usar http o https');
    }
    return value.replace(/\/+$/, '');
  }
}
