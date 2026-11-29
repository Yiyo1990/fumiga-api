import 'reflect-metadata';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validate } from 'class-validator';
import type { AuthUser } from '../auth/current-user.js';
import { AppConfigService } from '../config/app-config.service.js';
import { ROLES_KEY } from '../auth/roles.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganismLineDto } from './dto/inspection-lines.dto.js';
import { InspectionValidationService } from './inspection-validation.service.js';
import { InspectionsController } from './inspections.controller.js';
import { InspectionsService } from './inspections.service.js';

const technician: AuthUser = {
  id: 3,
  nombre: 'Tec',
  email: 'tec@sifumiga.local',
  rol: 'TECNICO',
  sid: 'sid',
};

const outsider: AuthUser = { ...technician, id: 8 };
const token = 'a'.repeat(43);

const running = {
  id: 10,
  estado: 'EN_PROCESO',
  instalacionId: 4,
  tecnicoId: 3,
  tecnicos: [{ usuarioId: 3 }],
};

const device = {
  id: 7,
  codigo: 'INT-ROE-00015',
  ubicacion: 'Almacén A',
  estado: 'ACTIVO',
  instalacionId: 4,
  tipo: { codigo: 'INT_ROE', nombre: 'Interior Roedor' },
};

describe('InspectionsService', () => {
  let service: InspectionsService;
  const validation = {
    assertFormType: vi.fn((code: string) => code),
    assertDraft: vi.fn(),
    assertComplete: vi.fn(),
  };
  let prisma: {
    servicio: {
      findUnique: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    dispositivo: { findUnique: ReturnType<typeof vi.fn> };
    servicioDispositivo: {
      findFirst: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
    inspeccion: {
      findFirst: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findUniqueOrThrow: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    inspeccionOrganismo: {
      deleteMany: ReturnType<typeof vi.fn>;
      createMany: ReturnType<typeof vi.fn>;
    };
    inspeccionAccion: { deleteMany: ReturnType<typeof vi.fn>; createMany: ReturnType<typeof vi.fn> };
    inspeccionCondicion: { deleteMany: ReturnType<typeof vi.fn>; createMany: ReturnType<typeof vi.fn> };
    inspeccionCorrectiva: { deleteMany: ReturnType<typeof vi.fn>; createMany: ReturnType<typeof vi.fn> };
    inspeccionCambio: { deleteMany: ReturnType<typeof vi.fn>; createMany: ReturnType<typeof vi.fn> };
    inspeccionEvidencia: { deleteMany: ReturnType<typeof vi.fn>; createMany: ReturnType<typeof vi.fn> };
    aplicacionProducto: { deleteMany: ReturnType<typeof vi.fn>; createMany: ReturnType<typeof vi.fn> };
    $executeRaw: ReturnType<typeof vi.fn>;
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    validation.assertFormType.mockImplementation((code: string) => code);
    validation.assertDraft.mockReset();
    validation.assertComplete.mockReset();
    prisma = {
      servicio: { findUnique: vi.fn(), count: vi.fn() },
      dispositivo: { findUnique: vi.fn() },
      servicioDispositivo: { findFirst: vi.fn(), updateMany: vi.fn() },
      inspeccion: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        findUniqueOrThrow: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
      },
      inspeccionOrganismo: { deleteMany: vi.fn(), createMany: vi.fn() },
      inspeccionAccion: { deleteMany: vi.fn(), createMany: vi.fn() },
      inspeccionCondicion: { deleteMany: vi.fn(), createMany: vi.fn() },
      inspeccionCorrectiva: { deleteMany: vi.fn(), createMany: vi.fn() },
      inspeccionCambio: { deleteMany: vi.fn(), createMany: vi.fn() },
      inspeccionEvidencia: { deleteMany: vi.fn(), createMany: vi.fn() },
      aplicacionProducto: { deleteMany: vi.fn(), createMany: vi.fn() },
      $executeRaw: vi.fn(),
      $transaction: vi.fn(async (input: unknown) => {
        if (typeof input === 'function') {
          return (input as (client: typeof prisma) => Promise<unknown>)(prisma);
        }
        return Promise.all(input as Promise<unknown>[]);
      }),
    };
    prisma.servicio.findUnique.mockResolvedValue(running);
    const moduleRef = await Test.createTestingModule({
      providers: [
        InspectionsService,
        { provide: PrismaService, useValue: prisma },
        { provide: InspectionValidationService, useValue: validation },
        { provide: AppConfigService, useValue: { frontendBaseUrl: 'http://localhost:4200' } },
      ],
    }).compile();
    service = moduleRef.get(InspectionsService);
  });

  function allowScan() {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue(device);
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    prisma.inspeccion.findFirst.mockResolvedValue(null);
  }

  it('valida un QR y no crea una inspección', async () => {
    allowScan();

    const result = await service.scan(10, { qrToken: token }, technician);

    expect(result.tipoFormulario).toBe('INT_ROE');
    expect(result.inspeccion).toEqual({ id: null, estado: 'PENDIENTE' });
    expect(prisma.inspeccion.create).not.toHaveBeenCalled();
  });

  it('acepta la URL configurada del QR', async () => {
    allowScan();
    await service.scan(
      10,
      { qrToken: `http://localhost:4200/scan/${token}` },
      technician,
    );
    expect(prisma.dispositivo.findUnique.mock.calls[0]?.[0].where).toEqual({ qrToken: token });
  });

  it('rechaza un token inexistente', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue(null);
    await expect(service.scan(10, { qrToken: token }, technician)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rechaza un dispositivo inactivo', async () => {
    allowScan();
    prisma.dispositivo.findUnique.mockResolvedValue({ ...device, estado: 'INACTIVO' });
    await expect(service.scan(10, { qrToken: token }, technician)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rechaza un dispositivo de otra instalación', async () => {
    allowScan();
    prisma.dispositivo.findUnique.mockResolvedValue({ ...device, instalacionId: 9 });
    await expect(service.scan(10, { qrToken: token }, technician)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rechaza un dispositivo no asignado al servicio', async () => {
    allowScan();
    prisma.servicioDispositivo.findFirst.mockResolvedValue(null);
    await expect(service.scan(10, { qrToken: token }, technician)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rechaza a un técnico no asignado', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    await expect(service.scan(10, { qrToken: token }, outsider)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rechaza el escaneo si el servicio está pausado o cancelado', async () => {
    prisma.servicio.findUnique.mockResolvedValue({ ...running, estado: 'PAUSADO' });
    await expect(service.scan(10, { qrToken: token }, technician)).rejects.toBeInstanceOf(
      ConflictException,
    );
    prisma.servicio.findUnique.mockResolvedValue({ ...running, estado: 'CANCELADO' });
    await expect(service.scan(10, { qrToken: token }, technician)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.inspeccion.create).not.toHaveBeenCalled();
  });

  it('crea un borrador parcial', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      estado: 'ACTIVO',
      instalacionId: 4,
      tipo: { codigo: 'INT_ROE' },
    });
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    prisma.inspeccion.findFirst.mockResolvedValue(null);
    prisma.inspeccion.create.mockResolvedValue({ id: 20 });
    prisma.inspeccion.findUniqueOrThrow.mockResolvedValue({ id: 20, estado: 'BORRADOR' });

    const created = await service.create(10, { dispositivoId: 7 }, technician);

    expect(created.estado).toBe('BORRADOR');
    expect(prisma.inspeccion.create.mock.calls[0]?.[0].data).toMatchObject({
      estado: 'BORRADOR',
      tecnicoId: 3,
      dispositivoId: 7,
    });
    expect(prisma.inspeccionOrganismo.deleteMany).not.toHaveBeenCalled();
    expect(prisma.inspeccionCambio.deleteMany).not.toHaveBeenCalled();
    expect(prisma.inspeccionEvidencia.deleteMany).not.toHaveBeenCalled();
    expect(prisma.aplicacionProducto.deleteMany).not.toHaveBeenCalled();
  });

  it('reemplaza motivos, evidencia con cero y aplicaciones sin duplicar filas', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 9,
      estado: 'ACTIVO',
      instalacionId: 4,
      tipo: { codigo: 'EXT_ROE' },
    });
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    prisma.inspeccion.findFirst.mockResolvedValue(null);
    prisma.inspeccion.create.mockResolvedValue({ id: 21 });
    prisma.inspeccion.findUniqueOrThrow.mockResolvedValue({ id: 21, estado: 'BORRADOR' });

    await service.create(
      10,
      {
        dispositivoId: 9,
        cambioIds: [4, 8],
        evidencias: [
          { organismoEvidenciaId: 1, cantidad: 0 },
          { organismoEvidenciaId: 2, cantidad: 25 },
        ],
        aplicaciones: [
          {
            productoId: 7,
            cantidad: 1.5,
            ubicacion: 'Perímetro',
            metodo: 'Cebo',
            dosis: 'Etiqueta',
          },
        ],
      },
      technician,
    );

    expect(prisma.inspeccionCambio.deleteMany).toHaveBeenCalledWith({ where: { inspeccionId: 21 } });
    expect(prisma.inspeccionCambio.createMany.mock.calls[0]?.[0].data).toEqual([
      { inspeccionId: 21, cambioId: 4 },
      { inspeccionId: 21, cambioId: 8 },
    ]);
    expect(prisma.inspeccionEvidencia.createMany.mock.calls[0]?.[0].data).toEqual([
      { inspeccionId: 21, organismoEvidenciaId: 1, cantidad: 0 },
      { inspeccionId: 21, organismoEvidenciaId: 2, cantidad: 25 },
    ]);
    expect(prisma.aplicacionProducto.createMany.mock.calls[0]?.[0].data).toEqual([
      {
        inspeccionId: 21,
        productoId: 7,
        cantidad: 1.5,
        ubicacion: 'Perímetro',
        metodo: 'Cebo',
        dosis: 'Etiqueta',
      },
    ]);
  });

  it('bloquea el servicio y el dispositivo con enteros antes de guardar', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      estado: 'ACTIVO',
      instalacionId: 4,
      tipo: { codigo: 'INT_ROE' },
    });
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    prisma.inspeccion.findFirst.mockResolvedValue(null);
    prisma.inspeccion.create.mockResolvedValue({ id: 20 });
    prisma.inspeccion.findUniqueOrThrow.mockResolvedValue({ id: 20, estado: 'BORRADOR' });

    await service.create(10, { dispositivoId: 7 }, technician);

    const locks = prisma.$executeRaw.mock.calls.map((call) => ({
      sql: (call[0] as string[]).join(' '),
      values: call.slice(1),
    }));
    expect(locks).toHaveLength(2);
    for (const lock of locks) {
      expect(lock.sql).toContain('pg_advisory_xact_lock');
      expect(lock.sql).toContain('CAST(');
      expect(lock.sql).toContain('AS integer');
      expect(lock.sql).not.toContain('10');
      expect(lock.sql).not.toContain('7');
    }
    expect(locks[0]?.values).toEqual([10, 0]);
    expect(locks[1]?.values).toEqual([10, 7]);
    expect(prisma.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
      prisma.inspeccion.create.mock.invocationCallOrder[0],
    );
  });

  it('conserva cantidad cero, observaciones y catálogos de la inspección', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 9,
      estado: 'ACTIVO',
      instalacionId: 4,
      tipo: { codigo: 'INT_ROE' },
    });
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    prisma.inspeccion.findFirst.mockResolvedValue(null);
    prisma.inspeccion.create.mockResolvedValue({ id: 21 });
    prisma.inspeccion.findUniqueOrThrow.mockResolvedValue({ id: 21, estado: 'BORRADOR' });

    await service.create(
      10,
      {
        dispositivoId: 9,
        observaciones: 'Todo salio perfecto',
        organismos: [{ organismoId: 12, cantidad: 0 }],
        accionIds: [2],
        condicionIds: [2],
        correctivaIds: [1],
      },
      technician,
    );

    expect(prisma.inspeccion.create.mock.calls[0]?.[0].data).toMatchObject({
      observaciones: 'Todo salio perfecto',
      dispositivoId: 9,
    });
    expect(prisma.inspeccionOrganismo.createMany.mock.calls[0]?.[0].data).toEqual([
      { inspeccionId: 21, organismoId: 12, cantidad: 0 },
    ]);
    expect(prisma.inspeccionAccion.createMany.mock.calls[0]?.[0].data).toEqual([
      { inspeccionId: 21, accionId: 2 },
    ]);
    expect(prisma.inspeccionCondicion.createMany.mock.calls[0]?.[0].data).toEqual([
      { inspeccionId: 21, condicionId: 2 },
    ]);
    expect(prisma.inspeccionCorrectiva.createMany.mock.calls[0]?.[0].data).toEqual([
      { inspeccionId: 21, correctivaId: 1 },
    ]);
  });

  it('no guarda la inspección si el bloqueo o la transacción fallan', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      estado: 'ACTIVO',
      instalacionId: 4,
      tipo: { codigo: 'INT_ROE' },
    });
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    prisma.inspeccion.findFirst.mockResolvedValue(null);
    prisma.$executeRaw.mockRejectedValue(new Error('lock'));

    await expect(service.create(10, { dispositivoId: 7 }, technician)).rejects.toThrow('lock');
    expect(prisma.inspeccion.create).not.toHaveBeenCalled();

    prisma.$executeRaw.mockResolvedValue(0);
    prisma.inspeccion.create.mockRejectedValue(new Error('persistencia'));
    await expect(service.create(10, { dispositivoId: 7 }, technician)).rejects.toThrow(
      'persistencia',
    );
    expect(prisma.inspeccionOrganismo.createMany).not.toHaveBeenCalled();
  });

  it('rechaza una clave de bloqueo fuera del entero de 32 bits', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      estado: 'ACTIVO',
      instalacionId: 4,
      tipo: { codigo: 'INT_ROE' },
    });
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });

    await expect(
      service.create(10, { dispositivoId: 2_147_483_648 }, technician),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.inspeccion.create).not.toHaveBeenCalled();
  });

  it('actualiza un borrador y reemplaza solo las colecciones enviadas', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue({
      id: 20,
      estado: 'BORRADOR',
      servicioId: 10,
      dispositivoId: 7,
      servicio: running,
      dispositivo: { tipo: { codigo: 'INT_ROE' } },
      condiciones: [],
    });
    prisma.inspeccion.findUniqueOrThrow.mockResolvedValue({ id: 20, estado: 'BORRADOR' });

    await service.update(20, { observaciones: 'Actividad leve' }, technician);

    expect(prisma.inspeccion.update.mock.calls[0]?.[0].data).toEqual({
      observaciones: 'Actividad leve',
    });
    expect(prisma.inspeccionOrganismo.deleteMany).not.toHaveBeenCalled();
  });

  it('rechaza una inspección duplicada', async () => {
    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      estado: 'ACTIVO',
      instalacionId: 4,
      tipo: { codigo: 'INT_ROE' },
    });
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    prisma.inspeccion.findFirst.mockResolvedValue({ id: 20, estado: 'COMPLETADA' });

    await expect(service.create(10, { dispositivoId: 7 }, technician)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('completa una inspección y marca el dispositivo como revisado', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue({
      id: 20,
      estado: 'BORRADOR',
      servicioId: 10,
      dispositivoId: 7,
      servicio: running,
      dispositivo: { tipo: { codigo: 'INT_ROE' } },
      condiciones: [{ condicionId: 1 }],
    });
    prisma.inspeccion.updateMany.mockResolvedValue({ count: 1 });
    prisma.servicioDispositivo.updateMany.mockResolvedValue({ count: 1 });
    prisma.inspeccion.findUniqueOrThrow.mockResolvedValue({ id: 20, estado: 'COMPLETADA' });

    const completed = await service.complete(20, technician);

    expect(completed.estado).toBe('COMPLETADA');
    expect(prisma.servicioDispositivo.updateMany.mock.calls[0]?.[0].data).toEqual({
      estado: 'REVISADO',
    });
  });

  it('rechaza completar una inspección incompleta', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue({
      id: 20,
      estado: 'BORRADOR',
      servicioId: 10,
      dispositivoId: 7,
      servicio: running,
      dispositivo: { tipo: { codigo: 'INT_VOL' } },
      condiciones: [],
    });
    validation.assertComplete.mockImplementation(() => {
      throw new BadRequestException(
        'Falta la evidencia de actividad requerida para completar esta inspección',
      );
    });

    await expect(service.complete(20, technician)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.inspeccion.updateMany).not.toHaveBeenCalled();
  });

  it('impide modificar una inspección completada', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue({
      id: 20,
      estado: 'COMPLETADA',
      servicioId: 10,
      dispositivoId: 7,
      servicio: running,
      dispositivo: { tipo: { codigo: 'INT_ROE' } },
      condiciones: [{ condicionId: 1 }],
    });

    await expect(
      service.update(20, { observaciones: 'Cambio' }, technician),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('no captura mientras el servicio está pausado y sí cuando vuelve a proceso', async () => {
    prisma.servicio.findUnique.mockResolvedValue({ ...running, estado: 'PAUSADO' });
    await expect(service.create(10, { dispositivoId: 7 }, technician)).rejects.toBeInstanceOf(
      ConflictException,
    );

    prisma.servicio.findUnique.mockResolvedValue(running);
    prisma.dispositivo.findUnique.mockResolvedValue({
      id: 7,
      estado: 'ACTIVO',
      instalacionId: 4,
      tipo: { codigo: 'INT_ROE' },
    });
    prisma.servicioDispositivo.findFirst.mockResolvedValue({ id: 1 });
    prisma.inspeccion.findFirst.mockResolvedValue(null);
    prisma.inspeccion.create.mockResolvedValue({ id: 21 });
    prisma.inspeccion.findUniqueOrThrow.mockResolvedValue({ id: 21, estado: 'BORRADOR' });

    await expect(service.create(10, { dispositivoId: 7 }, technician)).resolves.toMatchObject({
      estado: 'BORRADOR',
    });
  });

  it('rechaza el detalle de una inspección ajena', async () => {
    prisma.inspeccion.findUnique.mockResolvedValue({
      id: 20,
      estado: 'BORRADOR',
      servicio: running,
      dispositivo: { tipo: { codigo: 'INT_ROE' } },
      condiciones: [],
    });

    await expect(service.findOne(20, outsider)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('elige la inspección vigente más reciente y descarta las anuladas', async () => {
    const fecha = new Date('2026-11-25T20:00:00.000Z');
    prisma.inspeccion.findFirst.mockResolvedValue({ servicioId: 10, fecha });
    const admin: AuthUser = { ...technician, id: 1, rol: 'ADMIN' };

    await expect(service.latestService(admin)).resolves.toEqual({ servicioId: 10, fecha });
    expect(prisma.inspeccion.findFirst).toHaveBeenCalledWith({
      where: {
        estado: { in: ['BORRADOR', 'COMPLETADA'] },
        servicio: { estado: { not: 'FINALIZADO' } },
      },
      orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
      select: { servicioId: true, fecha: true },
    });
  });

  it('limita la inspección más reciente a los servicios asignados al técnico', async () => {
    prisma.inspeccion.findFirst.mockResolvedValue(null);

    await expect(service.latestService(technician)).resolves.toEqual({
      servicioId: null,
      fecha: null,
    });
    expect(prisma.inspeccion.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          estado: { in: ['BORRADOR', 'COMPLETADA'] },
          servicio: {
            estado: { not: 'FINALIZADO' },
            OR: [{ tecnicoId: technician.id }, { tecnicos: { some: { usuarioId: technician.id } } }],
          },
        },
      }),
    );
  });

  it('reserva la consulta de la inspección más reciente a los roles de lectura', () => {
    expect(
      Reflect.getMetadata(ROLES_KEY, InspectionsController.prototype.latestService),
    ).toEqual(['ADMIN', 'SUPERVISOR', 'TECNICO']);
  });

  it('reserva la captura al administrador y al técnico', () => {
    expect(Reflect.getMetadata(ROLES_KEY, InspectionsController.prototype.scan)).toEqual([
      'ADMIN',
      'TECNICO',
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, InspectionsController.prototype.update)).toEqual([
      'ADMIN',
      'TECNICO',
    ]);
    expect(
      Reflect.getMetadata(ROLES_KEY, InspectionsController.prototype.findByService),
    ).toEqual(['ADMIN', 'SUPERVISOR', 'TECNICO']);
  });

  it('rechaza cantidades negativas en el DTO', async () => {
    const line = new OrganismLineDto();
    line.organismoId = 1;
    line.cantidad = -1;
    const errors = await validate(line);
    expect(errors.some((error) => error.property === 'cantidad')).toBe(true);
  });
});

describe('InspectionValidationService', () => {
  it('rechaza un organismo inexistente y conserva el cierre por tipo', async () => {
    const prisma = {
      organismo: { findMany: vi.fn().mockResolvedValue([]) },
      accion: { findMany: vi.fn() },
      condicion: { findMany: vi.fn() },
      accionCorrectiva: { findMany: vi.fn() },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        InspectionValidationService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    const validation = moduleRef.get(InspectionValidationService);

    await expect(
      validation.assertDraft('INT_ROE', { organismos: [{ organismoId: 9, cantidad: 1 }] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(() =>
      validation.assertComplete({
        dispositivo: { tipo: { codigo: 'INT_ROE' } },
        condiciones: [],
      }),
    ).toThrow('La inspección requiere al menos una condición');
    expect(() =>
      validation.assertComplete({
        dispositivo: { tipo: { codigo: 'INT_ROE' } },
        condiciones: [{ condicionId: 1 }],
      }),
    ).not.toThrow();
    expect(() =>
      validation.assertComplete({
        dispositivo: { tipo: { codigo: 'INT_VOL' } },
        condiciones: [{ condicionId: 1 }],
        evidencias: [],
      }),
    ).not.toThrow();
    expect(() =>
      validation.assertComplete({
        dispositivo: { tipo: { codigo: 'EXT_ROE' } },
        condiciones: [{ condicionId: 1 }],
        evidencias: [],
      }),
    ).toThrow('Falta la evidencia de actividad requerida para completar esta inspección');
    expect(() =>
      validation.assertComplete({
        dispositivo: { tipo: { codigo: 'EXT_ROE' } },
        condiciones: [{ condicionId: 1 }],
        evidencias: [{ cantidad: 0 }],
      }),
    ).not.toThrow();
  });
});
