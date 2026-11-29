import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../auth/current-user.js';
import { assertAssignedTechnician } from '../auth/resource-access.js';
import { AppConfigService } from '../config/app-config.service.js';
import { ACTIVE_DEVICE_STATUS } from '../devices/device-status.js';
import { lockAdvisoryPair } from '../prisma/advisory-lock.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  COMPLETED_INSPECTION,
  DRAFT_INSPECTION,
  FINISHED_SERVICE,
  IN_PROGRESS_SERVICE,
  PENDING_REVIEW,
  REVIEWED,
  VOID_INSPECTION,
} from '../services/service-status.js';
import type { CreateInspectionDto } from './dto/create-inspection.dto.js';
import type { QueryDeviceInspectionsDto, QueryInspectionsDto } from './dto/query-inspections.dto.js';
import type { ScanDeviceDto } from './dto/scan-device.dto.js';
import type { UpdateInspectionDto } from './dto/update-inspection.dto.js';
import {
  InspectionValidationService,
  type InspectionPayload,
} from './inspection-validation.service.js';
import { readQrToken } from './qr-input.js';

const inspectionSelect = {
  id: true,
  servicioId: true,
  dispositivoId: true,
  tecnicoId: true,
  fecha: true,
  estado: true,
  observaciones: true,
  servicio: { select: { id: true, folio: true, estado: true } },
  dispositivo: {
    select: {
      id: true,
      codigo: true,
      ubicacion: true,
      estado: true,
      tipo: { select: { id: true, codigo: true, nombre: true } },
    },
  },
  tecnico: { select: { id: true, nombre: true } },
  organismos: {
    select: {
      organismoId: true,
      cantidad: true,
      organismo: { select: { codigo: true, nombre: true } },
    },
  },
  acciones: {
    select: { accionId: true, accion: { select: { codigo: true, nombre: true } } },
  },
  condiciones: {
    select: { condicionId: true, condicion: { select: { codigo: true, nombre: true } } },
  },
  correctivas: {
    select: {
      correctivaId: true,
      correctiva: { select: { codigo: true, nombre: true } },
    },
  },
  cambios: {
    select: { cambioId: true, cambio: { select: { codigo: true, nombre: true } } },
  },
  evidencias: {
    select: {
      organismoEvidenciaId: true,
      cantidad: true,
      organismoEvidencia: { select: { codigo: true, nombre: true } },
    },
  },
  aplicaciones: {
    select: {
      productoId: true,
      cantidad: true,
      ubicacion: true,
      metodo: true,
      dosis: true,
      producto: { select: { nombre: true, registroSanitario: true, unidad: true } },
    },
  },
} as const;

type ServiceAccess = {
  id: number;
  estado: string;
  instalacionId: number;
  tecnicoId: number;
  tecnicos: { usuarioId: number }[];
};

@Injectable()
export class InspectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validation: InspectionValidationService,
    private readonly config: AppConfigService,
  ) {}

  async scan(servicioId: number, dto: ScanDeviceDto, actor: AuthUser) {
    const service = await this.requireService(servicioId);
    this.assertCanOperate(actor, service);
    this.assertInProgress(service.estado);
    const qrToken = readQrToken(dto.qrToken, this.config.frontendBaseUrl);

    const device = await this.prisma.dispositivo.findUnique({
      where: { qrToken },
      select: {
        id: true,
        codigo: true,
        ubicacion: true,
        estado: true,
        instalacionId: true,
        tipo: { select: { codigo: true, nombre: true } },
      },
    });
    if (!device) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    if (device.instalacionId !== service.instalacionId) {
      throw new ConflictException('El dispositivo pertenece a otra instalación');
    }
    const assignment = await this.prisma.servicioDispositivo.findFirst({
      where: { servicioId, dispositivoId: device.id },
      select: { id: true },
    });
    if (!assignment) {
      throw new ConflictException('El dispositivo no está asignado al servicio');
    }
    if (device.estado !== ACTIVE_DEVICE_STATUS) {
      throw new ConflictException('El dispositivo está inactivo');
    }

    const tipoFormulario = this.validation.assertFormType(device.tipo.codigo);
    const current = await this.prisma.inspeccion.findFirst({
      where: {
        servicioId,
        dispositivoId: device.id,
        estado: { not: VOID_INSPECTION },
      },
      select: { id: true, estado: true },
      orderBy: { id: 'desc' },
    });

    return {
      dispositivo: {
        id: device.id,
        codigo: device.codigo,
        ubicacion: device.ubicacion,
        tipo: device.tipo,
      },
      servicio: { id: service.id, estado: service.estado },
      inspeccion: current ?? { id: null, estado: PENDING_REVIEW },
      tipoFormulario,
    };
  }

  async create(servicioId: number, dto: CreateInspectionDto, actor: AuthUser) {
    const service = await this.requireService(servicioId);
    this.assertCanOperate(actor, service);
    this.assertInProgress(service.estado);
    const device = await this.requireAssignedDevice(service, dto.dispositivoId);
    const tipo = this.validation.assertFormType(device.tipo.codigo);
    await this.validation.assertDraft(tipo, dto);

    return this.prisma.$transaction(async (tx) => {
      await this.lockService(tx, servicioId);
      await lockAdvisoryPair(tx, servicioId, dto.dispositivoId, {
        first: 'El servicio',
        second: 'El dispositivo',
      });
      const existing = await tx.inspeccion.findFirst({
        where: {
          servicioId,
          dispositivoId: dto.dispositivoId,
          estado: { not: VOID_INSPECTION },
        },
        select: { id: true, estado: true },
      });
      if (existing) {
        throw new ConflictException('El dispositivo ya tiene una inspección en este servicio');
      }

      const created = await tx.inspeccion.create({
        data: {
          servicioId,
          dispositivoId: dto.dispositivoId,
          tecnicoId: actor.id,
          fecha: new Date(),
          estado: DRAFT_INSPECTION,
          observaciones: dto.observaciones?.trim(),
        },
        select: { id: true },
      });
      await this.writeDetails(tx, created.id, dto);
      return tx.inspeccion.findUniqueOrThrow({
        where: { id: created.id },
        select: inspectionSelect,
      });
    });
  }

  async update(id: number, dto: UpdateInspectionDto, actor: AuthUser) {
    const current = await this.requireInspection(id);
    this.assertCanOperate(actor, current.servicio);
    this.assertDraft(current.estado);
    this.assertInProgress(current.servicio.estado);
    const tipo = this.validation.assertFormType(current.dispositivo.tipo.codigo);
    await this.validation.assertDraft(tipo, dto);

    return this.prisma.$transaction(async (tx) => {
      await this.lockService(tx, current.servicioId);
      if (dto.observaciones !== undefined) {
        await tx.inspeccion.update({
          where: { id },
          data: { observaciones: dto.observaciones.trim() },
        });
      }
      await this.writeDetails(tx, id, dto);
      return tx.inspeccion.findUniqueOrThrow({ where: { id }, select: inspectionSelect });
    });
  }

  async complete(id: number, actor: AuthUser) {
    const current = await this.requireInspection(id);
    this.assertCanOperate(actor, current.servicio);
    this.assertDraft(current.estado);
    this.assertInProgress(current.servicio.estado);
    this.validation.assertComplete(current);

    return this.prisma.$transaction(async (tx) => {
      await this.lockService(tx, current.servicioId);
      const changed = await tx.inspeccion.updateMany({
        where: { id, estado: DRAFT_INSPECTION },
        data: { estado: COMPLETED_INSPECTION },
      });
      if (changed.count !== 1) {
        throw new ConflictException('La inspección ya fue completada');
      }
      const reviewed = await tx.servicioDispositivo.updateMany({
        where: { servicioId: current.servicioId, dispositivoId: current.dispositivoId },
        data: { estado: REVIEWED },
      });
      if (reviewed.count !== 1) {
        throw new ConflictException('El dispositivo ya no está asignado al servicio');
      }
      return tx.inspeccion.findUniqueOrThrow({ where: { id }, select: inspectionSelect });
    });
  }

  async latestService(actor: AuthUser): Promise<{ servicioId: number | null; fecha: Date | null }> {
    const row = await this.prisma.inspeccion.findFirst({
      where: {
        estado: { in: [DRAFT_INSPECTION, COMPLETED_INSPECTION] },
        servicio: {
          estado: { not: FINISHED_SERVICE },
          ...(actor.rol === 'TECNICO' ? this.assignedWhere(actor.id) : {}),
        },
      },
      orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
      select: { servicioId: true, fecha: true },
    });
    return row ?? { servicioId: null, fecha: null };
  }

  async findByService(servicioId: number, query: QueryInspectionsDto, actor: AuthUser) {
    const service = await this.requireService(servicioId);
    assertAssignedTechnician(actor, this.accessIds(service));
    return this.paginate({
      ...this.filters(query),
      servicioId,
    }, query.page, query.pageSize);
  }

  async findOne(id: number, actor: AuthUser) {
    const inspection = await this.requireInspection(id);
    assertAssignedTechnician(actor, this.accessIds(inspection.servicio));
    return inspection;
  }

  async findByDevice(dispositivoId: number, query: QueryDeviceInspectionsDto, actor: AuthUser) {
    const device = await this.prisma.dispositivo.findUnique({
      where: { id: dispositivoId },
      select: { id: true },
    });
    if (!device) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    if (actor.rol === 'TECNICO' && query.servicioId !== undefined) {
      const allowed = await this.prisma.servicio.count({
        where: { id: query.servicioId, ...this.assignedWhere(actor.id) },
      });
      if (allowed === 0) {
        throw new ForbiddenException('No tienes acceso a este recurso');
      }
    }

    return this.paginate(
      {
        dispositivoId,
        ...(query.estado ? { estado: query.estado } : {}),
        ...(query.servicioId ? { servicioId: query.servicioId } : {}),
        ...this.dateFilter(query.desde, query.hasta),
        ...(actor.rol === 'TECNICO' ? { servicio: this.assignedWhere(actor.id) } : {}),
      },
      query.page,
      query.pageSize,
      { fecha: 'desc' },
    );
  }

  private async paginate(
    where: Prisma.InspeccionWhereInput,
    page: number,
    pageSize: number,
    order: Prisma.InspeccionOrderByWithRelationInput = { id: 'desc' },
  ) {
    const [total, data] = await this.prisma.$transaction([
      this.prisma.inspeccion.count({ where }),
      this.prisma.inspeccion.findMany({
        where,
        select: inspectionSelect,
        orderBy: 'fecha' in order ? [order, { id: 'desc' }] : [order],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return {
      data,
      meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  }

  private filters(query: QueryInspectionsDto): Prisma.InspeccionWhereInput {
    return {
      ...(query.dispositivoId ? { dispositivoId: query.dispositivoId } : {}),
      ...(query.estado ? { estado: query.estado } : {}),
      ...(query.tecnicoId ? { tecnicoId: query.tecnicoId } : {}),
      ...(query.tipoCodigo
        ? { dispositivo: { tipo: { codigo: query.tipoCodigo } } }
        : {}),
      ...this.dateFilter(query.desde, query.hasta),
    };
  }

  private dateFilter(desde?: string, hasta?: string): Prisma.InspeccionWhereInput {
    if (!desde && !hasta) {
      return {};
    }
    return {
      fecha: {
        ...(desde ? { gte: new Date(desde) } : {}),
        ...(hasta ? { lte: new Date(hasta) } : {}),
      },
    };
  }

  private async writeDetails(
    tx: Prisma.TransactionClient,
    inspeccionId: number,
    dto: InspectionPayload,
  ): Promise<void> {
    if (dto.organismos) {
      await tx.inspeccionOrganismo.deleteMany({ where: { inspeccionId } });
      if (dto.organismos.length > 0) {
        await tx.inspeccionOrganismo.createMany({
          data: dto.organismos.map((line) => ({
            inspeccionId,
            organismoId: line.organismoId,
            cantidad: line.cantidad,
          })),
        });
      }
    }
    if (dto.accionIds) {
      await tx.inspeccionAccion.deleteMany({ where: { inspeccionId } });
      if (dto.accionIds.length > 0) {
        await tx.inspeccionAccion.createMany({
          data: dto.accionIds.map((accionId) => ({ inspeccionId, accionId })),
        });
      }
    }
    if (dto.condicionIds) {
      await tx.inspeccionCondicion.deleteMany({ where: { inspeccionId } });
      if (dto.condicionIds.length > 0) {
        await tx.inspeccionCondicion.createMany({
          data: dto.condicionIds.map((condicionId) => ({ inspeccionId, condicionId })),
        });
      }
    }
    if (dto.correctivaIds) {
      await tx.inspeccionCorrectiva.deleteMany({ where: { inspeccionId } });
      if (dto.correctivaIds.length > 0) {
        await tx.inspeccionCorrectiva.createMany({
          data: dto.correctivaIds.map((correctivaId) => ({ inspeccionId, correctivaId })),
        });
      }
    }
    if (dto.cambioIds) {
      await tx.inspeccionCambio.deleteMany({ where: { inspeccionId } });
      if (dto.cambioIds.length > 0) {
        await tx.inspeccionCambio.createMany({
          data: dto.cambioIds.map((cambioId) => ({ inspeccionId, cambioId })),
        });
      }
    }
    if (dto.evidencias) {
      await tx.inspeccionEvidencia.deleteMany({ where: { inspeccionId } });
      if (dto.evidencias.length > 0) {
        await tx.inspeccionEvidencia.createMany({
          data: dto.evidencias.map((line) => ({
            inspeccionId,
            organismoEvidenciaId: line.organismoEvidenciaId,
            cantidad: line.cantidad,
          })),
        });
      }
    }
    if (dto.aplicaciones) {
      await tx.aplicacionProducto.deleteMany({ where: { inspeccionId } });
      if (dto.aplicaciones.length > 0) {
        await tx.aplicacionProducto.createMany({
          data: dto.aplicaciones.map((line) => ({
            inspeccionId,
            productoId: line.productoId,
            cantidad: line.cantidad,
            ubicacion: line.ubicacion,
            metodo: line.metodo,
            dosis: line.dosis,
          })),
        });
      }
    }
  }

  private async requireService(id: number): Promise<ServiceAccess> {
    const service = await this.prisma.servicio.findUnique({
      where: { id },
      select: {
        id: true,
        estado: true,
        instalacionId: true,
        tecnicoId: true,
        tecnicos: { select: { usuarioId: true } },
      },
    });
    if (!service) {
      throw new NotFoundException('Servicio no encontrado');
    }
    return service;
  }

  private async requireAssignedDevice(service: ServiceAccess, dispositivoId: number) {
    const device = await this.prisma.dispositivo.findUnique({
      where: { id: dispositivoId },
      select: {
        id: true,
        estado: true,
        instalacionId: true,
        tipo: { select: { codigo: true } },
      },
    });
    if (!device) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    if (device.instalacionId !== service.instalacionId) {
      throw new ConflictException('El dispositivo pertenece a otra instalación');
    }
    const assignment = await this.prisma.servicioDispositivo.findFirst({
      where: { servicioId: service.id, dispositivoId },
      select: { id: true },
    });
    if (!assignment) {
      throw new ConflictException('El dispositivo no está asignado al servicio');
    }
    if (device.estado !== ACTIVE_DEVICE_STATUS) {
      throw new ConflictException('El dispositivo está inactivo');
    }
    return device;
  }

  private async requireInspection(id: number) {
    const inspection = await this.prisma.inspeccion.findUnique({
      where: { id },
      select: {
        ...inspectionSelect,
        servicio: {
          select: {
            id: true,
            folio: true,
            estado: true,
            tecnicoId: true,
            tecnicos: { select: { usuarioId: true } },
          },
        },
        condiciones: { select: { condicionId: true, condicion: { select: { codigo: true, nombre: true } } } },
      },
    });
    if (!inspection) {
      throw new NotFoundException('Inspección no encontrada');
    }
    return inspection;
  }

  private async lockService(tx: Prisma.TransactionClient, servicioId: number): Promise<void> {
    await lockAdvisoryPair(tx, servicioId, 0, {
      first: 'El servicio',
      second: 'La clave de bloqueo',
    });
    const service = await tx.servicio.findUnique({
      where: { id: servicioId },
      select: { estado: true },
    });
    if (!service || service.estado !== IN_PROGRESS_SERVICE) {
      throw new ConflictException('El servicio no está en proceso');
    }
  }

  private assertInProgress(estado: string): void {
    if (estado !== IN_PROGRESS_SERVICE) {
      throw new ConflictException('El servicio no está en proceso');
    }
  }

  private assertDraft(estado: string): void {
    if (estado !== DRAFT_INSPECTION) {
      throw new ConflictException('La inspección ya no se puede modificar');
    }
  }

  private assertCanOperate(
    actor: AuthUser,
    service: { tecnicoId: number; tecnicos: { usuarioId: number }[] },
  ): void {
    if (actor.rol === 'ADMIN') {
      return;
    }
    if (actor.rol === 'TECNICO' && this.accessIds(service).includes(actor.id)) {
      return;
    }
    throw new ForbiddenException('No tienes acceso a este recurso');
  }

  private accessIds(service: { tecnicoId: number; tecnicos: { usuarioId: number }[] }): number[] {
    return [...new Set([service.tecnicoId, ...service.tecnicos.map((row) => row.usuarioId)])];
  }

  private assignedWhere(userId: number): Prisma.ServicioWhereInput {
    return {
      OR: [{ tecnicoId: userId }, { tecnicos: { some: { usuarioId: userId } } }],
    };
  }
}
