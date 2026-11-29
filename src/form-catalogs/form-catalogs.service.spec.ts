import 'reflect-metadata';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validate } from 'class-validator';
import { ROLES_KEY } from '../auth/roles.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CambiosController } from './cambios.controller.js';
import { CambiosService } from './cambios.service.js';
import { DeviceTypeCatalogsController } from './device-type-catalogs.controller.js';
import { DeviceTypeCatalogsService } from './device-type-catalogs.service.js';
import { DeviceTypesController } from './device-types.controller.js';
import { DeviceTypesService } from './device-types.service.js';
import { CreateCambioDto } from './dto/cambio.dto.js';
import { CreateOrganismFamilyDto } from './dto/organism-family.dto.js';
import { OrganismFamiliesController } from './organism-families.controller.js';
import { OrganismFamiliesService } from './organism-families.service.js';

function roles(method: object) {
  return Reflect.getMetadata(ROLES_KEY, method) as string[];
}

describe('OrganismFamiliesService', () => {
  let service: OrganismFamiliesService;
  const prisma = {
    organismoFamilia: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    organismo: { count: vi.fn() },
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [OrganismFamiliesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(OrganismFamiliesService);
  });

  it('crea una familia', async () => {
    prisma.organismoFamilia.findFirst.mockResolvedValue(null);
    prisma.organismoFamilia.create.mockResolvedValue({ id: 1, nombre: 'LEPIDOPTEROS' });
    await expect(service.create({ nombre: ' LEPIDOPTEROS ' })).resolves.toEqual({
      id: 1,
      nombre: 'LEPIDOPTEROS',
    });
  });

  it('rechaza un nombre duplicado', async () => {
    prisma.organismoFamilia.findFirst.mockResolvedValue({ id: 2 });
    await expect(service.create({ nombre: 'VARIOS' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('no elimina una familia con organismos', async () => {
    prisma.organismoFamilia.findUnique.mockResolvedValue({ id: 1, nombre: 'VARIOS' });
    prisma.organismo.count.mockResolvedValue(3);
    await expect(service.remove(1)).rejects.toBeInstanceOf(ConflictException);
  });

  it('responde 404 si la familia no existe', async () => {
    prisma.organismoFamilia.findUnique.mockResolvedValue(null);
    await expect(service.findOne(9)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('pagina el listado', async () => {
    prisma.organismoFamilia.count.mockResolvedValue(1);
    prisma.organismoFamilia.findMany.mockResolvedValue([{ id: 1, nombre: 'VARIOS' }]);
    const page = await service.findAll({ page: 1, pageSize: 20 });
    expect(page.meta).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });
  });
});

describe('CambiosService', () => {
  let service: CambiosService;
  const prisma = {
    cambio: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    inspeccionCambio: { count: vi.fn() },
    tipoDispositivoCambio: { count: vi.fn() },
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [CambiosService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CambiosService);
  });

  it('crea un cambio y normaliza el código', async () => {
    prisma.cambio.create.mockResolvedValue({ id: 5, codigo: 'C/GS', nombre: 'Cebo o goma sucia' });
    await service.create({ codigo: 'c/gs', nombre: 'Cebo o goma sucia' });
    expect(prisma.cambio.create).toHaveBeenCalledWith({
      data: { codigo: 'C/GS', nombre: 'Cebo o goma sucia' },
      select: { id: true, codigo: true, nombre: true },
    });
  });

  it('traduce un código duplicado a 409', async () => {
    prisma.cambio.create.mockRejectedValue({ code: 'P2002' });
    await expect(service.create({ codigo: 'GS', nombre: 'Goma sucia' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('no elimina un cambio usado en inspecciones', async () => {
    prisma.cambio.findUnique.mockResolvedValue({ id: 1, codigo: 'GS', nombre: 'Goma sucia' });
    prisma.inspeccionCambio.count.mockResolvedValue(1);
    prisma.tipoDispositivoCambio.count.mockResolvedValue(0);
    await expect(service.remove(1)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.cambio.delete).not.toHaveBeenCalled();
  });

  it('rechaza un código con caracteres no permitidos', async () => {
    const dto = new CreateCambioDto();
    dto.codigo = 'GS ';
    dto.nombre = 'Goma sucia';
    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'codigo')).toBe(true);
  });
});

describe('DeviceTypeCatalogsService', () => {
  let service: DeviceTypeCatalogsService;
  const prisma = {
    tipoDispositivo: { findUnique: vi.fn() },
    organismo: { findUnique: vi.fn() },
    tipoDispositivoOrganismo: { findFirst: vi.fn(), create: vi.fn(), findUnique: vi.fn() },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [DeviceTypeCatalogsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(DeviceTypeCatalogsService);
  });

  it('rechaza un tipo de dispositivo inexistente', async () => {
    prisma.tipoDispositivo.findUnique.mockResolvedValue(null);
    await expect(service.createOrganism(9, 1)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza un organismo inexistente', async () => {
    prisma.tipoDispositivo.findUnique.mockResolvedValue({ id: 1 });
    prisma.organismo.findUnique.mockResolvedValue(null);
    await expect(service.createOrganism(1, 9)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza una relación duplicada', async () => {
    prisma.tipoDispositivo.findUnique.mockResolvedValue({ id: 1 });
    prisma.organismo.findUnique.mockResolvedValue({ id: 2 });
    prisma.tipoDispositivoOrganismo.findFirst.mockResolvedValue({ id: 4 });
    await expect(service.createOrganism(1, 2)).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('DeviceTypesService', () => {
  let service: DeviceTypesService;
  const prisma = {
    tipoDispositivo: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [DeviceTypesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(DeviceTypesService);
  });

  it('lista el catálogo completo aunque no existan dispositivos', async () => {
    prisma.tipoDispositivo.count.mockResolvedValue(3);
    prisma.tipoDispositivo.findMany.mockResolvedValue([
      { id: 3, codigo: 'EXT_ROE', nombre: 'Exterior Roedor' },
      { id: 2, codigo: 'INT_ROE', nombre: 'Interior Roedor' },
      { id: 1, codigo: 'INT_VOL', nombre: 'Interior Volador' },
    ]);

    const page = await service.findAll({ page: 1, pageSize: 20 });

    expect(page.data).toHaveLength(3);
    expect(page.meta).toEqual({ page: 1, pageSize: 20, total: 3, totalPages: 1 });
    expect(prisma.tipoDispositivo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
        orderBy: [{ codigo: 'asc' }, { id: 'asc' }],
      }),
    );
  });

  it('devuelve una página vacía cuando el catálogo no tiene registros', async () => {
    prisma.tipoDispositivo.count.mockResolvedValue(0);
    prisma.tipoDispositivo.findMany.mockResolvedValue([]);

    await expect(service.findAll({ page: 1, pageSize: 20 })).resolves.toEqual({
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });
  });
});

describe('permisos de catálogos de formulario', () => {
  it('reserva la escritura a ADMIN y la lectura a los tres roles', () => {
    expect(roles(OrganismFamiliesController.prototype.create)).toEqual(['ADMIN']);
    expect(roles(OrganismFamiliesController.prototype.findAll)).toEqual([
      'ADMIN',
      'SUPERVISOR',
      'TECNICO',
    ]);
    expect(roles(CambiosController.prototype.remove)).toEqual(['ADMIN']);
    expect(roles(DeviceTypeCatalogsController.prototype.createOrganism)).toEqual(['ADMIN']);
    expect(roles(DeviceTypeCatalogsController.prototype.listOrganisms)).toEqual([
      'ADMIN',
      'SUPERVISOR',
      'TECNICO',
    ]);
    expect(roles(DeviceTypesController.prototype.findAll)).toEqual([
      'ADMIN',
      'SUPERVISOR',
      'TECNICO',
    ]);
  });

  it('exige nombre en la familia', async () => {
    const dto = new CreateOrganismFamilyDto();
    dto.nombre = 'A';
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
