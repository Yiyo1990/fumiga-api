import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageMeta, type PageQueryDto } from './dto/page-query.dto.js';

const select = { id: true, codigo: true, nombre: true } as const;

@Injectable()
export class DeviceTypesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PageQueryDto) {
    const term = query.search?.trim();
    const where: Prisma.TipoDispositivoWhereInput = term
      ? {
          OR: [
            { codigo: { contains: term, mode: 'insensitive' } },
            { nombre: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {};
    const [total, data] = await this.prisma.$transaction([
      this.prisma.tipoDispositivo.count({ where }),
      this.prisma.tipoDispositivo.findMany({
        where,
        select,
        orderBy: [{ codigo: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return { data, meta: pageMeta(query.page, query.pageSize, total) };
  }
}
