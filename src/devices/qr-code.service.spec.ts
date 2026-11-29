import { QrCodeService } from './qr-code.service.js';

describe('QrCodeService', () => {
  const service = new QrCodeService({
    frontendBaseUrl: 'http://localhost:4200/',
  } as ConstructorParameters<typeof QrCodeService>[0]);

  it('apunta el QR a la URL configurada', () => {
    expect(service.scanUrl('abc_def-123')).toBe(
      'http://localhost:4200/scan/abc_def-123',
    );
  });

  it('genera un PNG válido', async () => {
    const image = await service.render('token-estable', 'png');
    expect(image.contentType).toBe('image/png');
    expect(image.body.subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  });

  it('genera un SVG con la URL de escaneo', async () => {
    const image = await service.render('token-estable', 'svg');
    expect(image.contentType).toBe('image/svg+xml');
    expect(image.body.toString('utf8')).toContain('<svg');
  });
});
