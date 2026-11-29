import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/current-user.js';
import { assertAssignedTechnician } from '../auth/resource-access.js';
import { DeviceEvidenceOrganismsService } from '../device-evidence-organisms/device-evidence-organisms.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DRAFT_INSPECTION,
  FINISHED_SERVICE,
  IN_PROGRESS_SERVICE,
  PAUSED_SERVICE,
} from '../services/service-status.js';
import type { CreateInspectionEvidenceDto } from './dto/create-inspection-evidence.dto.js';
import type { UpdateInspectionEvidenceDto } from './dto/update-inspection-evidence.dto.js';

const evidenceSelect = {
  id: true,
  inspeccionId: true,
  cantidad: true,
  organismoEvidencia: { select: { id: true, codigo: true, nombre: true } },
} as const;

type ServiceAccess = {
  estado: string;
  tecnicoId: number;
  tecnicos: { usuarioId: number }[];
};

@Injectable()
export class InspectionEvidencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly allowance: DeviceEvidenceOrganismsService,
  ) {}

  async findAll(inspeccionId: number, actor: AuthUser) {
    const inspection = await this.requireInspection(inspeccionId);
    assertAssignedTechnician(actor, this.accessIds(inspection.servicio));
    return this.prisma.inspeccionEvidencia.findMany({
      where: { inspeccionId },
      orderBy: { id: 'asc' },
      select: evidenceSelect,
    });
  }

  async create(inspeccionId: number, dto: CreateInspectionEvidenceDto, actor: AuthUser) {
    const inspection = await this.requireWritable(inspeccionId, actor);
    await this.allowance.assertAllowed(inspection.dispositivo.tipoId, dto.organismoEvidenciaId);
    return this.prisma.inspeccionEvidencia.create({
      data: {
        inspeccionId,
        organismoEvidenciaId: dto.organismoEvidenciaId,
        cantidad: dto.cantidad,
      },
      select: evidenceSelect,
    });
  }

  async update(
    inspeccionId: number,
    evidenceId: number,
    dto: UpdateInspectionEvidenceDto,
    actor: AuthUser,
  ) {
    if (dto.organismoEvidenciaId === undefined && dto.cantidad === undefined) {
      throw new BadRequestException('No hay datos para actualizar');
    }
    const inspection = await this.requireWritable(inspeccionId, actor);
    const current = await this.requireEvidence(inspeccionId, evidenceId);
    const organismoEvidenciaId = dto.organismoEvidenciaId ?? current.organismoEvidenciaId;
    if (dto.organismoEvidenciaId !== undefined) {
      await this.allowance.assertAllowed(inspection.dispositivo.tipoId, organismoEvidenciaId);
    }
    return this.prisma.inspeccionEvidencia.update({
      where: { id: evidenceId },
      data: {
        ...(dto.cantidad === undefined ? {} : { cantidad: dto.cantidad }),
        ...(dto.organismoEvidenciaId === undefined ? {} : { organismoEvidenciaId }),
      },
      select: evidenceSelect,
    });
  }

  async remove(inspeccionId: number, evidenceId: number, actor: AuthUser) {
    await this.requireWritable(inspeccionId, actor);
    await this.requireEvidence(inspeccionId, evidenceId);
    await this.prisma.inspeccionEvidencia.delete({ where: { id: evidenceId } });
    return { id: evidenceId, inspeccionId };
  }

  private async requireWritable(inspeccionId: number, actor: AuthUser) {
    const inspection = await this.requireInspection(inspeccionId);
    this.assertCanCapture(actor, inspection.servicio);
    if (inspection.estado !== DRAFT_INSPECTION) {
      throw new ConflictException('La inspección ya no se puede modificar');
    }
    this.assertServiceInProgress(inspection.servicio.estado);
    const assignment = await this.prisma.servicioDispositivo.findFirst({
      where: { servicioId: inspection.servicioId, dispositivoId: inspection.dispositivoId },
      select: { id: true },
    });
    if (!assignment) {
      throw new ConflictException('El dispositivo no está asignado al servicio');
    }
    return inspection;
  }

  private async requireInspection(id: number) {
    const inspection = await this.prisma.inspeccion.findUnique({
      where: { id },
      select: {
        id: true,
        estado: true,
        servicioId: true,
        dispositivoId: true,
        servicio: {
          select: {
            estado: true,
            tecnicoId: true,
            tecnicos: { select: { usuarioId: true } },
          },
        },
        dispositivo: { select: { tipoId: true } },
      },
    });
    if (!inspection) {
      throw new NotFoundException('Inspección no encontrada');
    }
    return inspection;
  }

  private async requireEvidence(inspeccionId: number, evidenceId: number) {
    const evidence = await this.prisma.inspeccionEvidencia.findFirst({
      where: { id: evidenceId, inspeccionId },
      select: { id: true, organismoEvidenciaId: true },
    });
    if (!evidence) {
      throw new NotFoundException('Evidencia no encontrada');
    }
    return evidence;
  }

  private assertCanCapture(actor: AuthUser, service: ServiceAccess): void {
    if (actor.rol === 'ADMIN') {
      return;
    }
    if (actor.rol === 'TECNICO' && this.accessIds(service).includes(actor.id)) {
      return;
    }
    throw new ForbiddenException('No tienes acceso a este recurso');
  }

  private assertServiceInProgress(estado: string): void {
    if (estado === IN_PROGRESS_SERVICE) {
      return;
    }
    if (estado === PAUSED_SERVICE) {
      throw new ConflictException('El servicio está pausado');
    }
    if (estado === FINISHED_SERVICE) {
      throw new ConflictException('El servicio está finalizado');
    }
    throw new ConflictException('El servicio no está en proceso');
  }

  private accessIds(service: ServiceAccess): number[] {
    return [...new Set([service.tecnicoId, ...service.tecnicos.map((row) => row.usuarioId)])];
  }
}
