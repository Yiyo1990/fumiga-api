import 'reflect-metadata';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthUser } from '../auth/current-user.js';
import { ROLES_KEY } from '../auth/roles.js';
import { DeviceEvidenceOrganismsService } from '../device-evidence-organisms/device-evidence-organisms.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateInspectionEvidenceDto } from './dto/create-inspection-evidence.dto.js';
import { InspectionEvidencesController } from './inspection-evidences.controller.js';
import { InspectionEvidencesService } from './inspection-evidences.service.js';

const technician: AuthUser = {
  id: 3,
  nombre: 'Tec',
  email: 'tec@sifumiga.local',
  rol: 'TECNICO',
  sid: 'sid',
};
const outsider: AuthUser = { ...technician, id: 8 };
const supervisor: AuthUser = { ...technician, id: 2, rol: 'SUPERVISOR' };

const saved = {
  id: 4,
  inspeccionId: 20,
  cantidad: 2,
  organismoEvidencia: { id: 1, codigo: 'CR', nombre: 'Consumo por roedor' },
};

function inspection(estadoServicio: string, estadoInspeccion = 'BORRADOR') {
  return {
    id: 20,
    estado: estadoInspeccion,
    servicioId: 10,
    dispositivoId: 7,
    servicio: {
      estado: estadoServicio,
      tecnicoId: 3,
      tecnicos: [{ usuarioId: 3 }],
    },
    dispositivo: { tipoId: 3 },
  };
}

describe('InspectionEvidencesService', () => {
  let service: InspectionEvidencesService;
  const prisma = {
    inspeccion: { findUnique: vi.fn() },
    servicioDispositivo: { findFirst: vi.fn() },
    inspeccionEvidencia: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const allowance = { assertAllowed: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    allowance.assertAllowed.mockResolvedValue(undefined);
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    const moduleRef = await Test.createTestingModule({
      providers: [
        InspectionEvidencesService,
        { provide: PrismaService, useValue: prisma },
        { provide: DeviceEvidenceOrganismsService, useValue: allowance },
      ],
    }).compile();
    service = moduleRef.get(InspectionEvidencesService);
  });

  it('crea una evidencia válida', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('EN_PROCESO'));
    prisma.inspeccionEvidencia.create.mockResolvedValue(saved);
    await expect(
      service.create(20, { organismoEvidenciaId: 1, cantidad: 2 }, technician),
    ).resolves.toEqual(saved);
    expect(allowance.assertAllowed).toHaveBeenCalledWith(3, 1);
  });

  it('rechaza un organismo no permitido', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('EN_PROCESO'));
    allowance.assertAllowed.mockRejectedValue(
      new BadRequestException(
        'El organismo de evidencia no está permitido para este tipo de dispositivo',
      ),
    );
    await expect(
      service.create(20, { organismoEvidenciaId: 9, cantidad: 1 }, technician),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.inspeccionEvidencia.create).not.toHaveBeenCalled();
  });

  it('rechaza una inspección inexistente', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(null);
    await expect(
      service.create(99, { organismoEvidenciaId: 1, cantidad: 1 }, technician),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza una inspección completada', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('EN_PROCESO', 'COMPLETADA'));
    await expect(
      service.create(20, { organismoEvidenciaId: 1, cantidad: 1 }, technician),
    ).rejects.toThrow('La inspección ya no se puede modificar');
  });

  it('rechaza un servicio pausado', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('PAUSADO'));
    await expect(
      service.create(20, { organismoEvidenciaId: 1, cantidad: 1 }, technician),
    ).rejects.toThrow('El servicio está pausado');
  });

  it('rechaza un servicio finalizado', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('FINALIZADO'));
    await expect(
      service.create(20, { organismoEvidenciaId: 1, cantidad: 1 }, technician),
    ).rejects.toThrow('El servicio está finalizado');
  });

  it('actualiza una evidencia del borrador', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('EN_PROCESO'));
    prisma.inspeccionEvidencia.findFirst.mockResolvedValue({ id: 4, organismoEvidenciaId: 1 });
    prisma.inspeccionEvidencia.update.mockResolvedValue({ ...saved, cantidad: 5 });
    await expect(service.update(20, 4, { cantidad: 5 }, technician)).resolves.toMatchObject({
      cantidad: 5,
    });
    expect(prisma.inspeccionEvidencia.update.mock.calls[0]?.[0].data).toEqual({ cantidad: 5 });
  });

  it('retira una evidencia de un borrador', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('EN_PROCESO'));
    prisma.inspeccionEvidencia.findFirst.mockResolvedValue({ id: 4, organismoEvidenciaId: 1 });
    await expect(service.remove(20, 4, technician)).resolves.toEqual({ id: 4, inspeccionId: 20 });
    expect(prisma.inspeccionEvidencia.delete).toHaveBeenCalledWith({ where: { id: 4 } });
  });

  it('rechaza a un técnico no asignado', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('EN_PROCESO'));
    await expect(
      service.create(20, { organismoEvidenciaId: 1, cantidad: 1 }, outsider),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('consulta evidencias históricas de una inspección completada', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue(inspection('FINALIZADO', 'COMPLETADA'));
    prisma.inspeccionEvidencia.findMany.mockResolvedValue([saved]);
    await expect(service.findAll(20, supervisor)).resolves.toEqual([saved]);
    expect(prisma.inspeccionEvidencia.create).not.toHaveBeenCalled();
  });

  it('rechaza una cantidad negativa', async () => {
    const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
    await expect(
      pipe.transform(
        { organismoEvidenciaId: 1, cantidad: -1 },
        { type: 'body', metatype: CreateInspectionEvidenceDto },
      ),
    ).rejects.toBeTruthy();
  });
});

describe('InspectionEvidencesController roles', () => {
  it('permite consultar al supervisor y capturar solo a administrador y técnico', () => {
    expect(Reflect.getMetadata(ROLES_KEY, InspectionEvidencesController.prototype.findAll)).toEqual([
      'ADMIN',
      'SUPERVISOR',
      'TECNICO',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, InspectionEvidencesController.prototype.create)).toEqual([
      'ADMIN',
      'TECNICO',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, InspectionEvidencesController.prototype.remove)).toEqual([
      'ADMIN',
      'TECNICO',
    ]);
  });
});
