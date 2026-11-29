import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateInspectionDto } from './dto/create-inspection.dto.js';
import type { UpdateInspectionDto } from './dto/update-inspection.dto.js';

export const FORM_TYPES = ['INT_VOL', 'INT_ROE', 'EXT_ROE'] as const;
export type FormType = (typeof FORM_TYPES)[number];

export type InspectionPayload = Pick<
  CreateInspectionDto,
  | 'observaciones'
  | 'organismos'
  | 'accionIds'
  | 'condicionIds'
  | 'correctivaIds'
  | 'cambioIds'
  | 'evidencias'
  | 'aplicaciones'
>;

function hasCapturedEvidence(evidencias: { cantidad: number }[] | undefined): boolean {
  return (evidencias ?? []).some((line) => Number.isInteger(line.cantidad) && line.cantidad >= 0);
}

type StoredInspection = {
  condiciones: { condicionId: number }[];
  evidencias?: { cantidad: number }[];
  dispositivo: { tipo: { codigo: string } };
};

@Injectable()
export class InspectionValidationService {
  constructor(private readonly prisma: PrismaService) {}

  assertFormType(codigo: string): FormType {
    if (!FORM_TYPES.includes(codigo as FormType)) {
      throw new BadRequestException('El tipo de dispositivo no tiene formulario');
    }
    return codigo as FormType;
  }

  async assertDraft(tipo: FormType, dto: InspectionPayload | UpdateInspectionDto): Promise<void> {
    this.assertFormType(tipo);
    this.assertUniqueOrganisms(dto.organismos);
    this.assertUniqueIds(
      dto.evidencias?.map((line) => line.organismoEvidenciaId),
      'Hay evidencias duplicadas',
    );
    this.assertUniqueIds(
      dto.aplicaciones?.map((line) => line.productoId),
      'Hay plaguicidas duplicados',
    );
    await this.assertCatalogs(dto);
  }

  assertComplete(inspection: StoredInspection): void {
    const tipo = this.assertFormType(inspection.dispositivo.tipo.codigo);
    if (inspection.condiciones.length === 0) {
      throw new BadRequestException('La inspección requiere al menos una condición');
    }
    if (tipo === 'EXT_ROE' && !hasCapturedEvidence(inspection.evidencias)) {
      throw new BadRequestException(
        'Falta la evidencia de actividad requerida para completar esta inspección',
      );
    }
  }

  private assertUniqueOrganisms(
    organismos: InspectionPayload['organismos'],
  ): void {
    if (!organismos) {
      return;
    }
    const ids = organismos.map((line) => line.organismoId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Hay organismos duplicados');
    }
  }

  private assertUniqueIds(ids: number[] | undefined, message: string): void {
    if (!ids) {
      return;
    }
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(message);
    }
  }

  private async assertCatalogs(dto: InspectionPayload | UpdateInspectionDto): Promise<void> {
    await this.assertIds(dto.organismos?.map((line) => line.organismoId) ?? [], (ids) =>
      this.prisma.organismo.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    );
    await this.assertIds(dto.accionIds ?? [], (ids) =>
      this.prisma.accion.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    );
    await this.assertIds(dto.condicionIds ?? [], (ids) =>
      this.prisma.condicion.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    );
    await this.assertIds(dto.correctivaIds ?? [], (ids) =>
      this.prisma.accionCorrectiva.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      }),
    );
    await this.assertIds(dto.cambioIds ?? [], (ids) =>
      this.prisma.cambio.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    );
    await this.assertIds(
      dto.evidencias?.map((line) => line.organismoEvidenciaId) ?? [],
      (ids) =>
        this.prisma.organismoEvidencia.findMany({
          where: { id: { in: ids } },
          select: { id: true },
        }),
    );
    await this.assertIds(
      dto.aplicaciones?.map((line) => line.productoId) ?? [],
      (ids) =>
        this.prisma.productoPlaguicida.findMany({
          where: { id: { in: ids } },
          select: { id: true },
        }),
    );
  }

  private async assertIds(
    ids: number[],
    load: (ids: number[]) => Promise<{ id: number }[]>,
  ): Promise<void> {
    if (ids.length === 0) {
      return;
    }
    const rows = await load(ids);
    if (rows.length !== new Set(ids).size) {
      throw new BadRequestException('Un elemento del catálogo no existe');
    }
  }
}
