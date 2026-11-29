import 'reflect-metadata';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ROLES_KEY } from '../auth/roles.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { InstallationsController } from './installations.controller.js';
import { InstallationsService } from './installations.service.js';

const installation = {
  id: 4,
  clienteId: 1,
  nombre: 'Planta Norte',
  direccion: 'Av. Industria 120',
  contactoNombre: 'Laura Méndez',
  activo: true,
};

describe('InstallationsService', () => {
  let service: InstallationsService;
  let prisma: {
    cliente: { findUnique: ReturnType<typeof vi.fn> };
    instalacion: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    dispositivo: { count: ReturnType<typeof vi.fn> };
    servicio: { count: ReturnType<typeof vi.fn> };
    inspeccion: { count: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    prisma = {
      cliente: { findUnique: vi.fn() },
      instalacion: {
        create: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
      },
      dispositivo: { count: vi.fn().mockResolvedValue(0) },
      servicio: { count: vi.fn().mockResolvedValue(0) },
      inspeccion: { count: vi.fn().mockResolvedValue(0) },
      $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        InstallationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(InstallationsService);
  });

  it('crea una instalación de un cliente activo', async () => {
    prisma.cliente.findUnique.mockResolvedValue({ activo: true });
    prisma.instalacion.create.mockResolvedValue(installation);

    const created = await service.create({
      clienteId: 1,
      nombre: installation.nombre,
      direccion: installation.direccion,
      contactoNombre: installation.contactoNombre,
    });

    expect(created.clienteId).toBe(1);
    expect(prisma.instalacion.create.mock.calls[0]?.[0].data.activo).toBe(true);
  });

  it('rechaza un cliente inexistente', async () => {
    prisma.cliente.findUnique.mockResolvedValue(null);

    await expect(
      service.create({
        clienteId: 99,
        nombre: 'Bodega',
        direccion: 'Calle 1',
        contactoNombre: 'Ana',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza un cliente inactivo', async () => {
    prisma.cliente.findUnique.mockResolvedValue({ activo: false });

    await expect(
      service.create({
        clienteId: 1,
        nombre: 'Bodega',
        direccion: 'Calle 1',
        contactoNombre: 'Ana',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('consulta las instalaciones de un cliente', async () => {
    prisma.cliente.findUnique.mockResolvedValue({ id: 1 });
    prisma.instalacion.count.mockResolvedValue(1);
    prisma.instalacion.findMany.mockResolvedValue([installation]);

    const page = await service.findByClient(1, {
      page: 1,
      pageSize: 10,
      sortBy: 'id',
      order: 'asc',
      activo: true,
    });

    expect(page.data).toHaveLength(1);
    expect(prisma.instalacion.findMany.mock.calls[0]?.[0].where).toMatchObject({
      clienteId: 1,
      activo: true,
    });
  });

  it('actualiza el nombre sin cambiar el cliente', async () => {
    prisma.instalacion.findUnique.mockResolvedValue({ id: 4, clienteId: 1 });
    prisma.instalacion.update.mockResolvedValue({ ...installation, nombre: 'Planta Sur' });

    const updated = await service.update(4, { nombre: 'Planta Sur' });

    expect(updated.nombre).toBe('Planta Sur');
    expect(prisma.dispositivo.count).not.toHaveBeenCalled();
  });

  it('rechaza el cambio de propietario cuando hay historial', async () => {
    prisma.instalacion.findUnique.mockResolvedValue({ id: 4, clienteId: 1 });
    prisma.dispositivo.count.mockResolvedValue(2);

    await expect(service.update(4, { clienteId: 8 })).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.instalacion.update).not.toHaveBeenCalled();
  });

  it('desactiva una instalación', async () => {
    prisma.instalacion.findUnique.mockResolvedValue({
      id: 4,
      cliente: { activo: true },
    });
    prisma.instalacion.update.mockResolvedValue({ ...installation, activo: false });

    const updated = await service.updateStatus(4, { activo: false });

    expect(updated.activo).toBe(false);
  });

  it('rechaza activar una instalación de un cliente inactivo', async () => {
    prisma.instalacion.findUnique.mockResolvedValue({
      id: 4,
      cliente: { activo: false },
    });

    await expect(service.updateStatus(4, { activo: true })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('reserva la creación al rol ADMIN', () => {
    const roles = Reflect.getMetadata(
      ROLES_KEY,
      InstallationsController.prototype.create,
    );
    expect(roles).toEqual(['ADMIN']);
  });
});
