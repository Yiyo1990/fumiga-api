import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../auth/current-user.js';
import { pageMeta, type PageQueryDto } from '../form-catalogs/dto/page-query.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateEvidenceOrganismDto } from './dto/create-evidence-organism.dto.js';
import type { UpdateEvidenceOrganismDto } from './dto/update-evidence-organism.dto.js';

const select = { id: true, codigo: true, nombre: true } as const;

function isUniqueConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}

function normalized(dto: { codigo?: string; nombre?: string }) {
  return {
    ...(dto.codigo === undefined ? {} : { codigo: dto.codigo.trim().toUpperCase() }),
    ...(dto.nombre === undefined ? {} : { nombre: dto.nombre.trim() }),
  };
}

@Injectable()
export class EvidenceOrganismsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateEvidenceOrganismDto) {
    const data = normalized(dto);
    if (!data.codigo || !data.nombre) {
      throw new BadRequestException('El código y el nombre son obligatorios');
    }
    try {
      return await this.prisma.organismoEvidencia.create({
        data: { codigo: data.codigo, nombre: data.nombre },
        select,
      });
    } catch (error) {
      if (isUniqueConflict(error)) {
        throw new ConflictException('Ya existe un organismo de evidencia con ese código');
      }
      throw error;
    }
  }

  async findAll(actor: AuthUser, query: PageQueryDto) {
    const term = query.search?.trim();
    const where: Prisma.OrganismoEvidenciaWhereInput = {
      ...(actor.rol === 'TECNICO' ? { tipos: { some: {} } } : {}),
      ...(term
        ? {
            OR: [
              { codigo: { contains: term, mode: 'insensitive' } },
              { nombre: { contains: term, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.organismoEvidencia.count({ where }),
      this.prisma.organismoEvidencia.findMany({
        where,
        select,
        orderBy: [{ codigo: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return { data, meta: pageMeta(query.page, query.pageSize, total) };
  }

  async findOne(id: number, actor: AuthUser) {
    const organism = await this.prisma.organismoEvidencia.findUnique({
      where: { id },
      select: { ...select, _count: { select: { tipos: true } } },
    });
    if (!organism || (actor.rol === 'TECNICO' && organism._count.tipos === 0)) {
      throw new NotFoundException('Organismo de evidencia no encontrado');
    }
    return { id: organism.id, codigo: organism.codigo, nombre: organism.nombre };
  }

  async update(id: number, dto: UpdateEvidenceOrganismDto) {
    const data = normalized(dto);
    if (data.codigo === undefined && data.nombre === undefined) {
      throw new BadRequestException('No hay datos para actualizar');
    }
    if (data.codigo === '' || data.nombre === '') {
      throw new BadRequestException('El código y el nombre no pueden quedar vacíos');
    }
    await this.requireAny(id);
    try {
      return await this.prisma.organismoEvidencia.update({ where: { id }, data, select });
    } catch (error) {
      if (isUniqueConflict(error)) {
        throw new ConflictException('Ya existe un organismo de evidencia con ese código');
      }
      throw error;
    }
  }

  private async requireAny(id: number) {
    const organism = await this.prisma.organismoEvidencia.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!organism) {
      throw new NotFoundException('Organismo de evidencia no encontrado');
    }
    return organism;
  }
}
