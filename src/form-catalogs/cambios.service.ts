import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCambioDto, UpdateCambioDto } from './dto/cambio.dto.js';
import { pageMeta, type PageQueryDto } from './dto/page-query.dto.js';

const select = { id: true, codigo: true, nombre: true } as const;

function isUniqueConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}

@Injectable()
export class CambiosService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCambioDto) {
    try {
      return await this.prisma.cambio.create({
        data: { codigo: dto.codigo.trim().toUpperCase(), nombre: dto.nombre.trim() },
        select,
      });
    } catch (error) {
      if (isUniqueConflict(error)) {
        throw new ConflictException('Ya existe un cambio con ese código');
      }
      throw error;
    }
  }

  async findAll(query: PageQueryDto) {
    const term = query.search?.trim();
    const where: Prisma.CambioWhereInput = term
      ? {
          OR: [
            { codigo: { contains: term, mode: 'insensitive' } },
            { nombre: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {};
    const [total, data] = await this.prisma.$transaction([
      this.prisma.cambio.count({ where }),
      this.prisma.cambio.findMany({
        where,
        select,
        orderBy: [{ codigo: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return { data, meta: pageMeta(query.page, query.pageSize, total) };
  }

  async findOne(id: number) {
    const cambio = await this.prisma.cambio.findUnique({ where: { id }, select });
    if (!cambio) {
      throw new NotFoundException('Cambio no encontrado');
    }
    return cambio;
  }

  async update(id: number, dto: UpdateCambioDto) {
    if (dto.codigo === undefined && dto.nombre === undefined) {
      throw new BadRequestException('No hay datos para actualizar');
    }
    await this.findOne(id);
    try {
      return await this.prisma.cambio.update({
        where: { id },
        data: {
          ...(dto.codigo === undefined ? {} : { codigo: dto.codigo.trim().toUpperCase() }),
          ...(dto.nombre === undefined ? {} : { nombre: dto.nombre.trim() }),
        },
        select,
      });
    } catch (error) {
      if (isUniqueConflict(error)) {
        throw new ConflictException('Ya existe un cambio con ese código');
      }
      throw error;
    }
  }

  async remove(id: number) {
    await this.findOne(id);
    const [inspecciones, formularios] = await this.prisma.$transaction([
      this.prisma.inspeccionCambio.count({ where: { cambioId: id } }),
      this.prisma.tipoDispositivoCambio.count({ where: { cambioId: id } }),
    ]);
    if (inspecciones > 0 || formularios > 0) {
      throw new ConflictException('El cambio está en uso y no se puede eliminar');
    }
    await this.prisma.cambio.delete({ where: { id } });
    return { id };
  }
}
