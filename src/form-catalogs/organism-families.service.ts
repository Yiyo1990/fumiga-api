import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrganismFamilyDto, UpdateOrganismFamilyDto } from './dto/organism-family.dto.js';
import { pageMeta, type PageQueryDto } from './dto/page-query.dto.js';

const select = { id: true, nombre: true } as const;

@Injectable()
export class OrganismFamiliesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrganismFamilyDto) {
    const nombre = dto.nombre.trim();
    const duplicada = await this.prisma.organismoFamilia.findFirst({
      where: { nombre: { equals: nombre, mode: 'insensitive' } },
      select: { id: true },
    });
    if (duplicada) {
      throw new ConflictException('Ya existe una familia con ese nombre');
    }
    return this.prisma.organismoFamilia.create({ data: { nombre }, select });
  }

  async findAll(query: PageQueryDto) {
    const where: Prisma.OrganismoFamiliaWhereInput = query.search
      ? { nombre: { contains: query.search.trim(), mode: 'insensitive' } }
      : {};
    const [total, data] = await this.prisma.$transaction([
      this.prisma.organismoFamilia.count({ where }),
      this.prisma.organismoFamilia.findMany({
        where,
        select,
        orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return { data, meta: pageMeta(query.page, query.pageSize, total) };
  }

  async findOne(id: number) {
    const familia = await this.prisma.organismoFamilia.findUnique({ where: { id }, select });
    if (!familia) {
      throw new NotFoundException('Familia de organismo no encontrada');
    }
    return familia;
  }

  async update(id: number, dto: UpdateOrganismFamilyDto) {
    if (dto.nombre === undefined) {
      throw new BadRequestException('No hay datos para actualizar');
    }
    await this.findOne(id);
    const nombre = dto.nombre.trim();
    const duplicada = await this.prisma.organismoFamilia.findFirst({
      where: { id: { not: id }, nombre: { equals: nombre, mode: 'insensitive' } },
      select: { id: true },
    });
    if (duplicada) {
      throw new ConflictException('Ya existe una familia con ese nombre');
    }
    return this.prisma.organismoFamilia.update({ where: { id }, data: { nombre }, select });
  }

  async remove(id: number) {
    await this.findOne(id);
    const organismos = await this.prisma.organismo.count({ where: { organismoFamId: id } });
    if (organismos > 0) {
      throw new ConflictException('La familia tiene organismos asociados');
    }
    await this.prisma.organismoFamilia.delete({ where: { id } });
    return { id };
  }
}
