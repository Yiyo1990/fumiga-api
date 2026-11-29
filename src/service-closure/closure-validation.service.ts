import { createHash } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  COMPLETED_INSPECTION,
  DRAFT_INSPECTION,
  IN_PROGRESS_SERVICE,
  OMITTED_REVIEW,
} from '../services/service-status.js';
import { SignatureStorageService } from './signature-storage.service.js';

export type ClosureReport = {
  servicioId: number;
  estado: string;
  puedeFinalizar: boolean;
  totalDispositivos: number;
  revisados: number;
  omitidos: number;
  pendientes: number;
  borradores: number;
  tieneFirma: boolean;
  tieneObservaciones: boolean;
  motivos: string[];
};

type Reader = Prisma.TransactionClient | PrismaService;

@Injectable()
export class ClosureValidationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SignatureStorageService,
  ) {}

  evaluate(servicioId: number): Promise<ClosureReport> {
    return this.evaluateWith(this.prisma, servicioId);
  }

  async evaluateWith(db: Reader, servicioId: number): Promise<ClosureReport> {
    const service = await db.servicio.findUnique({
      where: { id: servicioId },
      select: { id: true, estado: true, observaciones: true },
    });
    if (!service) {
      throw new NotFoundException('Servicio no encontrado');
    }

    const [devices, completed, borradores, firma] = await Promise.all([
      db.servicioDispositivo.findMany({
        where: { servicioId },
        select: { dispositivoId: true, estado: true },
      }),
      db.inspeccion.findMany({
        where: { servicioId, estado: COMPLETED_INSPECTION },
        select: { dispositivoId: true },
        distinct: ['dispositivoId'],
      }),
      db.inspeccion.count({
        where: { servicioId, estado: DRAFT_INSPECTION },
      }),
      db.firma.findFirst({
        where: { servicioId },
        orderBy: { id: 'desc' },
        select: { archivoUrl: true },
      }),
    ]);

    const assigned = new Set(devices.map((row) => row.dispositivoId));
    const revisados = completed.filter((row) => assigned.has(row.dispositivoId)).length;
    const omitidos = devices.filter((row) => row.estado === OMITTED_REVIEW).length;
    const totalDispositivos = devices.length;
    const pendientes = Math.max(0, totalDispositivos - revisados);
    const tieneObservaciones = Boolean(service.observaciones?.trim());
    const tieneFirma = await this.signatureIsIntact(firma?.archivoUrl);
    const motivos: string[] = [];

    if (service.estado !== IN_PROGRESS_SERVICE) {
      motivos.push('El servicio no está en proceso');
    }
    if (totalDispositivos === 0) {
      motivos.push('El servicio no tiene dispositivos asignados');
    }
    if (pendientes > 0) {
      motivos.push(`Existen ${pendientes} dispositivos pendientes`);
    }
    if (borradores > 0) {
      motivos.push(
        borradores === 1
          ? 'Existe 1 inspección en borrador'
          : `Existen ${borradores} inspecciones en borrador`,
      );
    }
    if (omitidos > 0) {
      motivos.push('Hay dispositivos omitidos sin una autorización registrada');
    }
    if (!tieneObservaciones) {
      motivos.push('Faltan las observaciones finales');
    }
    if (!tieneFirma) {
      motivos.push('No se ha registrado la firma del cliente');
    }

    return {
      servicioId,
      estado: service.estado,
      puedeFinalizar: motivos.length === 0,
      totalDispositivos,
      revisados,
      omitidos,
      pendientes,
      borradores,
      tieneFirma,
      tieneObservaciones,
      motivos,
    };
  }

  private async signatureIsIntact(key: string | undefined): Promise<boolean> {
    if (!key) {
      return false;
    }
    try {
      const bytes = await this.storage.read(key);
      const hash = createHash('sha256').update(bytes).digest('hex');
      return hash === this.storage.hashFromKey(key);
    } catch {
      return false;
    }
  }
}
