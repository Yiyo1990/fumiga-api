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
import { AppConfigService } from '../config/app-config.service.js';
import { lockAdvisoryPair } from '../prisma/advisory-lock.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { FINISHED_SERVICE, IN_PROGRESS_SERVICE } from '../services/service-status.js';
import { ClosureValidationService, type ClosureReport } from './closure-validation.service.js';
import type { SaveClosureDto } from './dto/save-closure.dto.js';
import type { UploadSignatureDto } from './dto/upload-signature.dto.js';
import { assertPng } from './png-signature.js';
import { SignatureStorageService } from './signature-storage.service.js';

const ALLOWED_MIME = new Set(['image/png', 'application/octet-stream']);

type ServiceAccess = {
  id: number;
  estado: string;
  tecnicoId: number;
  tecnicos: { usuarioId: number }[];
};

@Injectable()
export class ServiceClosureService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validation: ClosureValidationService,
    private readonly storage: SignatureStorageService,
    private readonly config: AppConfigService,
  ) {}

  async validate(id: number, actor: AuthUser): Promise<ClosureReport> {
    const service = await this.requireService(id);
    this.assertCanView(actor, service);
    return this.validation.evaluate(id);
  }

  async save(id: number, dto: SaveClosureDto, actor: AuthUser) {
    const service = await this.requireService(id);
    this.assertCanOperate(actor, service);
    this.assertOpen(service.estado);
    await this.prisma.servicio.update({
      where: { id },
      data: { observaciones: dto.observaciones.trim() },
    });
    return this.evidence(id, actor);
  }

  async saveSignature(
    id: number,
    file: { mimetype?: string; buffer: Buffer } | undefined,
    dto: UploadSignatureDto,
    actor: AuthUser,
  ) {
    const service = await this.requireService(id);
    this.assertCanOperate(actor, service);
    this.assertOpen(service.estado);
    if (!file?.buffer) {
      throw new BadRequestException('El archivo de la firma es obligatorio');
    }
    if (file.mimetype && !ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException('La firma debe ser una imagen PNG');
    }
    assertPng(file.buffer, this.config.signatureMaxBytes);
    const stored = await this.storage.save(id, file.buffer);
    const firma = await this.prisma.firma.create({
      data: {
        servicioId: id,
        usuarioId: actor.id,
        tipoFirmante: dto.tipoFirmante?.trim() || 'CLIENTE',
        nombreFirmante: dto.nombreFirmante.trim(),
        archivoUrl: stored.key,
        fecha: new Date(),
      },
      select: this.signatureSelect(),
    });
    return this.toSignature(firma);
  }

  async signature(id: number, actor: AuthUser) {
    const service = await this.requireService(id);
    this.assertCanView(actor, service);
    const firma = await this.latestSignature(id);
    if (!firma) {
      throw new NotFoundException('El servicio no tiene firma');
    }
    return this.toSignature(firma);
  }

  async signatureFile(id: number, actor: AuthUser): Promise<Buffer> {
    const meta = await this.signature(id, actor);
    const firma = await this.latestSignature(id);
    if (!firma) {
      throw new NotFoundException('El servicio no tiene firma');
    }
    const bytes = await this.storage.read(firma.archivoUrl);
    const hash = this.storage.hashFromKey(firma.archivoUrl);
    if (meta.hash !== hash) {
      throw new ConflictException('La evidencia de la firma no es íntegra');
    }
    return bytes;
  }

  async finalize(id: number, actor: AuthUser) {
    const service = await this.requireService(id);
    this.assertCanOperate(actor, service);

    return this.prisma.$transaction(async (tx) => {
      await lockAdvisoryPair(tx, id, 0, {
        first: 'El servicio',
        second: 'La clave de bloqueo',
      });
      const report = await this.validation.evaluateWith(tx, id);
      if (!report.puedeFinalizar) {
        throw new BadRequestException(report.motivos.join('. '));
      }
      const changed = await tx.servicio.updateMany({
        where: { id, estado: IN_PROGRESS_SERVICE },
        data: { estado: FINISHED_SERVICE, fin: new Date() },
      });
      if (changed.count !== 1) {
        throw new ConflictException('El servicio ya fue finalizado');
      }
      await tx.auditoriaEvento.create({
        data: {
          usuarioId: actor.id,
          entidad: 'Servicio',
          entidadId: id,
          accion: 'FINALIZAR',
          fecha: new Date(),
        },
      });
      return this.evidenceWith(tx, id);
    });
  }

  async evidence(id: number, actor: AuthUser) {
    const service = await this.requireService(id);
    this.assertCanView(actor, service);
    return this.evidenceWith(this.prisma, id);
  }

  private async evidenceWith(db: Prisma.TransactionClient | PrismaService, id: number) {
    const service = await db.servicio.findUnique({
      where: { id },
      select: {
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
            cliente: { select: { id: true, razonSocial: true } },
          },
        },
        tecnico: { select: { id: true, nombre: true } },
        tecnicos: { select: { usuario: { select: { id: true, nombre: true } } } },
      },
    });
    if (!service) {
      throw new NotFoundException('Servicio no encontrado');
    }
    const report = await this.validation.evaluateWith(db, id);
    const firma = await db.firma.findFirst({
      where: { servicioId: id },
      orderBy: { id: 'desc' },
      select: this.signatureSelect(),
    });
    const cierre = await db.auditoriaEvento.findFirst({
      where: { entidad: 'Servicio', entidadId: id, accion: 'FINALIZAR' },
      orderBy: { id: 'desc' },
      select: { fecha: true, usuario: { select: { id: true, nombre: true } } },
    });
    const technicians = new Map<number, { id: number; nombre: string }>();
    technicians.set(service.tecnico.id, service.tecnico);
    for (const row of service.tecnicos) {
      technicians.set(row.usuario.id, row.usuario);
    }

    return {
      id: service.id,
      folio: service.folio,
      estado: service.estado,
      inicio: service.inicio,
      fin: service.fin,
      observaciones: service.observaciones,
      instalacion: service.instalacion,
      tecnicos: [...technicians.values()],
      totalDispositivos: report.totalDispositivos,
      revisados: report.revisados,
      omitidos: report.omitidos,
      firma: firma ? this.toSignature(firma) : null,
      finalizadoPor: cierre?.usuario ?? null,
      finalizadoEn: cierre?.fecha ?? service.fin,
    };
  }

  private async latestSignature(servicioId: number) {
    return this.prisma.firma.findFirst({
      where: { servicioId },
      orderBy: { id: 'desc' },
      select: this.signatureSelect(),
    });
  }

  private signatureSelect() {
    return {
      id: true,
      nombreFirmante: true,
      tipoFirmante: true,
      fecha: true,
      archivoUrl: true,
      usuario: { select: { id: true, nombre: true } },
    } as const;
  }

  private toSignature(firma: {
    id: number;
    nombreFirmante: string;
    tipoFirmante: string;
    fecha: Date;
    archivoUrl: string;
    usuario: { id: number; nombre: string };
  }) {
    return {
      id: firma.id,
      nombreFirmante: firma.nombreFirmante,
      tipoFirmante: firma.tipoFirmante,
      fecha: firma.fecha,
      hash: this.storage.hashFromKey(firma.archivoUrl),
      registradaPor: firma.usuario,
    };
  }

  private async requireService(id: number): Promise<ServiceAccess> {
    const service = await this.prisma.servicio.findUnique({
      where: { id },
      select: {
        id: true,
        estado: true,
        tecnicoId: true,
        tecnicos: { select: { usuarioId: true } },
      },
    });
    if (!service) {
      throw new NotFoundException('Servicio no encontrado');
    }
    return service;
  }

  private assertOpen(estado: string): void {
    if (estado !== IN_PROGRESS_SERVICE) {
      throw new ConflictException('El servicio no admite cambios');
    }
  }

  private assertCanView(actor: AuthUser, service: ServiceAccess): void {
    assertAssignedTechnician(actor, this.accessIds(service));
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

  private accessIds(service: ServiceAccess): number[] {
    return [...new Set([service.tecnicoId, ...service.tecnicos.map((row) => row.usuarioId)])];
  }
}
