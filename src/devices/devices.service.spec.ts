import 'reflect-metadata';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthUser } from '../auth/current-user.js';
import { ROLES_KEY } from '../auth/roles.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DevicesController } from './devices.controller.js';
import { DevicesService } from './devices.service.js';
import { QrCodeService } from './qr-code.service.js';

const admin: AuthUser = {
  id: 1,
  nombre: 'Admin',
  email: 'admin@sifumiga.local',
  rol: 'ADMIN',
  sid: 'sid',
};

const device = {
  id: 7,
  codigo: 'INT-ROE-00015',
  ubicacion: 'Almacén A',
  estado: 'ACTIVO',
  fechaInstalacion: new Date('2026-11-11T12:00:00.000Z'),
  tipo: { id: 2, codigo: 'INT_ROE', nombre: 'Interior Roedor' },
  instalacion: {
    id: 4,
    nombre: 'Planta Norte',
    activo: true,
    cliente: { id: 1, razonSocial: 'FumiCentro', activo: true },
  },
};

describe('DevicesService', () => {
  let service: DevicesService;
  const render = vi.fn();
  let prisma: {
    dispositivo: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    instalacion: { findUnique: ReturnType<typeof vi.fn> };
    tipoDispositivo: { findUnique: ReturnType<typeof vi.fn> };
    inspeccion: { count: ReturnType<typeof vi.fn> };
    servicioDispositivo: { count: ReturnType<typeof vi.fn> };
    servicio: {
      findMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    render.mockReset();
    prisma = {
      dispositivo: {
        create: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
      },
      instalacion: { findUnique: vi.fn() },
      tipoDispositivo: { findUnique: vi.fn() },
      inspeccion: { count: vi.fn().mockResolvedValue(0) },
      servicioDispositivo: { count: vi.fn().mockResolvedValue(0) },
      servicio: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn() },
      $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        DevicesService,
        { provide: PrismaService, useValue: prisma },
        { provide: QrCodeService, useValue: { render } },
      ],
    }).compile();
    service = moduleRef.get(DevicesService);
  });

  function allowReferences() {
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: true },
    });
    prisma.tipoDispositivo.findUnique.mockResolvedValue({ id: 2 });
  }

  it('crea un dispositivo activo con token QR propio', async () => {
    allowReferences();
    prisma.dispositivo.create.mockResolvedValue(device);

    const created = await service.create({
      instalacionId: 4,
      tipoId: 2,
      codigo: ' INT-ROE-00015 ',
      ubicacion: ' Almacén A ',
    });

    expect(created.codigo).toBe('INT-ROE-00015');
    const data = prisma.dispositivo.create.mock.calls[0]?.[0].data;
    expect(data.estado).toBe('ACTIVO');
    expect(data.qrToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(data.codigo).toBe('INT-ROE-00015');
    expect(created).not.toHaveProperty('qrToken');
  });

  it('rechaza una instalación inexistente', async () => {
    prisma.instalacion.findUnique.mockResolvedValue(null);
    await expect(
      service.create({
        instalacionId: 9,
        tipoId: 2,
        codigo: 'INT-ROE-00015',
        ubicacion: 'Almacén A',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza una instalación inactiva', async () => {
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: false,
      cliente: { activo: true },
    });
    await expect(
      service.create({
        instalacionId: 4,
        tipoId: 2,
        codigo: 'INT-ROE-00015',
        ubicacion: 'Almacén A',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza un cliente inactivo', async () => {
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: false },
    });
    await expect(
      service.create({
        instalacionId: 4,
        tipoId: 2,
        codigo: 'INT-ROE-00015',
        ubicacion: 'Almacén A',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza un tipo inexistente', async () => {
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: true },
    });
    prisma.tipoDispositivo.findUnique.mockResolvedValue(null);
    await expect(
      service.create({
        instalacionId: 4,
        tipoId: 99,
        codigo: 'INT-ROE-00015',
        ubicacion: 'Almacén A',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza un código duplicado', async () => {
    allowReferences();
    prisma.dispositivo.create.mockRejectedValue({
      code: 'P2002',
      meta: { target: ['codigo'] },
    });
    await expect(
      service.create({
        instalacionId: 4,
        tipoId: 2,
        codigo: 'INT-ROE-00015',
        ubicacion: 'Almacén A',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('reintenta cuando el token QR colisiona', async () => {
    allowReferences();
    prisma.dispositivo.create
      .mockRejectedValueOnce({ code: 'P2002', meta: { target: ['qr_token'] } })
      .mockResolvedValueOnce(device);

    await expect(
      service.create({
        instalacionId: 4,
        tipoId: 2,
        codigo: 'INT-ROE-00015',
        ubicacion: 'Almacén A',
      }),
    ).resolves.toEqual(device);
    expect(prisma.dispositivo.create).toHaveBeenCalledTimes(2);
  });

  it('lista dispositivos filtrados', async () => {
    prisma.dispositivo.count.mockResolvedValue(1);
    prisma.dispositivo.findMany.mockResolvedValue([device]);

    const page = await service.findAll(
      {
        page: 1,
        pageSize: 10,
        sortBy: 'codigo',
        order: 'asc',
        clienteId: 1,
        instalacionId: 4,
        tipoId: 2,
        codigo: 'INT-ROE-00015',
        estado: 'ACTIVO',
        ubicacion: 'Almacén',
        search: 'ROE',
      },
      admin,
    );

    expect(page.meta.total).toBe(1);
    expect(prisma.dispositivo.findMany.mock.calls[0]?.[0].where).toMatchObject({
      instalacionId: 4,
      tipoId: 2,
      estado: 'ACTIVO',
      instalacion: { clienteId: 1 },
    });
  });

  it('consulta un dispositivo por id', async () => {
    prisma.dispositivo.findUnique.mockResolvedValue(device);
    await expect(service.findOne(7, admin)).resolves.toEqual(device);
  });

  it('actualiza la ubicación sin tocar el token QR', async () => {
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      instalacionId: 4,
      tipoId: 2,
    });
    prisma.dispositivo.update.mockResolvedValue({ ...device, ubicacion: 'Bodega' });

    const updated = await service.update(7, { ubicacion: 'Bodega' });

    expect(updated.ubicacion).toBe('Bodega');
    expect(prisma.dispositivo.update.mock.calls[0]?.[0].data).toEqual({
      ubicacion: 'Bodega',
    });
  });

  it('rechaza cambiar la instalación cuando hay historial', async () => {
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      instalacionId: 4,
      tipoId: 2,
    });
    prisma.inspeccion.count.mockResolvedValue(1);

    await expect(service.update(7, { instalacionId: 8 })).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.dispositivo.update).not.toHaveBeenCalled();
  });

  it('desactiva un dispositivo', async () => {
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      instalacion: { activo: true, cliente: { activo: true } },
    });
    prisma.dispositivo.update.mockResolvedValue({ ...device, estado: 'INACTIVO' });

    const updated = await service.updateStatus(7, { estado: 'INACTIVO' });
    expect(updated.estado).toBe('INACTIVO');
  });

  it('impide activar un dispositivo de una instalación inactiva', async () => {
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      instalacion: { activo: false, cliente: { activo: true } },
    });
    await expect(
      service.updateStatus(7, { estado: 'ACTIVO' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('genera el QR sin exponer el token en la consulta previa', async () => {
    prisma.dispositivo.findUnique.mockResolvedValue({ qrToken: 'a'.repeat(43) });
    render.mockResolvedValue({
      body: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      contentType: 'image/png',
      extension: 'png',
    });

    const image = await service.renderQr(7, 'png');
    expect(image.contentType).toBe('image/png');
    expect(render).toHaveBeenCalledWith('a'.repeat(43), 'png');
  });

  it('resuelve un token QR válido', async () => {
    const token = 'a'.repeat(43);
    prisma.dispositivo.findUnique.mockResolvedValue(device);
    await expect(service.resolveQr(token, admin)).resolves.toMatchObject(device);
    expect(prisma.dispositivo.findUnique.mock.calls[0]?.[0].where).toEqual({
      qrToken: token,
    });
  });

  it('rechaza un token QR con formato inválido', async () => {
    await expect(service.resolveQr('corto', admin)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.dispositivo.findUnique).not.toHaveBeenCalled();
  });

  it('rechaza a un técnico sin un servicio asignado al dispositivo', async () => {
    prisma.dispositivo.findUnique.mockResolvedValue(device);
    prisma.servicio.count.mockResolvedValue(0);

    await expect(
      service.resolveQr('c'.repeat(43), { ...admin, id: 9, rol: 'TECNICO' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('resuelve un código de dispositivo sin elegir entre sus servicios', async () => {
    prisma.dispositivo.findFirst.mockResolvedValue(device);
    prisma.servicio.findMany.mockResolvedValue([
      { id: 4, folio: 'SRV-000004', estado: 'EN_PROCESO' },
      { id: 8, folio: 'SRV-000008', estado: 'PROGRAMADO' },
    ]);

    await expect(service.resolveByCode(' int-roe-00015 ', admin)).resolves.toMatchObject({
      id: 7,
      servicios: [
        { id: 4, estado: 'EN_PROCESO' },
        { id: 8, estado: 'PROGRAMADO' },
      ],
    });
    expect(prisma.dispositivo.findFirst.mock.calls[0]?.[0].where.codigo).toEqual({
      equals: 'int-roe-00015',
      mode: 'insensitive',
    });
  });

  it('rechaza un código demasiado corto', async () => {
    await expect(service.resolveByCode('ab', admin)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.dispositivo.findFirst).not.toHaveBeenCalled();
  });

  it('rechaza un token QR inexistente', async () => {
    prisma.dispositivo.findUnique.mockResolvedValue(null);
    await expect(service.resolveQr('b'.repeat(43), admin)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('reserva la cartera al administrador y al supervisor', () => {
    expect(Reflect.getMetadata(ROLES_KEY, DevicesController.prototype.create)).toEqual([
      'ADMIN',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, DevicesController.prototype.findAll)).toEqual([
      'ADMIN',
      'SUPERVISOR',
      'TECNICO',
    ]);
    expect(
      Reflect.getMetadata(ROLES_KEY, DevicesController.prototype.resolveQr),
    ).toEqual(['ADMIN', 'SUPERVISOR', 'TECNICO']);
    expect(
      Reflect.getMetadata(ROLES_KEY, DevicesController.prototype.resolveByCode),
    ).toEqual(['ADMIN', 'SUPERVISOR', 'TECNICO']);
  });
});
