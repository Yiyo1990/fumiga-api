import 'reflect-metadata';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validate } from 'class-validator';
import { ROLES_KEY } from '../auth/roles.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ClientsController } from './clients.controller.js';
import { ClientsService } from './clients.service.js';
import { CreateClientDto } from './dto/create-client.dto.js';

const client = {
  id: 1,
  razonSocial: 'Fumigaciones del Centro SA de CV',
  nombreComercial: 'FumiCentro',
  rfc: 'FCE010101ABC',
  telefono: '5512345678',
  email: 'contacto@fumicentro.mx',
  activo: true,
};

describe('ClientsService', () => {
  let service: ClientsService;
  let prisma: {
    cliente: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    prisma = {
      cliente: {
        create: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
      },
      $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [ClientsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ClientsService);
  });

  it('crea un cliente activo por defecto', async () => {
    prisma.cliente.create.mockResolvedValue(client);

    const created = await service.create({
      razonSocial: client.razonSocial,
      nombreComercial: client.nombreComercial,
      rfc: 'fce010101abc',
      telefono: client.telefono,
      email: 'Contacto@FumiCentro.mx',
    });

    expect(created.activo).toBe(true);
    expect(prisma.cliente.create.mock.calls[0]?.[0].data).toMatchObject({
      rfc: 'FCE010101ABC',
      email: 'contacto@fumicentro.mx',
      activo: true,
    });
  });

  it('rechaza un RFC inválido en el DTO', async () => {
    const dto = new CreateClientDto();
    dto.razonSocial = 'Empresa';
    dto.nombreComercial = 'Empresa';
    dto.rfc = '123';
    dto.telefono = '5512345678';
    dto.email = 'a@b.com';

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'rfc')).toBe(true);
  });

  it('traduce un RFC duplicado si la base reporta conflicto único', async () => {
    prisma.cliente.create.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.create({
        razonSocial: client.razonSocial,
        nombreComercial: client.nombreComercial,
        rfc: client.rfc,
        telefono: client.telefono,
        email: client.email,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('lista clientes con paginación', async () => {
    prisma.cliente.count.mockResolvedValue(1);
    prisma.cliente.findMany.mockResolvedValue([client]);

    const page = await service.findAll({
      page: 1,
      pageSize: 10,
      sortBy: 'razonSocial',
      order: 'asc',
    });

    expect(page.meta).toEqual({ page: 1, pageSize: 10, total: 1, totalPages: 1 });
    expect(page.data).toHaveLength(1);
  });

  it('responde 404 si el cliente no existe', async () => {
    prisma.cliente.findUnique.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('actualiza solo los campos enviados', async () => {
    prisma.cliente.findUnique.mockResolvedValue({ id: 1 });
    prisma.cliente.update.mockResolvedValue({ ...client, nombreComercial: 'Centro' });

    const updated = await service.update(1, { nombreComercial: 'Centro' });

    expect(updated.nombreComercial).toBe('Centro');
    expect(prisma.cliente.update.mock.calls[0]?.[0].data).toEqual({
      nombreComercial: 'Centro',
    });
  });

  it('desactiva un cliente sin borrar instalaciones', async () => {
    prisma.cliente.findUnique.mockResolvedValue({ id: 1 });
    prisma.cliente.update.mockResolvedValue({ ...client, activo: false });

    const updated = await service.updateStatus(1, { activo: false });

    expect(updated.activo).toBe(false);
    expect(prisma.cliente.update.mock.calls[0]?.[0].data).toEqual({ activo: false });
  });

  it('reserva la creación al rol ADMIN', () => {
    const roles = Reflect.getMetadata(ROLES_KEY, ClientsController.prototype.create);
    expect(roles).toEqual(['ADMIN']);
  });
});
