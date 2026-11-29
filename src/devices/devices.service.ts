import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../auth/current-user.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OPEN_SERVICE_STATUSES } from '../services/service-status.js';
import { ACTIVE_DEVICE_STATUS } from './device-status.js';
import { CreateDeviceDto } from './dto/create-device.dto.js';
import { QueryDevicesDto } from './dto/query-devices.dto.js';
import type { QrFormat } from './dto/query-device-qr.dto.js';
import { UpdateDeviceDto } from './dto/update-device.dto.js';
import { UpdateDeviceStatusDto } from './dto/update-device-status.dto.js';
import { QrCodeService, type QrImage } from './qr-code.service.js';

const QR_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43,128}$/;

const deviceSelect = {
  id: true,
  codigo: true,
  ubicacion: true,
  estado: true,
  fechaInstalacion: true,
  tipo: { select: { id: true, codigo: true, nombre: true } },
  instalacion: {
    select: {
      id: true,
      nombre: true,
      activo: true,
      cliente: { select: { id: true, razonSocial: true, activo: true } },
    },
  },
} as const;

type DeviceRecord = Prisma.DispositivoGetPayload<{ select: typeof deviceSelect }>;

@Injectable()
export class DevicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly qrCodes: QrCodeService,
  ) {}

  async create(dto: CreateDeviceDto): Promise<DeviceRecord> {
    await this.ensureAssignableInstallation(dto.instalacionId);
    await this.ensureDeviceType(dto.tipoId);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.prisma.dispositivo.create({
          data: {
            instalacionId: dto.instalacionId,
            tipoId: dto.tipoId,
            codigo: dto.codigo.trim(),
            ubicacion: dto.ubicacion.trim(),
            estado: ACTIVE_DEVICE_STATUS,
            fechaInstalacion: dto.fechaInstalacion
              ? new Date(dto.fechaInstalacion)
              : new Date(),
            qrToken: randomBytes(32).toString('base64url'),
          },
          select: deviceSelect,
        });
      } catch (error) {
        if (this.uniqueField(error) === 'codigo') {
          throw new ConflictException('El código del dispositivo ya existe');
        }
        if (this.uniqueField(error) === 'qrToken' && attempt < 2) {
          continue;
        }
        if (this.uniqueField(error) === 'qrToken') {
          throw new ConflictException('No se pudo generar un token QR único');
        }
        throw error;
      }
    }

    throw new ConflictException('No se pudo generar un token QR único');
  }

  async findAll(query: QueryDevicesDto, actor: AuthUser) {
    const where = this.where(query, actor);
    const orderBy: Prisma.DispositivoOrderByWithRelationInput[] = [
      { [query.sortBy]: query.order },
      ...(query.sortBy === 'id' ? [] : [{ id: 'asc' as const }]),
    ];

    const [total, data] = await this.prisma.$transaction([
      this.prisma.dispositivo.count({ where }),
      this.prisma.dispositivo.findMany({
        where,
        select: deviceSelect,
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

  async findOne(id: number, actor: AuthUser) {
    const device = await this.prisma.dispositivo.findUnique({
      where: { id },
      select: {
        ...deviceSelect,
        _count: { select: { inspecciones: true, servicios: true } },
      },
    });
    if (!device) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    await this.assertTechnicianDeviceAccess(actor, id);
    return device;
  }

  async update(id: number, dto: UpdateDeviceDto): Promise<DeviceRecord> {
    const current = await this.prisma.dispositivo.findUnique({
      where: { id },
      select: { id: true, instalacionId: true, tipoId: true },
    });
    if (!current) {
      throw new NotFoundException('Dispositivo no encontrado');
    }

    const changesInstallation =
      dto.instalacionId !== undefined && dto.instalacionId !== current.instalacionId;
    const changesType = dto.tipoId !== undefined && dto.tipoId !== current.tipoId;

    if (changesInstallation || changesType) {
      const [inspecciones, servicios] = await Promise.all([
        this.prisma.inspeccion.count({ where: { dispositivoId: id } }),
        this.prisma.servicioDispositivo.count({ where: { dispositivoId: id } }),
      ]);
      if (changesType && inspecciones > 0) {
        throw new ConflictException(
          'No se puede cambiar el tipo porque el dispositivo ya tiene inspecciones',
        );
      }
      if (changesInstallation && (inspecciones > 0 || servicios > 0)) {
        throw new ConflictException(
          'No se puede cambiar la instalación porque el dispositivo ya tiene historial',
        );
      }
    }

    if (changesInstallation && dto.instalacionId !== undefined) {
      await this.ensureAssignableInstallation(dto.instalacionId);
    }
    if (changesType && dto.tipoId !== undefined) {
      await this.ensureDeviceType(dto.tipoId);
    }

    try {
      return await this.prisma.dispositivo.update({
        where: { id },
        data: {
          ...(dto.instalacionId !== undefined
            ? { instalacionId: dto.instalacionId }
            : {}),
          ...(dto.tipoId !== undefined ? { tipoId: dto.tipoId } : {}),
          ...(dto.codigo ? { codigo: dto.codigo.trim() } : {}),
          ...(dto.ubicacion ? { ubicacion: dto.ubicacion.trim() } : {}),
          ...(dto.fechaInstalacion
            ? { fechaInstalacion: new Date(dto.fechaInstalacion) }
            : {}),
        },
        select: deviceSelect,
      });
    } catch (error) {
      if (this.uniqueField(error) === 'codigo') {
        throw new ConflictException('El código del dispositivo ya existe');
      }
      throw error;
    }
  }

  async updateStatus(id: number, dto: UpdateDeviceStatusDto): Promise<DeviceRecord> {
    const current = await this.prisma.dispositivo.findUnique({
      where: { id },
      select: {
        id: true,
        instalacion: {
          select: { activo: true, cliente: { select: { activo: true } } },
        },
      },
    });
    if (!current) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    if (
      dto.estado === ACTIVE_DEVICE_STATUS &&
      (!current.instalacion.activo || !current.instalacion.cliente.activo)
    ) {
      throw new ConflictException(
        'No se puede activar un dispositivo de una instalación o cliente inactivo',
      );
    }

    return this.prisma.dispositivo.update({
      where: { id },
      data: { estado: dto.estado },
      select: deviceSelect,
    });
  }

  async renderQr(id: number, format: QrFormat): Promise<QrImage> {
    const device = await this.prisma.dispositivo.findUnique({
      where: { id },
      select: { qrToken: true },
    });
    if (!device) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    return this.qrCodes.render(device.qrToken, format);
  }

  async resolveQr(token: string, actor: AuthUser) {
    if (!QR_TOKEN_PATTERN.test(token)) {
      throw new BadRequestException('El token QR no es válido');
    }

    const device = await this.prisma.dispositivo.findUnique({
      where: { qrToken: token },
      select: deviceSelect,
    });
    if (!device) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    return this.withOpenServices(device, actor);
  }

  async resolveByCode(codigo: string, actor: AuthUser) {
    const value = codigo.trim();
    if (value.length < 3 || value.length > 60) {
      throw new BadRequestException('El código del dispositivo no es válido');
    }
    const device = await this.prisma.dispositivo.findFirst({
      where: { codigo: { equals: value, mode: 'insensitive' } },
      select: deviceSelect,
    });
    if (!device) {
      throw new NotFoundException('Dispositivo no encontrado');
    }
    return this.withOpenServices(device, actor);
  }

  private async withOpenServices(device: DeviceRecord, actor: AuthUser) {
    await this.assertTechnicianDeviceAccess(actor, device.id);
    const servicios = await this.prisma.servicio.findMany({
      where: {
        estado: { in: OPEN_SERVICE_STATUSES },
        dispositivos: { some: { dispositivoId: device.id } },
        ...(actor.rol === 'TECNICO' ? this.assignedServiceFilter(actor.id) : {}),
      },
      select: { id: true, folio: true, estado: true },
      orderBy: { id: 'asc' },
    });
    return { ...device, servicios };
  }

  private where(query: QueryDevicesDto, actor: AuthUser): Prisma.DispositivoWhereInput {
    return {
      ...(query.instalacionId ? { instalacionId: query.instalacionId } : {}),
      ...(query.tipoId ? { tipoId: query.tipoId } : {}),
      ...(query.estado ? { estado: query.estado } : {}),
      ...(query.codigo
        ? { codigo: { equals: query.codigo, mode: 'insensitive' } }
        : {}),
      ...(query.ubicacion
        ? { ubicacion: { contains: query.ubicacion, mode: 'insensitive' } }
        : {}),
      ...(query.clienteId
        ? { instalacion: { clienteId: query.clienteId } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { codigo: { contains: query.search, mode: 'insensitive' } },
              { ubicacion: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(actor.rol === 'TECNICO'
        ? { servicios: { some: { servicio: this.assignedServiceFilter(actor.id) } } }
        : {}),
    };
  }

  private assignedServiceFilter(userId: number): Prisma.ServicioWhereInput {
    return {
      OR: [{ tecnicoId: userId }, { tecnicos: { some: { usuarioId: userId } } }],
    };
  }

  private async assertTechnicianDeviceAccess(
    actor: AuthUser,
    deviceId: number,
  ): Promise<void> {
    if (actor.rol !== 'TECNICO') {
      return;
    }
    const assigned = await this.prisma.servicio.count({
      where: {
        dispositivos: { some: { dispositivoId: deviceId } },
        ...this.assignedServiceFilter(actor.id),
      },
    });
    if (assigned === 0) {
      throw new ForbiddenException('No tienes acceso a este recurso');
    }
  }

  private async ensureAssignableInstallation(instalacionId: number): Promise<void> {
    const installation = await this.prisma.instalacion.findUnique({
      where: { id: instalacionId },
      select: { activo: true, cliente: { select: { activo: true } } },
    });
    if (!installation) {
      throw new NotFoundException('Instalación no encontrada');
    }
    if (!installation.activo) {
      throw new ConflictException('La instalación está inactiva');
    }
    if (!installation.cliente.activo) {
      throw new ConflictException('El cliente está inactivo');
    }
  }

  private async ensureDeviceType(tipoId: number): Promise<void> {
    const type = await this.prisma.tipoDispositivo.findUnique({
      where: { id: tipoId },
      select: { id: true },
    });
    if (!type) {
      throw new NotFoundException('Tipo de dispositivo no encontrado');
    }
  }

  private uniqueField(error: unknown): 'codigo' | 'qrToken' | null {
    if (
      typeof error !== 'object' ||
      error === null ||
      !('code' in error) ||
      error.code !== 'P2002'
    ) {
      return null;
    }

    const meta = 'meta' in error ? error.meta : undefined;
    const target =
      meta && typeof meta === 'object' && 'target' in meta ? meta.target : undefined;
    const fields = Array.isArray(target)
      ? target.map(String)
      : typeof target === 'string'
        ? [target]
        : [];
    if (fields.some((field) => field.includes('codigo'))) {
      return 'codigo';
    }
    if (fields.some((field) => field.toLowerCase().includes('qr'))) {
      return 'qrToken';
    }
    return null;
  }
}
