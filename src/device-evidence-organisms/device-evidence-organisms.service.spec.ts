import 'reflect-metadata';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ROLES_KEY } from '../auth/roles.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DeviceEvidenceOrganismsController } from './device-evidence-organisms.controller.js';
import { DeviceEvidenceOrganismsService } from './device-evidence-organisms.service.js';

const tipo = { id: 3, codigo: 'EXT_ROE', nombre: 'Exterior Roedor' };
const cr = { id: 1, codigo: 'CR', nombre: 'Consumo por roedor' };
const ci = { id: 2, codigo: 'CI', nombre: 'Consumo por insecto' };

describe('DeviceEvidenceOrganismsService', () => {
  let service: DeviceEvidenceOrganismsService;
  const prisma = {
    tipoDispositivo: { findUnique: vi.fn() },
    organismoEvidencia: { findUnique: vi.fn() },
    tipoDispositivoOrganismoEvidencia: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
    inspeccionEvidencia: { count: vi.fn() },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [DeviceEvidenceOrganismsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(DeviceEvidenceOrganismsService);
  });

  it('consulta los organismos configurados para el tipo', async () => {
    prisma.tipoDispositivo.findUnique.mockResolvedValue(tipo);
    prisma.tipoDispositivoOrganismoEvidencia.findMany.mockResolvedValue([
      { evidencia: cr },
      { evidencia: ci },
    ]);
    await expect(service.findByDeviceType(3)).resolves.toEqual({
      tipoDispositivo: tipo,
      organismosEvidencia: [cr, ci],
    });
  });

  it('asocia un organismo existente', async () => {
    prisma.tipoDispositivo.findUnique.mockResolvedValue({ id: 3 });
    prisma.organismoEvidencia.findUnique.mockResolvedValue({ id: 1 });
    prisma.tipoDispositivoOrganismoEvidencia.findFirst.mockResolvedValue(null);
    prisma.tipoDispositivoOrganismoEvidencia.create.mockResolvedValue({
      id: 8,
      tipoDispositivo: tipo,
      evidencia: cr,
    });
    await expect(service.assign(3, 1)).resolves.toEqual({
      id: 8,
      tipoDispositivo: tipo,
      organismoEvidencia: cr,
    });
  });

  it('rechaza una relación duplicada', async () => {
    prisma.tipoDispositivo.findUnique.mockResolvedValue({ id: 3 });
    prisma.organismoEvidencia.findUnique.mockResolvedValue({ id: 1 });
    prisma.tipoDispositivoOrganismoEvidencia.findFirst.mockResolvedValue({ id: 8 });
    await expect(service.assign(3, 1)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.tipoDispositivoOrganismoEvidencia.create).not.toHaveBeenCalled();
  });

  it('rechaza un organismo inexistente', async () => {
    prisma.tipoDispositivo.findUnique.mockResolvedValue({ id: 3 });
    prisma.organismoEvidencia.findUnique.mockResolvedValue(null);
    await expect(service.assign(3, 9)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza un tipo inexistente', async () => {
    prisma.tipoDispositivo.findUnique.mockResolvedValue(null);
    await expect(service.assign(9, 1)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.findByDeviceType(9)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('quita una asociación sin evidencias históricas', async () => {
    prisma.tipoDispositivoOrganismoEvidencia.findFirst.mockResolvedValue({ id: 8 });
    prisma.inspeccionEvidencia.count.mockResolvedValue(0);
    prisma.tipoDispositivoOrganismoEvidencia.deleteMany.mockResolvedValue({ count: 1 });
    await expect(service.remove(3, 1)).resolves.toEqual({
      tipoDispositivoId: 3,
      organismoEvidenciaId: 1,
    });
  });

  it('rechaza quitar una asociación con evidencias históricas', async () => {
    prisma.tipoDispositivoOrganismoEvidencia.findFirst.mockResolvedValue({ id: 8 });
    prisma.inspeccionEvidencia.count.mockResolvedValue(2);
    await expect(service.remove(3, 1)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.tipoDispositivoOrganismoEvidencia.deleteMany).not.toHaveBeenCalled();
  });

  it('consulta la asociación real para permitir una evidencia', async () => {
    prisma.organismoEvidencia.findUnique.mockResolvedValue({ id: 1 });
    prisma.tipoDispositivoOrganismoEvidencia.findFirst.mockResolvedValue(null);
    await expect(service.assertAllowed(3, 1)).rejects.toThrow(
      'El organismo de evidencia no está permitido para este tipo de dispositivo',
    );
    expect(prisma.tipoDispositivoOrganismoEvidencia.findFirst.mock.calls[0]?.[0].where).toEqual({
      tipoDispositivoId: 3,
      evidenciaId: 1,
    });
  });
});

describe('DeviceEvidenceOrganismsController roles', () => {
  it('reserva la asociación y el retiro al administrador', () => {
    expect(
      Reflect.getMetadata(ROLES_KEY, DeviceEvidenceOrganismsController.prototype.assign),
    ).toEqual(['ADMIN']);
    expect(
      Reflect.getMetadata(ROLES_KEY, DeviceEvidenceOrganismsController.prototype.remove),
    ).toEqual(['ADMIN']);
    expect(
      Reflect.getMetadata(ROLES_KEY, DeviceEvidenceOrganismsController.prototype.findByDeviceType),
    ).toEqual(['ADMIN', 'SUPERVISOR', 'TECNICO']);
  });
});
