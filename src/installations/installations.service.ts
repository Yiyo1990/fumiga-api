import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateInstallationDto } from './dto/create-installation.dto.js';
import { QueryInstallationsDto } from './dto/query-installations.dto.js';
import { UpdateInstallationDto } from './dto/update-installation.dto.js';
import { UpdateInstallationStatusDto } from './dto/update-installation-status.dto.js';

const installationSelect = {
  id: true,
  clienteId: true,
  nombre: true,
  direccion: true,
  contactoNombre: true,
  activo: true,
} as const;

const clientSummary = {
  id: true,
  razonSocial: true,
  nombreComercial: true,
  activo: true,
} as const;

@Injectable()
export class InstallationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateInstallationDto) {
    await this.ensureActiveClient(dto.clienteId);
    return this.prisma.instalacion.create({
      data: {
        clienteId: dto.clienteId,
        nombre: dto.nombre.trim(),
        direccion: dto.direccion.trim(),
        contactoNombre: dto.contactoNombre.trim(),
        activo: dto.activo ?? true,
      },
      select: installationSelect,
    });
  }

  async findAll(query: QueryInstallationsDto) {
    return this.paginate(query);
  }

  async findByClient(clienteId: number, query: QueryInstallationsDto) {
    const client = await this.prisma.cliente.findUnique({
      where: { id: clienteId },
      select: { id: true },
    });
    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }
    return this.paginate({ ...query, clienteId });
  }

  async findOne(id: number) {
    const installation = await this.prisma.instalacion.findUnique({
      where: { id },
      select: {
        ...installationSelect,
        cliente: { select: clientSummary },
        _count: { select: { dispositivos: true, servicios: true } },
      },
    });
    if (!installation) {
      throw new NotFoundException('Instalación no encontrada');
    }
    return installation;
  }

  async update(id: number, dto: UpdateInstallationDto) {
    const current = await this.prisma.instalacion.findUnique({
      where: { id },
      select: { id: true, clienteId: true },
    });
    if (!current) {
      throw new NotFoundException('Instalación no encontrada');
    }

    if (dto.clienteId !== undefined && dto.clienteId !== current.clienteId) {
      await this.assertCanTransfer(id);
      await this.ensureActiveClient(dto.clienteId);
    }

    return this.prisma.instalacion.update({
      where: { id },
      data: {
        ...(dto.clienteId !== undefined ? { clienteId: dto.clienteId } : {}),
        ...(dto.nombre ? { nombre: dto.nombre.trim() } : {}),
        ...(dto.direccion ? { direccion: dto.direccion.trim() } : {}),
        ...(dto.contactoNombre
          ? { contactoNombre: dto.contactoNombre.trim() }
          : {}),
      },
      select: installationSelect,
    });
  }

  async updateStatus(id: number, dto: UpdateInstallationStatusDto) {
    const current = await this.prisma.instalacion.findUnique({
      where: { id },
      select: { id: true, cliente: { select: { activo: true } } },
    });
    if (!current) {
      throw new NotFoundException('Instalación no encontrada');
    }
    if (dto.activo && !current.cliente.activo) {
      throw new ConflictException(
        'No se puede activar una instalación de un cliente inactivo',
      );
    }

    return this.prisma.instalacion.update({
      where: { id },
      data: { activo: dto.activo },
      select: installationSelect,
    });
  }

  private async paginate(query: QueryInstallationsDto) {
    const where: Prisma.InstalacionWhereInput = {
      ...(query.clienteId ? { clienteId: query.clienteId } : {}),
      ...(query.activo === undefined ? {} : { activo: query.activo }),
      ...(query.nombre
        ? { nombre: { contains: query.nombre, mode: 'insensitive' } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { nombre: { contains: query.search, mode: 'insensitive' } },
              { direccion: { contains: query.search, mode: 'insensitive' } },
              { contactoNombre: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const orderBy: Prisma.InstalacionOrderByWithRelationInput[] = [
      { [query.sortBy]: query.order },
      ...(query.sortBy === 'id' ? [] : [{ id: 'asc' as const }]),
    ];

    const [total, data] = await this.prisma.$transaction([
      this.prisma.instalacion.count({ where }),
      this.prisma.instalacion.findMany({
        where,
        select: {
          ...installationSelect,
          cliente: { select: clientSummary },
        },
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

  private async ensureActiveClient(clienteId: number): Promise<void> {
    const client = await this.prisma.cliente.findUnique({
      where: { id: clienteId },
      select: { activo: true },
    });
    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }
    if (!client.activo) {
      throw new ConflictException('El cliente está inactivo');
    }
  }

  private async assertCanTransfer(id: number): Promise<void> {
    const [dispositivos, servicios, inspecciones] = await Promise.all([
      this.prisma.dispositivo.count({ where: { instalacionId: id } }),
      this.prisma.servicio.count({ where: { instalacionId: id } }),
      this.prisma.inspeccion.count({
        where: {
          OR: [
            { servicio: { instalacionId: id } },
            { dispositivo: { instalacionId: id } },
          ],
        },
      }),
    ]);

    if (dispositivos > 0 || servicios > 0 || inspecciones > 0) {
      throw new ConflictException(
        'No se puede cambiar el cliente porque la instalación ya tiene historial',
      );
    }
  }
}
