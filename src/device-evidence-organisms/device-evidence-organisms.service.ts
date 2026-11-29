import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const tipoSelect = { id: true, codigo: true, nombre: true } as const;
const organismoSelect = { id: true, codigo: true, nombre: true } as const;

@Injectable()
export class DeviceEvidenceOrganismsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByDeviceType(tipoDispositivoId: number) {
    const tipo = await this.prisma.tipoDispositivo.findUnique({
      where: { id: tipoDispositivoId },
      select: tipoSelect,
    });
    if (!tipo) {
      throw new NotFoundException('Tipo de dispositivo no encontrado');
    }
    const links = await this.prisma.tipoDispositivoOrganismoEvidencia.findMany({
      where: { tipoDispositivoId },
      orderBy: [{ evidencia: { codigo: 'asc' } }, { id: 'asc' }],
      select: { evidencia: { select: organismoSelect } },
    });
    const seen = new Set<number>();
    const organismosEvidencia = links.flatMap((link) => {
      if (seen.has(link.evidencia.id)) {
        return [];
      }
      seen.add(link.evidencia.id);
      return [link.evidencia];
    });
    return { tipoDispositivo: tipo, organismosEvidencia };
  }

  async assign(tipoDispositivoId: number, organismoEvidenciaId: number) {
    const tipo = await this.prisma.tipoDispositivo.findUnique({
      where: { id: tipoDispositivoId },
      select: { id: true },
    });
    if (!tipo) {
      throw new NotFoundException('Tipo de dispositivo no encontrado');
    }
    const organismo = await this.prisma.organismoEvidencia.findUnique({
      where: { id: organismoEvidenciaId },
      select: { id: true },
    });
    if (!organismo) {
      throw new NotFoundException('Organismo de evidencia no encontrado');
    }
    const existente = await this.prisma.tipoDispositivoOrganismoEvidencia.findFirst({
      where: { tipoDispositivoId, evidenciaId: organismoEvidenciaId },
      select: { id: true },
    });
    if (existente) {
      throw new ConflictException('La relación ya existe');
    }
    const created = await this.prisma.tipoDispositivoOrganismoEvidencia.create({
      data: { tipoDispositivoId, evidenciaId: organismoEvidenciaId },
      select: {
        id: true,
        tipoDispositivo: { select: tipoSelect },
        evidencia: { select: organismoSelect },
      },
    });
    return {
      id: created.id,
      tipoDispositivo: created.tipoDispositivo,
      organismoEvidencia: created.evidencia,
    };
  }

  async remove(tipoDispositivoId: number, organismoEvidenciaId: number) {
    const relacion = await this.prisma.tipoDispositivoOrganismoEvidencia.findFirst({
      where: { tipoDispositivoId, evidenciaId: organismoEvidenciaId },
      select: { id: true },
    });
    if (!relacion) {
      throw new NotFoundException('La relación no existe');
    }
    const historicas = await this.prisma.inspeccionEvidencia.count({
      where: {
        organismoEvidenciaId,
        inspeccion: { dispositivo: { tipoId: tipoDispositivoId } },
      },
    });
    if (historicas > 0) {
      throw new ConflictException(
        'Hay evidencias históricas de este organismo en el tipo de dispositivo y el modelo no permite desactivarlo',
      );
    }
    await this.prisma.tipoDispositivoOrganismoEvidencia.deleteMany({
      where: { tipoDispositivoId, evidenciaId: organismoEvidenciaId },
    });
    return { tipoDispositivoId, organismoEvidenciaId };
  }

  async assertAllowed(tipoDispositivoId: number, organismoEvidenciaId: number): Promise<void> {
    const organismo = await this.prisma.organismoEvidencia.findUnique({
      where: { id: organismoEvidenciaId },
      select: { id: true },
    });
    if (!organismo) {
      throw new NotFoundException('Organismo de evidencia no encontrado');
    }
    const relacion = await this.prisma.tipoDispositivoOrganismoEvidencia.findFirst({
      where: { tipoDispositivoId, evidenciaId: organismoEvidenciaId },
      select: { id: true },
    });
    if (!relacion) {
      throw new BadRequestException(
        'El organismo de evidencia no está permitido para este tipo de dispositivo',
      );
    }
  }
}
