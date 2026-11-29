import 'reflect-metadata';
import { ConflictException, NotFoundException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validate } from 'class-validator';
import type { AuthUser } from '../auth/current-user.js';
import { ROLES_KEY } from '../auth/roles.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEvidenceOrganismDto } from './dto/create-evidence-organism.dto.js';
import { EvidenceOrganismsController } from './evidence-organisms.controller.js';
import { EvidenceOrganismsService } from './evidence-organisms.service.js';

const admin: AuthUser = {
  id: 1,
  nombre: 'Admin',
  email: 'admin@sifumiga.local',
  rol: 'ADMIN',
  sid: 'sid',
};
const technician: AuthUser = { ...admin, id: 3, rol: 'TECNICO' };

describe('EvidenceOrganismsService', () => {
  let service: EvidenceOrganismsService;
  const prisma = {
    organismoEvidencia: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [EvidenceOrganismsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(EvidenceOrganismsService);
  });

  it('lista el catálogo', async () => {
    prisma.organismoEvidencia.count.mockResolvedValue(1);
    prisma.organismoEvidencia.findMany.mockResolvedValue([
      { id: 1, codigo: 'CR', nombre: 'Consumo por roedor' },
    ]);
    const page = await service.findAll(admin, { page: 1, pageSize: 20 });
    expect(page.data).toEqual([{ id: 1, codigo: 'CR', nombre: 'Consumo por roedor' }]);
    expect(page.meta.total).toBe(1);
    expect(prisma.organismoEvidencia.findMany.mock.calls[0]?.[0].where).toEqual({});
  });

  it('limita el listado del técnico a organismos ya permitidos', async () => {
    prisma.organismoEvidencia.count.mockResolvedValue(0);
    prisma.organismoEvidencia.findMany.mockResolvedValue([]);
    await service.findAll(technician, { page: 1, pageSize: 20 });
    expect(prisma.organismoEvidencia.findMany.mock.calls[0]?.[0].where).toEqual({
      tipos: { some: {} },
    });
  });

  it('consulta un organismo', async () => {
    prisma.organismoEvidencia.findUnique.mockResolvedValue({
      id: 2,
      codigo: 'CI',
      nombre: 'Consumo por insecto',
      _count: { tipos: 1 },
    });
    await expect(service.findOne(2, technician)).resolves.toEqual({
      id: 2,
      codigo: 'CI',
      nombre: 'Consumo por insecto',
    });
  });

  it('oculta al técnico un organismo sin asociaciones', async () => {
    prisma.organismoEvidencia.findUnique.mockResolvedValue({
      id: 4,
      codigo: 'XX',
      nombre: 'Sin uso',
      _count: { tipos: 0 },
    });
    await expect(service.findOne(4, technician)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('crea un organismo normalizando el código', async () => {
    prisma.organismoEvidencia.create.mockResolvedValue({
      id: 1,
      codigo: 'CR',
      nombre: 'Consumo por roedor',
    });
    await service.create({ codigo: ' cr ', nombre: ' Consumo por roedor ' });
    expect(prisma.organismoEvidencia.create.mock.calls[0]?.[0].data).toEqual({
      codigo: 'CR',
      nombre: 'Consumo por roedor',
    });
  });

  it('rechaza un código duplicado', async () => {
    prisma.organismoEvidencia.create.mockRejectedValue({ code: 'P2002' });
    await expect(
      service.create({ codigo: 'CR', nombre: 'Consumo por roedor' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('actualiza el nombre sin cambiar el id', async () => {
    prisma.organismoEvidencia.findUnique.mockResolvedValue({ id: 1 });
    prisma.organismoEvidencia.update.mockResolvedValue({
      id: 1,
      codigo: 'CR',
      nombre: 'Consumo de roedor',
    });
    const updated = await service.update(1, { nombre: 'Consumo de roedor' });
    expect(updated.id).toBe(1);
    expect(prisma.organismoEvidencia.update.mock.calls[0]?.[0].where).toEqual({ id: 1 });
  });

  it('rechaza datos inválidos del DTO', async () => {
    const dto = new CreateEvidenceOrganismDto();
    dto.codigo = 'CR ROE';
    dto.nombre = 'A';
    const errors = await validate(dto);
    expect(errors.map((error) => error.property).sort()).toEqual(['codigo', 'nombre']);
  });

  it('rechaza propiedades desconocidas', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
    await expect(
      pipe.transform(
        { codigo: 'CR', nombre: 'Consumo por roedor', id: 9 },
        { type: 'body', metatype: CreateEvidenceOrganismDto },
      ),
    ).rejects.toBeTruthy();
  });
});

describe('EvidenceOrganismsController roles', () => {
  it('reserva la administración al administrador y la consulta a los tres roles', () => {
    expect(Reflect.getMetadata(ROLES_KEY, EvidenceOrganismsController.prototype.create)).toEqual([
      'ADMIN',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, EvidenceOrganismsController.prototype.update)).toEqual([
      'ADMIN',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, EvidenceOrganismsController.prototype.findAll)).toEqual([
      'ADMIN',
      'SUPERVISOR',
      'TECNICO',
    ]);
  });
});
