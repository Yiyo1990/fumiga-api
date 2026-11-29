import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../auth/current-user.js';
import { assertAssignedTechnician } from '../auth/resource-access.js';
import { ACTIVE_DEVICE_STATUS } from '../devices/device-status.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AssignDevicesDto } from './dto/assign-devices.dto.js';
import { AssignTechniciansDto } from './dto/assign-technicians.dto.js';
import { CancelServiceDto } from './dto/cancel-service.dto.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { QueryServicesDto } from './dto/query-services.dto.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';
import {
  CANCELLED_SERVICE,
  COMPLETED_INSPECTION,
  IN_PROGRESS_SERVICE,
  OMITTED_REVIEW,
  PAUSED_SERVICE,
  PENDING_REVIEW,
  SCHEDULED_SERVICE,
  isTerminalService,
} from './service-status.js';

const FOLIO_LOCK = 510515;

const technicianSelect = {
  id: true,
  nombre: true,
} as const;

const listSelect = {
  id: true,
  folio: true,
  estado: true,
  inicio: true,
  fin: true,
  instalacion: {
    select: {
      id: true,
      nombre: true,
      cliente: { select: { id: true, razonSocial: true } },
    },
  },
  tecnico: { select: technicianSelect },
  tecnicos: { select: { usuario: { select: technicianSelect } } },
  _count: { select: { dispositivos: true } },
} satisfies Prisma.ServicioSelect;

const catalogSelect = { id: true, codigo: true, nombre: true } as const;

const detailSelect = {
  id: true,
  folio: true,
  estado: true,
  inicio: true,
  fin: true,
  observaciones: true,
  instalacion: {
    select: {
      id: true,
      nombre: true,
      activo: true,
      cliente: { select: { id: true, razonSocial: true, activo: true } },
    },
  },
  tecnico: { select: technicianSelect },
  tecnicos: {
    select: { usuario: { select: { ...technicianSelect, activo: true } } },
    orderBy: { id: 'asc' },
  },
  dispositivos: {
    select: {
      estado: true,
      motivoOmision: true,
      dispositivo: {
        select: {
          id: true,
          codigo: true,
          ubicacion: true,
          estado: true,
          tipo: {
            select: {
              id: true,
              codigo: true,
              nombre: true,
              acciones: {
                select: { accion: { select: catalogSelect } },
                orderBy: { id: 'asc' },
              },
              correctivas: {
                select: { correctiva: { select: catalogSelect } },
                orderBy: { id: 'asc' },
              },
              cambios: {
                select: { cambio: { select: catalogSelect } },
                orderBy: { id: 'asc' },
              },
              condiciones: {
                select: { condicion: { select: catalogSelect } },
                orderBy: { id: 'asc' },
              },
              organismos: {
                select: {
                  organismo: {
                    select: {
                      ...catalogSelect,
                      familia: { select: { id: true, nombre: true } },
                    },
                  },
                },
                orderBy: { id: 'asc' },
              },
              evidencias: {
                select: { evidencia: { select: catalogSelect } },
                orderBy: { id: 'asc' },
              },
              plaguicidas: {
                select: {
                  plaguicida: {
                    select: {
                      id: true,
                      nombre: true,
                      registroSanitario: true,
                      unidad: true,
                    },
                  },
                },
                orderBy: { id: 'asc' },
              },
            },
          },
        },
      },
    },
    orderBy: { id: 'asc' },
  },
} satisfies Prisma.ServicioSelect;

type ServiceAccess = {
  id: number;
  estado: string;
  tecnicoId: number;
  instalacionId: number;
  tecnicos: { usuarioId: number }[];
};

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateServiceDto) {
    await this.ensureActiveInstallation(dto.instalacionId);
    const technicianIds = await this.loadTechnicians(dto.tecnicoIds);
    const deviceIds = await this.loadDevices(dto.dispositivoIds, dto.instalacionId);

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${FOLIO_LOCK})`;
      const folio = await this.nextFolio(tx);
      const tecnicoId = technicianIds[0];
      if (tecnicoId === undefined) {
        throw new BadRequestException('El servicio requiere un técnico');
      }
      return tx.servicio.create({
        data: {
          instalacionId: dto.instalacionId,
          tecnicoId,
          folio,
          estado: SCHEDULED_SERVICE,
          inicio: new Date(dto.inicio),
          observaciones: dto.observaciones?.trim(),
          tecnicos: {
            create: technicianIds.map((usuarioId) => ({ usuarioId })),
          },
          dispositivos: {
            create: deviceIds.map((dispositivoId) => ({
              dispositivoId,
              estado: PENDING_REVIEW,
            })),
          },
        },
        select: detailSelect,
      });
    });
  }

  async findAll(query: QueryServicesDto, actor: AuthUser) {
    const tecnicoId = this.technicianFilter(query.tecnicoId, actor);
    return this.paginate({ ...query, tecnicoId });
  }

  async findMine(query: QueryServicesDto, actor: AuthUser) {
    return this.paginate({
      ...query,
      tecnicoId: actor.id,
      clienteId: undefined,
    });
  }

  async findOne(id: number, actor: AuthUser) {
    const service = await this.prisma.servicio.findUnique({
      where: { id },
      select: detailSelect,
    });
    if (!service) {
      throw new NotFoundException('Servicio no encontrado');
    }
    assertAssignedTechnician(actor, this.assignedIds(service));
    return service;
  }

  async update(id: number, dto: UpdateServiceDto) {
    const current = await this.requireService(id);
    this.assertMutable(current.estado);
    return this.prisma.servicio.update({
      where: { id },
      data: {
        ...(dto.inicio ? { inicio: new Date(dto.inicio) } : {}),
        ...(dto.observaciones ? { observaciones: dto.observaciones.trim() } : {}),
      },
      select: detailSelect,
    });
  }

  async assignTechnicians(id: number, dto: AssignTechniciansDto) {
    const technicianIds = await this.loadTechnicians(dto.tecnicoIds);
    return this.prisma.$transaction(async (tx) => {
      const current = await this.requireService(id, tx);
      this.assertMutable(current.estado);
      const fallback = technicianIds[0];
      if (fallback === undefined) {
        throw new BadRequestException('El servicio requiere un técnico');
      }
      const tecnicoId = technicianIds.includes(current.tecnicoId)
        ? current.tecnicoId
        : fallback;
      await tx.servicioTecnico.deleteMany({ where: { servicioId: id } });
      await tx.servicioTecnico.createMany({
        data: technicianIds.map((usuarioId) => ({ servicioId: id, usuarioId })),
      });
      return tx.servicio.update({
        where: { id },
        data: { tecnicoId },
        select: detailSelect,
      });
    });
  }

  async assignDevices(id: number, dto: AssignDevicesDto) {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.requireService(id, tx);
      this.assertMutable(current.estado);
      const deviceIds = await this.loadDevices(dto.dispositivoIds, current.instalacionId, tx);
      const requested = new Set(deviceIds);
      const inspected = await tx.inspeccion.findMany({
        where: { servicioId: id },
        select: { dispositivoId: true },
        distinct: ['dispositivoId'],
      });
      const locked = inspected
        .map((row) => row.dispositivoId)
        .filter((deviceId) => !requested.has(deviceId));
      if (locked.length > 0) {
        throw new ConflictException(
          'No se puede retirar un dispositivo que ya tiene inspecciones',
        );
      }

      const existing = await tx.servicioDispositivo.findMany({
        where: { servicioId: id },
        select: { dispositivoId: true },
      });
      const existingIds = new Set(existing.map((row) => row.dispositivoId));
      const removable = [...existingIds].filter((deviceId) => !requested.has(deviceId));
      if (removable.length > 0) {
        await tx.servicioDispositivo.deleteMany({
          where: { servicioId: id, dispositivoId: { in: removable } },
        });
      }
      const additions = deviceIds.filter((deviceId) => !existingIds.has(deviceId));
      if (additions.length > 0) {
        await tx.servicioDispositivo.createMany({
          data: additions.map((dispositivoId) => ({
            servicioId: id,
            dispositivoId,
            estado: PENDING_REVIEW,
          })),
        });
      }
      const service = await tx.servicio.findUniqueOrThrow({
        where: { id },
        select: detailSelect
      });

      return {
        ...service,
        dispositivos: service.dispositivos.map((row) => ({
          ...row,
          dispositivo: {
            ...row.dispositivo,
            tipo: {
              id: row.dispositivo.tipo.id,
              codigo: row.dispositivo.tipo.codigo,
              nombre: row.dispositivo.tipo.nombre,
              acciones: row.dispositivo.tipo.acciones.map((item) => item.accion),
              accionesCorrectivas: row.dispositivo.tipo.correctivas.map(
                (item) => item.correctiva,
              ),
              cambios: row.dispositivo.tipo.cambios.map((item) => item.cambio),
              condiciones: row.dispositivo.tipo.condiciones.map((item) => item.condicion),
              organismos: row.dispositivo.tipo.organismos.map((item) => item.organismo),
              organismoEvidencia: row.dispositivo.tipo.evidencias.map((item) => item.evidencia),
              organismoPlaguicida: row.dispositivo.tipo.plaguicidas.map((item) => item.plaguicida),
            },
          },
        })),
      };
    });
  }

  async start(id: number, actor: AuthUser) {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.requireService(id, tx);
      this.assertCanOperate(actor, current);
      if (current.estado !== SCHEDULED_SERVICE) {
        throw new ConflictException('Solo se puede iniciar un servicio programado');
      }
      await this.assertReadyToRun(current, tx);
      const changed = await tx.servicio.updateMany({
        where: { id, estado: SCHEDULED_SERVICE },
        data: { estado: IN_PROGRESS_SERVICE },
      });
      if (changed.count !== 1) {
        throw new ConflictException('El servicio ya fue iniciado');
      }
      await this.trace(tx, actor, id, 'INICIAR');
      return tx.servicio.findUniqueOrThrow({ where: { id }, select: detailSelect });
    });
  }

  async pause(id: number, actor: AuthUser) {
    return this.transition(id, actor, IN_PROGRESS_SERVICE, PAUSED_SERVICE, 'PAUSAR',
      'Solo se puede pausar un servicio en proceso');
  }

  async resume(id: number, actor: AuthUser) {
    return this.transition(id, actor, PAUSED_SERVICE, IN_PROGRESS_SERVICE, 'REANUDAR',
      'Solo se puede reanudar un servicio pausado');
  }

  async cancel(id: number, dto: CancelServiceDto, actor: AuthUser) {
    if (dto.motivo.trim().length < 5) {
      throw new BadRequestException('El motivo es obligatorio');
    }
    return this.prisma.$transaction(async (tx) => {
      const current = await this.requireService(id, tx);
      if (current.estado !== SCHEDULED_SERVICE && current.estado !== PAUSED_SERVICE) {
        throw new ConflictException(
          'Solo se puede cancelar un servicio programado o pausado',
        );
      }
      const changed = await tx.servicio.updateMany({
        where: { id, estado: current.estado },
        data: { estado: CANCELLED_SERVICE },
      });
      if (changed.count !== 1) {
        throw new ConflictException('El servicio ya no se puede cancelar');
      }
      await this.trace(tx, actor, id, 'CANCELAR');
      return tx.servicio.findUniqueOrThrow({ where: { id }, select: detailSelect });
    });
  }

  async listDevices(id: number, actor: AuthUser) {
    const service = await this.findOne(id, actor);
    return service.dispositivos.map((row) => ({
      id: row.dispositivo.id,
      codigo: row.dispositivo.codigo,
      ubicacion: row.dispositivo.ubicacion,
      estado: row.dispositivo.estado,
      tipo: row.dispositivo.tipo,
      revision: row.estado,
      motivoOmision: row.motivoOmision,
      acciones: row.dispositivo.tipo.acciones.map((item) => item.accion),
      accionesCorrectivas: row.dispositivo.tipo.correctivas.map((item) => item.correctiva),
      cambios: row.dispositivo.tipo.cambios.map((item) => item.cambio),
      condiciones: row.dispositivo.tipo.condiciones.map((item) => item.condicion),
      organismos: row.dispositivo.tipo.organismos.map((item) => item.organismo),
      organismoEvidencia: row.dispositivo.tipo.evidencias.map((item) => item.evidencia),
      organismoPlaguicida: row.dispositivo.tipo.plaguicidas.map((item) => item.plaguicida),
    }));
  }

  async progress(id: number, actor: AuthUser) {
    await this.findOne(id, actor);
    const [rows, inspections] = await Promise.all([
      this.prisma.servicioDispositivo.findMany({
        where: { servicioId: id },
        select: { dispositivoId: true, estado: true },
      }),
      this.prisma.inspeccion.findMany({
        where: { servicioId: id, estado: COMPLETED_INSPECTION },
        select: { dispositivoId: true },
        distinct: ['dispositivoId'],
      }),
    ]);

    const assignedIds = new Set(rows.map((row) => row.dispositivoId));
    const reviewedIds = new Set(
      inspections
        .map((row) => row.dispositivoId)
        .filter((deviceId) => assignedIds.has(deviceId)),
    );

    let revisados = 0;
    let omitidos = 0;
    let pendientes = 0;
    for (const row of rows) {
      if (reviewedIds.has(row.dispositivoId)) {
        revisados += 1;
      } else if (row.estado === OMITTED_REVIEW) {
        omitidos += 1;
      } else {
        pendientes += 1;
      }
    }

    const totalDispositivos = rows.length;
    const avance =
      totalDispositivos === 0
        ? 0
        : Math.min(100, Math.round((revisados / totalDispositivos) * 10000) / 100);

    return { servicioId: id, totalDispositivos, revisados, pendientes, omitidos, avance };
  }

  private async paginate(query: QueryServicesDto) {
    const where = this.where(query);
    const orderBy: Prisma.ServicioOrderByWithRelationInput[] = [
      { [query.sortBy]: query.order },
      ...(query.sortBy === 'id' ? [] : [{ id: 'asc' as const }]),
    ];
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.servicio.count({ where }),
      this.prisma.servicio.findMany({
        where,
        select: listSelect,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      data: rows.map((row) => ({
        id: row.id,
        folio: row.folio,
        estado: row.estado,
        inicio: row.inicio,
        fin: row.fin,
        instalacion: {
          id: row.instalacion.id,
          nombre: row.instalacion.nombre,
          cliente: row.instalacion.cliente,
        },
        tecnicos: this.technicianViews(row),
        totalDispositivos: row._count.dispositivos,
      })),
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }

  private where(query: QueryServicesDto): Prisma.ServicioWhereInput {
    return {
      ...(query.instalacionId ? { instalacionId: query.instalacionId } : {}),
      ...(query.estado ? { estado: query.estado } : {}),
      ...(query.folio
        ? { folio: { equals: query.folio, mode: 'insensitive' } }
        : {}),
      ...(query.clienteId
        ? { instalacion: { clienteId: query.clienteId } }
        : {}),
      ...(query.desde || query.hasta
        ? {
            inicio: {
              ...(query.desde ? { gte: new Date(query.desde) } : {}),
              ...(query.hasta ? { lte: new Date(query.hasta) } : {}),
            },
          }
        : {}),
      ...(query.tecnicoId
        ? {
            OR: [
              { tecnicoId: query.tecnicoId },
              { tecnicos: { some: { usuarioId: query.tecnicoId } } },
            ],
          }
        : {}),
      ...(query.search
        ? {
            AND: [
              {
                OR: [
                  { folio: { contains: query.search, mode: 'insensitive' } },
                  { observaciones: { contains: query.search, mode: 'insensitive' } },
                  {
                    instalacion: {
                      nombre: { contains: query.search, mode: 'insensitive' },
                    },
                  },
                ],
              },
            ],
          }
        : {}),
    };
  }

  private technicianFilter(requested: number | undefined, actor: AuthUser): number | undefined {
    if (actor.rol !== 'TECNICO') {
      return requested;
    }
    if (requested !== undefined && requested !== actor.id) {
      throw new ForbiddenException('No tienes acceso a este recurso');
    }
    return actor.id;
  }

  private async transition(
    id: number,
    actor: AuthUser,
    from: string,
    to: string,
    action: string,
    message: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.requireService(id, tx);
      this.assertCanOperate(actor, current);
      if (current.estado !== from) {
        throw new ConflictException(message);
      }
      const changed = await tx.servicio.updateMany({
        where: { id, estado: from },
        data: { estado: to },
      });
      if (changed.count !== 1) {
        throw new ConflictException('Transición de estado no permitida');
      }
      await this.trace(tx, actor, id, action);
      return tx.servicio.findUniqueOrThrow({ where: { id }, select: detailSelect });
    });
  }

  private async assertReadyToRun(
    current: ServiceAccess,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    const installation = await tx.instalacion.findUnique({
      where: { id: current.instalacionId },
      select: { activo: true, cliente: { select: { activo: true } } },
    });
    if (!installation?.activo || !installation.cliente.activo) {
      throw new ConflictException('La instalación o el cliente están inactivos');
    }

    const technicianIds = [...new Set([current.tecnicoId, ...current.tecnicos.map((row) => row.usuarioId)])];
    if (technicianIds.length === 0) {
      throw new ConflictException('El servicio no tiene un técnico responsable');
    }
    const technicians = await tx.usuario.findMany({
      where: { id: { in: technicianIds } },
      select: { activo: true },
    });
    if (technicians.length !== technicianIds.length || technicians.some((user) => !user.activo)) {
      throw new ConflictException('Hay técnicos inactivos asignados al servicio');
    }

    const devices = await tx.servicioDispositivo.count({ where: { servicioId: current.id } });
    if (devices === 0) {
      throw new ConflictException('El servicio no tiene dispositivos asignados');
    }
  }

  private async nextFolio(tx: Prisma.TransactionClient): Promise<string> {
    const latest = await tx.servicio.findFirst({
      where: { folio: { startsWith: 'SRV-' } },
      orderBy: { id: 'desc' },
      select: { folio: true },
    });
    const current = Number(latest?.folio.slice(4));
    const next = Number.isInteger(current) && current > 0 ? current + 1 : 1;
    return `SRV-${String(next).padStart(6, '0')}`;
  }

  private async ensureActiveInstallation(instalacionId: number): Promise<void> {
    const installation = await this.prisma.instalacion.findUnique({
      where: { id: instalacionId },
      select: { activo: true, cliente: { select: { activo: true } } },
    });
    if (!installation) {
      throw new NotFoundException('Instalación no encontrada');
    }
    if (!installation.activo) {
      throw new ConflictException('La instalación está inactiva');
    }
    if (!installation.cliente.activo) {
      throw new ConflictException('El cliente está inactivo');
    }
  }

  private async loadTechnicians(ids: number[]): Promise<number[]> {
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Hay técnicos duplicados');
    }
    const users = await this.prisma.usuario.findMany({
      where: { id: { in: ids } },
      select: { id: true, activo: true, rol: { select: { nombre: true } } },
    });
    if (users.length !== ids.length) {
      throw new NotFoundException('Técnico no encontrado');
    }
    for (const user of users) {
      if (!user.activo) {
        throw new ConflictException('El técnico está inactivo');
      }
      if (user.rol.nombre !== 'TECNICO') {
        throw new ConflictException('El usuario no tiene rol TECNICO');
      }
    }
    return ids;
  }

  private async loadDevices(
    ids: number[],
    instalacionId: number,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<number[]> {
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Hay dispositivos duplicados');
    }
    if (ids.length === 0) {
      return [];
    }
    const devices = await tx.dispositivo.findMany({
      where: { id: { in: ids } },
      select: { id: true, estado: true, instalacionId: true },
    });
    if (devices.length !== ids.length) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    for (const device of devices) {
      if (device.instalacionId !== instalacionId) {
        throw new ConflictException(
          'El dispositivo no pertenece a la instalación del servicio',
        );
      }
      if (device.estado !== ACTIVE_DEVICE_STATUS) {
        throw new ConflictException('El dispositivo está inactivo');
      }
    }
    return ids;
  }

  private async requireService(
    id: number,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<ServiceAccess> {
    const service = await tx.servicio.findUnique({
      where: { id },
      select: {
        id: true,
        estado: true,
        tecnicoId: true,
        instalacionId: true,
        tecnicos: { select: { usuarioId: true } },
      },
    });
    if (!service) {
      throw new NotFoundException('Servicio no encontrado');
    }
    return service;
  }

  private assertMutable(estado: string): void {
    if (isTerminalService(estado)) {
      throw new ConflictException('El servicio ya no se puede modificar');
    }
  }

  private assertCanOperate(actor: AuthUser, service: ServiceAccess): void {
    if (actor.rol === 'ADMIN') {
      return;
    }
    if (actor.rol === 'TECNICO' && this.accessIds(service).includes(actor.id)) {
      return;
    }
    throw new ForbiddenException('No tienes acceso a este recurso');
  }

  private assignedIds(service: {
    tecnico: { id: number };
    tecnicos: { usuario: { id: number } }[];
  }): number[] {
    return [...new Set([service.tecnico.id, ...service.tecnicos.map((row) => row.usuario.id)])];
  }

  private accessIds(service: ServiceAccess): number[] {
    return [...new Set([service.tecnicoId, ...service.tecnicos.map((row) => row.usuarioId)])];
  }

  private technicianViews(row: {
    tecnico: { id: number; nombre: string };
    tecnicos: { usuario: { id: number; nombre: string } }[];
  }): { id: number; nombre: string }[] {
    const byId = new Map<number, { id: number; nombre: string }>();
    byId.set(row.tecnico.id, row.tecnico);
    for (const assigned of row.tecnicos) {
      byId.set(assigned.usuario.id, assigned.usuario);
    }
    return [...byId.values()];
  }

  private async trace(
    tx: Prisma.TransactionClient,
    actor: AuthUser,
    servicioId: number,
    accion: string,
  ): Promise<void> {
    await tx.auditoriaEvento.create({
      data: {
        usuarioId: actor.id,
        entidad: 'Servicio',
        entidadId: servicioId,
        accion,
        fecha: new Date(),
      },
    });
  }
}
