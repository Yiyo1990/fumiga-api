import { Injectable } from '@nestjs/common';
import { toBuffer, toString } from 'qrcode';
import { AppConfigService } from '../config/app-config.service.js';
import type { QrFormat } from './dto/query-device-qr.dto.js';

const QR_OPTIONS = {
  errorCorrectionLevel: 'M' as const,
  margin: 4,
};

export type QrImage = {
  body: Buffer;
  contentType: 'image/png' | 'image/svg+xml';
  extension: QrFormat;
};

@Injectable()
export class QrCodeService {
  constructor(private readonly config: AppConfigService) {}

  scanUrl(qrToken: string): string {
    const base = this.config.frontendBaseUrl.replace(/\/+$/, '');
    return `${base}/scan/${qrToken}`;
  }

  async render(qrToken: string, format: QrFormat): Promise<QrImage> {
    const url = this.scanUrl(qrToken);
    if (format === 'svg') {
      const svg = await toString(url, { ...QR_OPTIONS, type: 'svg' });
      return {
        body: Buffer.from(svg),
        contentType: 'image/svg+xml',
        extension: 'svg',
      };
    }

    const png = await toBuffer(url, { ...QR_OPTIONS, type: 'png', width: 512 });
    return {
      body: png,
      contentType: 'image/png',
      extension: 'png',
    };
  }
}
