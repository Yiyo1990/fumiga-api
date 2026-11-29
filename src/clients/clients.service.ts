import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { QueryClientsDto } from './dto/query-clients.dto.js';
import { UpdateClientDto } from './dto/update-client.dto.js';
import { UpdateClientStatusDto } from './dto/update-client-status.dto.js';

const clientSelect = {
  id: true,
  razonSocial: true,
  nombreComercial: true,
  rfc: true,
  telefono: true,
  email: true,
  activo: true,
} as const;

export type ClientView = {
  id: number;
  razonSocial: string;
  nombreComercial: string;
  rfc: string;
  telefono: string;
  email: string;
  activo: boolean;
};

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateClientDto): Promise<ClientView> {
    try {
      return await this.prisma.cliente.create({
        data: {
          razonSocial: dto.razonSocial.trim(),
          nombreComercial: dto.nombreComercial.trim(),
          rfc: dto.rfc.trim().toUpperCase(),
          telefono: dto.telefono.trim(),
          email: dto.email.trim().toLowerCase(),
          activo: dto.activo ?? true,
        },
        select: clientSelect,
      });
    } catch (error) {
      this.rethrowConflict(error);
      throw error;
    }
  }

  async findAll(query: QueryClientsDto) {
    const where: Prisma.ClienteWhereInput = {
      ...(query.search
        ? {
            OR: [
              { razonSocial: { contains: query.search, mode: 'insensitive' } },
              { nombreComercial: { contains: query.search, mode: 'insensitive' } },
              { rfc: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.activo === undefined ? {} : { activo: query.activo }),
    };
    const orderBy: Prisma.ClienteOrderByWithRelationInput[] = [
      { [query.sortBy]: query.order },
      ...(query.sortBy === 'id' ? [] : [{ id: 'asc' as const }]),
    ];

    const [total, data] = await this.prisma.$transaction([
      this.prisma.cliente.count({ where }),
      this.prisma.cliente.findMany({
        where,
        select: clientSelect,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      data,
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }

  async findOne(id: number) {
    const client = await this.prisma.cliente.findUnique({
      where: { id },
      select: {
        ...clientSelect,
        instalaciones: {
          select: {
            id: true,
            nombre: true,
            direccion: true,
            contactoNombre: true,
            activo: true,
          },
          orderBy: { id: 'asc' },
        },
      },
    });
    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }
    return client;
  }

  async update(id: number, dto: UpdateClientDto): Promise<ClientView> {
    await this.ensureExists(id);
    try {
      return await this.prisma.cliente.update({
        where: { id },
        data: {
          ...(dto.razonSocial ? { razonSocial: dto.razonSocial.trim() } : {}),
          ...(dto.nombreComercial
            ? { nombreComercial: dto.nombreComercial.trim() }
            : {}),
          ...(dto.rfc ? { rfc: dto.rfc.trim().toUpperCase() } : {}),
          ...(dto.telefono ? { telefono: dto.telefono.trim() } : {}),
          ...(dto.email ? { email: dto.email.trim().toLowerCase() } : {}),
        },
        select: clientSelect,
      });
    } catch (error) {
      this.rethrowConflict(error);
      throw error;
    }
  }

  async updateStatus(id: number, dto: UpdateClientStatusDto): Promise<ClientView> {
    await this.ensureExists(id);
    return this.prisma.cliente.update({
      where: { id },
      data: { activo: dto.activo },
      select: clientSelect,
    });
  }

  private async ensureExists(id: number): Promise<void> {
    const client = await this.prisma.cliente.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }
  }

  private rethrowConflict(error: unknown): void {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('El cliente entra en conflicto con uno existente');
    }
  }
}
