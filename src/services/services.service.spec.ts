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
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

const admin: AuthUser = {
  id: 1,
  nombre: 'Admin',
  email: 'admin@sifumiga.local',
  rol: 'ADMIN',
  sid: 'sid',
};

const technician: AuthUser = {
  id: 3,
  nombre: 'Tec',
  email: 'tec@sifumiga.local',
  rol: 'TECNICO',
  sid: 'sid',
};

const detail = {
  id: 10,
  folio: 'SRV-000001',
  estado: 'PROGRAMADO',
  inicio: new Date('2026-11-20T15:00:00.000Z'),
  fin: null,
  observaciones: 'Inspección periódica',
  instalacion: {
    id: 4,
    nombre: 'Planta Norte',
    activo: true,
    cliente: { id: 1, razonSocial: 'FumiCentro', activo: true },
  },
  tecnico: { id: 3, nombre: 'Tec' },
  tecnicos: [{ usuario: { id: 3, nombre: 'Tec', activo: true } }],
  dispositivos: [
    {
      estado: 'PENDIENTE',
      motivoOmision: null,
      dispositivo: {
        id: 7,
        codigo: 'INT-ROE-00015',
        ubicacion: 'Almacén A',
        estado: 'ACTIVO',
        tipo: {
          id: 2,
          codigo: 'INT_ROE',
          nombre: 'Interior Roedor',
          acciones: [],
          correctivas: [],
          cambios: [],
          condiciones: [],
          organismos: [],
          evidencias: [],
          plaguicidas: [],
        },
      },
    },
  ],
};

describe('ServicesService', () => {
  let service: ServicesService;
  let prisma: {
    instalacion: { findUnique: ReturnType<typeof vi.fn> };
    usuario: { findMany: ReturnType<typeof vi.fn> };
    dispositivo: { findMany: ReturnType<typeof vi.fn> };
    servicio: {
      findFirst: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findUniqueOrThrow: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    servicioTecnico: {
      deleteMany: ReturnType<typeof vi.fn>;
      createMany: ReturnType<typeof vi.fn>;
    };
    servicioDispositivo: {
      findMany: ReturnType<typeof vi.fn>;
      deleteMany: ReturnType<typeof vi.fn>;
      createMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    inspeccion: { findMany: ReturnType<typeof vi.fn> };
    auditoriaEvento: { create: ReturnType<typeof vi.fn> };
    $executeRaw: ReturnType<typeof vi.fn>;
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    prisma = {
      instalacion: { findUnique: vi.fn() },
      usuario: { findMany: vi.fn() },
      dispositivo: { findMany: vi.fn() },
      servicio: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        findUniqueOrThrow: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
        count: vi.fn(),
      },
      servicioTecnico: { deleteMany: vi.fn(), createMany: vi.fn() },
      servicioDispositivo: {
        findMany: vi.fn(),
        deleteMany: vi.fn(),
        createMany: vi.fn(),
        count: vi.fn(),
      },
      inspeccion: { findMany: vi.fn().mockResolvedValue([]) },
      auditoriaEvento: { create: vi.fn() },
      $executeRaw: vi.fn(),
      $transaction: vi.fn(),
    };
    prisma.$transaction.mockImplementation(async (input: unknown) => {
      if (typeof input === 'function') {
        return (input as (client: typeof prisma) => Promise<unknown>)(prisma);
      }
      return Promise.all(input as Promise<unknown>[]);
    });

    const moduleRef = await Test.createTestingModule({
      providers: [ServicesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ServicesService);
  });

  function allowReferences() {
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: true },
    });
    prisma.usuario.findMany.mockResolvedValue([
      { id: 3, activo: true, rol: { nombre: 'TECNICO' } },
    ]);
    prisma.dispositivo.findMany.mockResolvedValue([
      { id: 7, estado: 'ACTIVO', instalacionId: 4 },
    ]);
  }

  const createDto = {
    instalacionId: 4,
    inicio: '2026-11-20T15:00:00.000Z',
    tecnicoIds: [3],
    dispositivoIds: [7],
    observaciones: 'Inspección periódica',
  };

  it('crea un servicio programado con folio único', async () => {
    allowReferences();
    prisma.servicio.findFirst.mockResolvedValue(null);
    prisma.servicio.create.mockResolvedValue(detail);

    const created = await service.create(createDto);

    expect(created.estado).toBe('PROGRAMADO');
    expect(prisma.$executeRaw).toHaveBeenCalled();
    expect(prisma.servicio.create.mock.calls[0]?.[0].data).toMatchObject({
      folio: 'SRV-000001',
      estado: 'PROGRAMADO',
      tecnicoId: 3,
      dispositivos: { create: [{ dispositivoId: 7, estado: 'PENDIENTE' }] },
    });
  });

  it('incrementa el folio dentro del bloqueo', async () => {
    allowReferences();
    prisma.servicio.findFirst.mockResolvedValue({ folio: 'SRV-000001' });
    prisma.servicio.create.mockResolvedValue(detail);

    await service.create(createDto);

    expect(prisma.servicio.create.mock.calls[0]?.[0].data.folio).toBe('SRV-000002');
  });

  it('rechaza una instalación inexistente', async () => {
    prisma.instalacion.findUnique.mockResolvedValue(null);
    await expect(service.create(createDto)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza un cliente inactivo', async () => {
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: false },
    });
    await expect(service.create(createDto)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza un dispositivo de otra instalación', async () => {
    allowReferences();
    prisma.dispositivo.findMany.mockResolvedValue([
      { id: 7, estado: 'ACTIVO', instalacionId: 9 },
    ]);
    await expect(service.create(createDto)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza un dispositivo inactivo', async () => {
    allowReferences();
    prisma.dispositivo.findMany.mockResolvedValue([
      { id: 7, estado: 'INACTIVO', instalacionId: 4 },
    ]);
    await expect(service.create(createDto)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza un técnico inactivo', async () => {
    allowReferences();
    prisma.usuario.findMany.mockResolvedValue([
      { id: 3, activo: false, rol: { nombre: 'TECNICO' } },
    ]);
    await expect(service.create(createDto)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza un usuario que no es técnico', async () => {
    allowReferences();
    prisma.usuario.findMany.mockResolvedValue([
      { id: 3, activo: true, rol: { nombre: 'ADMIN' } },
    ]);
    await expect(service.create(createDto)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza técnicos duplicados', async () => {
    allowReferences();
    await expect(
      service.create({ ...createDto, tecnicoIds: [3, 3] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lista servicios filtrados', async () => {
    prisma.servicio.count.mockResolvedValue(1);
    prisma.servicio.findMany.mockResolvedValue([
      {
        id: 10,
        folio: 'SRV-000001',
        estado: 'PROGRAMADO',
        inicio: detail.inicio,
        fin: null,
        instalacion: {
          id: 4,
          nombre: 'Planta Norte',
          cliente: { id: 1, razonSocial: 'FumiCentro' },
        },
        tecnico: { id: 3, nombre: 'Tec' },
        tecnicos: [{ usuario: { id: 3, nombre: 'Tec' } }],
        _count: { dispositivos: 1 },
      },
    ]);

    const page = await service.findAll(
      {
        page: 1,
        pageSize: 10,
        sortBy: 'folio',
        order: 'asc',
        clienteId: 1,
        instalacionId: 4,
        estado: 'PROGRAMADO',
        folio: 'SRV-000001',
      },
      admin,
    );

    expect(page.data[0]?.totalDispositivos).toBe(1);
    expect(page.meta.total).toBe(1);
    expect(prisma.servicio.findMany.mock.calls[0]?.[0].where).toMatchObject({
      instalacionId: 4,
      estado: 'PROGRAMADO',
    });
  });

  it('limita al técnico a sus servicios', async () => {
    prisma.servicio.count.mockResolvedValue(0);
    prisma.servicio.findMany.mockResolvedValue([]);

    await service.findMine(
      { page: 1, pageSize: 10, sortBy: 'id', order: 'asc', estado: 'PROGRAMADO' },
      technician,
    );

    expect(prisma.servicio.findMany.mock.calls[0]?.[0].where).toMatchObject({
      estado: 'PROGRAMADO',
      OR: [{ tecnicoId: 3 }, { tecnicos: { some: { usuarioId: 3 } } }],
    });
  });

  it('rechaza que un técnico consulte servicios de otro', async () => {
    await expect(
      service.findAll(
        { page: 1, pageSize: 10, sortBy: 'id', order: 'asc', tecnicoId: 8 },
        technician,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rechaza el detalle de un servicio ajeno', async () => {
    prisma.servicio.findUnique.mockResolvedValue(detail);
    await expect(service.findOne(10, { ...technician, id: 8 })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('inicia un servicio programado', async () => {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado: 'PROGRAMADO',
      tecnicoId: 3,
      instalacionId: 4,
      tecnicos: [{ usuarioId: 3 }],
    });
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: true },
    });
    prisma.usuario.findMany.mockResolvedValue([{ activo: true }]);
    prisma.servicioDispositivo.count.mockResolvedValue(1);
    prisma.servicio.updateMany.mockResolvedValue({ count: 1 });
    prisma.servicio.findUniqueOrThrow.mockResolvedValue({ ...detail, estado: 'EN_PROCESO' });

    const started = await service.start(10, technician);

    expect(started.estado).toBe('EN_PROCESO');
    expect(prisma.auditoriaEvento.create.mock.calls[0]?.[0].data.accion).toBe('INICIAR');
  });

  it('rechaza iniciar sin dispositivos', async () => {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado: 'PROGRAMADO',
      tecnicoId: 3,
      instalacionId: 4,
      tecnicos: [{ usuarioId: 3 }],
    });
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: true },
    });
    prisma.usuario.findMany.mockResolvedValue([{ activo: true }]);
    prisma.servicioDispositivo.count.mockResolvedValue(0);

    await expect(service.start(10, admin)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza iniciar sin técnicos activos', async () => {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado: 'PROGRAMADO',
      tecnicoId: 3,
      instalacionId: 4,
      tecnicos: [],
    });
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: true },
    });
    prisma.usuario.findMany.mockResolvedValue([]);

    await expect(service.start(10, admin)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza iniciar dos veces', async () => {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado: 'PROGRAMADO',
      tecnicoId: 3,
      instalacionId: 4,
      tecnicos: [{ usuarioId: 3 }],
    });
    prisma.instalacion.findUnique.mockResolvedValue({
      activo: true,
      cliente: { activo: true },
    });
    prisma.usuario.findMany.mockResolvedValue([{ activo: true }]);
    prisma.servicioDispositivo.count.mockResolvedValue(1);
    prisma.servicio.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.start(10, admin)).rejects.toBeInstanceOf(ConflictException);
  });

  it('pausa y reanuda un servicio', async () => {
    prisma.servicio.findUnique
      .mockResolvedValueOnce({
        id: 10,
        estado: 'EN_PROCESO',
        tecnicoId: 3,
        instalacionId: 4,
        tecnicos: [{ usuarioId: 3 }],
      })
      .mockResolvedValueOnce({
        id: 10,
        estado: 'PAUSADO',
        tecnicoId: 3,
        instalacionId: 4,
        tecnicos: [{ usuarioId: 3 }],
      });
    prisma.servicio.updateMany.mockResolvedValue({ count: 1 });
    prisma.servicio.findUniqueOrThrow
      .mockResolvedValueOnce({ ...detail, estado: 'PAUSADO' })
      .mockResolvedValueOnce({ ...detail, estado: 'EN_PROCESO' });

    const paused = await service.pause(10, technician);
    const resumed = await service.resume(10, technician);

    expect(paused.estado).toBe('PAUSADO');
    expect(resumed.estado).toBe('EN_PROCESO');
    expect(prisma.servicioDispositivo.deleteMany).not.toHaveBeenCalled();
  });

  it('rechaza una transición inválida', async () => {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado: 'PROGRAMADO',
      tecnicoId: 3,
      instalacionId: 4,
      tecnicos: [{ usuarioId: 3 }],
    });

    await expect(service.pause(10, admin)).rejects.toBeInstanceOf(ConflictException);
  });

  it('cancela un servicio programado sin borrar sus asignaciones', async () => {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado: 'PROGRAMADO',
      tecnicoId: 3,
      instalacionId: 4,
      tecnicos: [{ usuarioId: 3 }],
    });
    prisma.servicio.updateMany.mockResolvedValue({ count: 1 });
    prisma.servicio.findUniqueOrThrow.mockResolvedValue({ ...detail, estado: 'CANCELADO' });

    const cancelled = await service.cancel(
      10,
      { motivo: 'El cliente reprogramó la visita' },
      admin,
    );

    expect(cancelled.estado).toBe('CANCELADO');
    expect(prisma.servicioTecnico.deleteMany).not.toHaveBeenCalled();
    expect(prisma.servicioDispositivo.deleteMany).not.toHaveBeenCalled();
    expect(prisma.auditoriaEvento.create.mock.calls[0]?.[0].data).toMatchObject({
      usuarioId: 1,
      accion: 'CANCELAR',
      entidad: 'Servicio',
    });
  });

  it('consulta los dispositivos pendientes', async () => {
    prisma.servicio.findUnique.mockResolvedValue(detail);

    const devices = await service.listDevices(10, technician);

    expect(devices[0]).toMatchObject({
      codigo: 'INT-ROE-00015',
      revision: 'PENDIENTE',
    });
  });

  it('calcula el avance sin contar borradores', async () => {
    prisma.servicio.findUnique.mockResolvedValue(detail);
    prisma.servicioDispositivo.findMany.mockResolvedValue([
      { dispositivoId: 7, estado: 'PENDIENTE' },
      { dispositivoId: 8, estado: 'OMITIDO' },
      { dispositivoId: 9, estado: 'PENDIENTE' },
    ]);
    prisma.inspeccion.findMany.mockResolvedValue([
      { dispositivoId: 7 },
      { dispositivoId: 99 },
    ]);

    const progress = await service.progress(10, admin);

    expect(progress).toEqual({
      servicioId: 10,
      totalDispositivos: 3,
      revisados: 1,
      pendientes: 1,
      omitidos: 1,
      avance: 33.33,
    });
  });

  it('no retira dispositivos que ya tienen inspecciones', async () => {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado: 'EN_PROCESO',
      tecnicoId: 3,
      instalacionId: 4,
      tecnicos: [{ usuarioId: 3 }],
    });
    prisma.inspeccion.findMany.mockResolvedValue([{ dispositivoId: 7 }]);

    await expect(service.assignDevices(10, { dispositivoIds: [] })).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.servicioDispositivo.deleteMany).not.toHaveBeenCalled();
  });

  it('rechaza cambios, reanudación y cancelación de un servicio finalizado', async () => {
    prisma.servicio.findUnique.mockResolvedValue({
      id: 10,
      estado: 'FINALIZADO',
      tecnicoId: 3,
      instalacionId: 4,
      tecnicos: [{ usuarioId: 3 }],
    });

    await expect(service.update(10, { observaciones: 'Cambio posterior' })).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(service.resume(10, admin)).rejects.toBeInstanceOf(ConflictException);
    await expect(
      service.cancel(10, { motivo: 'Intento posterior al cierre' }, admin),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('reserva la creación al administrador', () => {
    expect(Reflect.getMetadata(ROLES_KEY, ServicesController.prototype.create)).toEqual([
      'ADMIN',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, ServicesController.prototype.cancel)).toEqual([
      'ADMIN',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, ServicesController.prototype.start)).toEqual([
      'ADMIN',
      'TECNICO',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, ServicesController.prototype.findAll)).toEqual([
      'ADMIN',
      'SUPERVISOR',
      'TECNICO',
    ]);
  });
});
