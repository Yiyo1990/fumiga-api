import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHash } from 'node:crypto';
import type { AuthUser } from '../auth/current-user.js';
import { ROLES_KEY } from '../auth/roles.js';
import { AppConfigService } from '../config/app-config.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ClosureValidationService } from './closure-validation.service.js';
import { assertPng } from './png-signature.js';
import { ServiceClosureController } from './service-closure.controller.js';
import { ServiceClosureService } from './service-closure.service.js';
import { SignatureStorageService } from './signature-storage.service.js';

const technician: AuthUser = {
  id: 3,
  nombre: 'Tec',
  email: 'tec@sifumiga.local',
  rol: 'TECNICO',
  sid: 'sid',
};
const outsider: AuthUser = { ...technician, id: 8 };
const admin: AuthUser = { ...technician, id: 1, rol: 'ADMIN' };

const openService = {
  id: 10,
  estado: 'EN_PROCESO',
  tecnicoId: 3,
  tecnicos: [{ usuarioId: 3 }],
};

function png(width = 16, height = 16): Buffer {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
  data[8] = 8;
  const chunk = (type: string, body: Buffer) => {
    const out = Buffer.alloc(12 + body.length);
    out.writeUInt32BE(body.length, 0);
    out.write(type, 4, 'ascii');
    body.copy(out, 8);
    return out;
  };
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', data),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('assertPng', () => {
  it('acepta un PNG y rechaza vacío, corrupto, SVG y tamaño', () => {
    expect(assertPng(png(), 1000)).toEqual({ width: 16, height: 16 });
    expect(() => assertPng(Buffer.alloc(0), 1000)).toThrow(BadRequestException);
    expect(() => assertPng(Buffer.from('no-es-png'), 1000)).toThrow(BadRequestException);
    expect(() => assertPng(Buffer.from('<svg></svg>'), 1000)).toThrow(BadRequestException);
    expect(() => assertPng(png(), 10)).toThrow(PayloadTooLargeException);
    expect(() => assertPng(Buffer.concat([png(), Buffer.from('extra')]), 1000)).toThrow(
      BadRequestException,
    );
  });
});

describe('SignatureStorageService', () => {
  it('guarda el PNG y recupera el mismo hash', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'sifumiga-firmas-'));
    const storage = new SignatureStorageService({
      signatureStorageDir: dir,
    } as AppConfigService);
    const bytes = png();
    const stored = await storage.save(10, bytes);
    const read = await storage.read(stored.key);

    expect(stored.hash).toBe(createHash('sha256').update(bytes).digest('hex'));
    expect(read.equals(bytes)).toBe(true);
    await rm(dir, { recursive: true, force: true });
  });
});

describe('ServiceClosureService', () => {
  let service: ServiceClosureService;
  const validation = {
    evaluate: vi.fn(),
    evaluateWith: vi.fn(),
  };
  const storage = {
    save: vi.fn(),
    read: vi.fn(),
    hashFromKey: vi.fn((key: string) => key.split('/')[1]?.replace('.png', '')),
  };
  let prisma: {
    servicio: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
    firma: {
      create: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      deleteMany: ReturnType<typeof vi.fn>;
    };
    inspeccion: { deleteMany: ReturnType<typeof vi.fn> };
    servicioDispositivo: { deleteMany: ReturnType<typeof vi.fn> };
    auditoriaEvento: { create: ReturnType<typeof vi.fn>; findFirst: ReturnType<typeof vi.fn> };
    $executeRaw: ReturnType<typeof vi.fn>;
    $transaction: ReturnType<typeof vi.fn>;
  };

  const ready = {
    servicioId: 10,
    estado: 'EN_PROCESO',
    puedeFinalizar: true,
    totalDispositivos: 1,
    revisados: 1,
    omitidos: 0,
    pendientes: 0,
    borradores: 0,
    tieneFirma: true,
    tieneObservaciones: true,
    motivos: [],
  };

  beforeEach(async () => {
    prisma = {
      servicio: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
      firma: { create: vi.fn(), findFirst: vi.fn(), deleteMany: vi.fn() },
      inspeccion: { deleteMany: vi.fn() },
      servicioDispositivo: { deleteMany: vi.fn() },
      auditoriaEvento: { create: vi.fn(), findFirst: vi.fn() },
      $executeRaw: vi.fn(),
      $transaction: vi.fn(async (input: unknown) => {
        if (typeof input === 'function') {
          return (input as (client: typeof prisma) => Promise<unknown>)(prisma);
        }
        return Promise.all(input as Promise<unknown>[]);
      }),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ServiceClosureService,
        { provide: PrismaService, useValue: prisma },
        { provide: ClosureValidationService, useValue: validation },
        { provide: SignatureStorageService, useValue: storage },
        { provide: AppConfigService, useValue: { signatureMaxBytes: 1_048_576 } },
      ],
    }).compile();
    service = moduleRef.get(ServiceClosureService);
  });

  it('rechaza a un técnico no asignado', async () => {
    prisma.servicio.findUnique.mockResolvedValue(openService);
    await expect(service.validate(10, outsider)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('guarda la firma PNG y conserva la anterior', async () => {
    prisma.servicio.findUnique.mockResolvedValue(openService);
    storage.save.mockResolvedValue({ key: '10/abc.png', hash: 'abc' });
    prisma.firma.create.mockResolvedValue({
      id: 2,
      nombreFirmante: 'Laura Méndez',
      tipoFirmante: 'CLIENTE',
      fecha: new Date('2026-11-12T18:00:00.000Z'),
      archivoUrl: '10/' + 'a'.repeat(64) + '.png',
      usuario: { id: 3, nombre: 'Tec' },
    });

    const saved = await service.saveSignature(
      10,
      { mimetype: 'image/png', buffer: png() },
      { nombreFirmante: 'Laura Méndez' },
      technician,
    );

    expect(saved.hash).toHaveLength(64);
    expect(prisma.firma.deleteMany).not.toHaveBeenCalled();
  });

  it('rechaza una firma vacía, corrupta o de otro tipo', async () => {
    prisma.servicio.findUnique.mockResolvedValue(openService);
    await expect(
      service.saveSignature(10, undefined, { nombreFirmante: 'Laura' }, technician),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.saveSignature(
        10,
        { mimetype: 'image/svg+xml', buffer: Buffer.from('<svg></svg>') },
        { nombreFirmante: 'Laura' },
        technician,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.saveSignature(
        10,
        { mimetype: 'image/png', buffer: Buffer.from('dañado') },
        { nombreFirmante: 'Laura' },
        technician,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza la firma de un servicio finalizado', async () => {
    prisma.servicio.findUnique.mockResolvedValue({ ...openService, estado: 'FINALIZADO' });
    await expect(
      service.saveSignature(
        10,
        { mimetype: 'image/png', buffer: png() },
        { nombreFirmante: 'Laura' },
        technician,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('finaliza el servicio sin borrar historial', async () => {
    prisma.servicio.findUnique
      .mockResolvedValueOnce(openService)
      .mockResolvedValueOnce({
        ...openService,
        folio: 'SRV-000001',
        inicio: new Date('2026-11-20T15:00:00.000Z'),
        fin: new Date('2026-11-20T18:00:00.000Z'),
        observaciones: 'Observaciones finales',
        instalacion: {
          id: 4,
          nombre: 'Planta Norte',
          cliente: { id: 1, razonSocial: 'FumiCentro' },
        },
        tecnico: { id: 3, nombre: 'Tec' },
        tecnicos: [{ usuario: { id: 3, nombre: 'Tec' } }],
      });
    validation.evaluateWith.mockResolvedValue(ready);
    prisma.servicio.updateMany.mockResolvedValue({ count: 1 });
    prisma.firma.findFirst.mockResolvedValue(null);
    prisma.auditoriaEvento.findFirst.mockResolvedValue({
      fecha: new Date(),
      usuario: { id: 3, nombre: 'Tec' },
    });

    const closed = await service.finalize(10, technician);

    expect(closed.folio).toBe('SRV-000001');
    expect(closed.finalizadoPor).toEqual({ id: 3, nombre: 'Tec' });
    expect(prisma.servicio.updateMany.mock.calls[0]?.[0].data.estado).toBe('FINALIZADO');
    expect(prisma.auditoriaEvento.create.mock.calls[0]?.[0].data).toMatchObject({
      usuarioId: 3,
      accion: 'FINALIZAR',
    });
    expect(prisma.inspeccion.deleteMany).not.toHaveBeenCalled();
    expect(prisma.firma.deleteMany).not.toHaveBeenCalled();
    expect(prisma.servicioDispositivo.deleteMany).not.toHaveBeenCalled();
  });

  it('rechaza el cierre cuando la validación encuentra pendientes, borradores o falta la firma', async () => {
    prisma.servicio.findUnique.mockResolvedValue(openService);
    validation.evaluateWith.mockResolvedValue({
      ...ready,
      puedeFinalizar: false,
      pendientes: 2,
      borradores: 1,
      tieneFirma: false,
      motivos: [
        'Existen 2 dispositivos pendientes',
        'Existe 1 inspección en borrador',
        'No se ha registrado la firma del cliente',
      ],
    });

    await expect(service.finalize(10, admin)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.servicio.updateMany).not.toHaveBeenCalled();
  });

  it('rechaza un segundo cierre', async () => {
    prisma.servicio.findUnique.mockResolvedValue(openService);
    validation.evaluateWith.mockResolvedValue(ready);
    prisma.servicio.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.finalize(10, admin)).rejects.toBeInstanceOf(ConflictException);
  });

  it('no deja el servicio finalizado si la transacción falla', async () => {
    prisma.servicio.findUnique.mockResolvedValue(openService);
    validation.evaluateWith.mockResolvedValue(ready);
    prisma.servicio.updateMany.mockResolvedValue({ count: 1 });
    prisma.auditoriaEvento.create.mockRejectedValue(new Error('fallo de auditoría'));

    await expect(service.finalize(10, admin)).rejects.toThrow('fallo de auditoría');
  });

  it('reserva la finalización al administrador y al técnico asignado', () => {
    expect(Reflect.getMetadata(ROLES_KEY, ServiceClosureController.prototype.finalize)).toEqual([
      'ADMIN',
      'TECNICO',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, ServiceClosureController.prototype.validate)).toEqual([
      'ADMIN',
      'SUPERVISOR',
      'TECNICO',
    ]);
  });
});

describe('ClosureValidationService', () => {
  const storage = {
    read: vi.fn(),
    hashFromKey: vi.fn(),
  };
  let prisma: {
    servicio: { findUnique: ReturnType<typeof vi.fn> };
    servicioDispositivo: { findMany: ReturnType<typeof vi.fn> };
    inspeccion: { findMany: ReturnType<typeof vi.fn>; count: ReturnType<typeof vi.fn> };
    firma: { findFirst: ReturnType<typeof vi.fn> };
  };
  let validation: ClosureValidationService;

  beforeEach(async () => {
    prisma = {
      servicio: { findUnique: vi.fn() },
      servicioDispositivo: { findMany: vi.fn().mockResolvedValue([]) },
      inspeccion: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
      },
      firma: { findFirst: vi.fn().mockResolvedValue(null) },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ClosureValidationService,
        { provide: PrismaService, useValue: prisma },
        { provide: SignatureStorageService, useValue: storage },
      ],
    }).compile();
    validation = moduleRef.get(ClosureValidationService);
  });

  function service(estado = 'EN_PROCESO', observaciones?: string) {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado,
      observaciones: observaciones ?? null,
    });
  }

  it('bloquea un servicio sin dispositivos, pausado o cancelado', async () => {
    service();
    await expect(validation.evaluate(10)).resolves.toMatchObject({
      puedeFinalizar: false,
      totalDispositivos: 0,
    });

    service('PAUSADO', 'Listo');
    await expect(validation.evaluate(10)).resolves.toMatchObject({ puedeFinalizar: false });
    service('CANCELADO', 'Listo');
    await expect(validation.evaluate(10)).resolves.toMatchObject({ puedeFinalizar: false });
  });

  it('bloquea pendientes, borradores, omisiones y la falta de firma u observaciones', async () => {
    service('EN_PROCESO', '');
    prisma.servicioDispositivo.findMany.mockResolvedValue([
      { dispositivoId: 7, estado: 'PENDIENTE' },
      { dispositivoId: 8, estado: 'OMITIDO' },
    ]);
    prisma.inspeccion.count.mockResolvedValue(1);

    const report = await validation.evaluate(10);

    expect(report.pendientes).toBe(2);
    expect(report.borradores).toBe(1);
    expect(report.omitidos).toBe(1);
    expect(report.tieneFirma).toBe(false);
    expect(report.puedeFinalizar).toBe(false);
    expect(report.revisados).toBe(0);
  });

  it('permite el cierre cuando cada dispositivo asignado tiene una inspección completada', async () => {
    const bytes = png();
    const hash = createHash('sha256').update(bytes).digest('hex');
    service('EN_PROCESO', 'Observaciones finales del servicio');
    prisma.servicioDispositivo.findMany.mockResolvedValue([
      { dispositivoId: 7, estado: 'REVISADO' },
    ]);
    prisma.inspeccion.findMany.mockResolvedValue([{ dispositivoId: 7 }, { dispositivoId: 99 }]);
    prisma.firma.findFirst.mockResolvedValue({ archivoUrl: `10/${hash}.png` });
    storage.read.mockResolvedValue(bytes);
    storage.hashFromKey.mockReturnValue(hash);

    const report = await validation.evaluate(10);

    expect(report).toMatchObject({
      puedeFinalizar: true,
      totalDispositivos: 1,
      revisados: 1,
      pendientes: 0,
      tieneFirma: true,
      tieneObservaciones: true,
    });
  });
});
