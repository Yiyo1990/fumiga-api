import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { QueryDeviceTypeLinksDto } from './dto/device-type-link.dto.js';
import { pageMeta } from './dto/page-query.dto.js';

const tipoSelect = { id: true, codigo: true, nombre: true } as const;

@Injectable()
export class DeviceTypeCatalogsService {
  constructor(private readonly prisma: PrismaService) {}

  createOrganism(tipoDispositivoId: number, organismoId: number) {
    return this.createLink({
      tipoDispositivoId,
      catalogId: organismoId,
      missing: 'Organismo no encontrado',
      exists: () => this.prisma.organismo.findUnique({ where: { id: organismoId }, select: { id: true } }),
      duplicate: () =>
        this.prisma.tipoDispositivoOrganismo.findFirst({
          where: { tipoDispositivoId, organismoId },
          select: { id: true },
        }),
      insert: () =>
        this.prisma.tipoDispositivoOrganismo.create({
          data: { tipoDispositivoId, organismoId },
          select: { id: true },
        }),
      read: (id) => this.readOrganism(id),
    });
  }

  listOrganisms(query: QueryDeviceTypeLinksDto) {
    return this.list(query, (where, skip, take) =>
      this.prisma.tipoDispositivoOrganismo.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'asc' },
        select: {
          id: true,
          tipoDispositivo: { select: tipoSelect },
          organismo: {
            select: {
              id: true,
              codigo: true,
              nombre: true,
              familia: { select: { nombre: true } },
            },
          },
        },
      }),
      (row) => ({
        id: row.id,
        tipoDispositivo: row.tipoDispositivo,
        organismo: {
          id: row.organismo.id,
          codigo: row.organismo.codigo,
          nombre: row.organismo.nombre,
          familia: row.organismo.familia.nombre,
        },
      }),
      (where) => this.prisma.tipoDispositivoOrganismo.count({ where }),
    );
  }

  findOrganism(id: number) {
    return this.readOrganism(id);
  }

  async removeOrganism(id: number) {
    await this.readOrganism(id);
    await this.prisma.tipoDispositivoOrganismo.delete({ where: { id } });
    return { id };
  }

  createAction(tipoDispositivoId: number, accionId: number) {
    return this.createLink({
      tipoDispositivoId,
      catalogId: accionId,
      missing: 'Acción no encontrada',
      exists: () => this.prisma.accion.findUnique({ where: { id: accionId }, select: { id: true } }),
      duplicate: () =>
        this.prisma.tipoDispositivoAccion.findFirst({
          where: { tipoDispositivoId, accionId },
          select: { id: true },
        }),
      insert: () =>
        this.prisma.tipoDispositivoAccion.create({
          data: { tipoDispositivoId, accionId },
          select: { id: true },
        }),
      read: (id) => this.readAction(id),
    });
  }

  listActions(query: QueryDeviceTypeLinksDto) {
    return this.list(query, (where, skip, take) =>
      this.prisma.tipoDispositivoAccion.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'asc' },
        select: {
          id: true,
          tipoDispositivo: { select: tipoSelect },
          accion: { select: { id: true, codigo: true, nombre: true } },
        },
      }),
      (row) => ({ id: row.id, tipoDispositivo: row.tipoDispositivo, accion: row.accion }),
      (where) => this.prisma.tipoDispositivoAccion.count({ where }),
    );
  }

  findAction(id: number) {
    return this.readAction(id);
  }

  async removeAction(id: number) {
    await this.readAction(id);
    await this.prisma.tipoDispositivoAccion.delete({ where: { id } });
    return { id };
  }

  createChange(tipoDispositivoId: number, cambioId: number) {
    return this.createLink({
      tipoDispositivoId,
      catalogId: cambioId,
      missing: 'Cambio no encontrado',
      exists: () => this.prisma.cambio.findUnique({ where: { id: cambioId }, select: { id: true } }),
      duplicate: () =>
        this.prisma.tipoDispositivoCambio.findFirst({
          where: { tipoDispositivoId, cambioId },
          select: { id: true },
        }),
      insert: () =>
        this.prisma.tipoDispositivoCambio.create({
          data: { tipoDispositivoId, cambioId },
          select: { id: true },
        }),
      read: (id) => this.readChange(id),
    });
  }

  listChanges(query: QueryDeviceTypeLinksDto) {
    return this.list(query, (where, skip, take) =>
      this.prisma.tipoDispositivoCambio.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'asc' },
        select: {
          id: true,
          tipoDispositivo: { select: tipoSelect },
          cambio: { select: { id: true, codigo: true, nombre: true } },
        },
      }),
      (row) => ({ id: row.id, tipoDispositivo: row.tipoDispositivo, cambio: row.cambio }),
      (where) => this.prisma.tipoDispositivoCambio.count({ where }),
    );
  }

  findChange(id: number) {
    return this.readChange(id);
  }

  async removeChange(id: number) {
    await this.readChange(id);
    await this.prisma.tipoDispositivoCambio.delete({ where: { id } });
    return { id };
  }

  createCondition(tipoDispositivoId: number, condicionId: number) {
    return this.createLink({
      tipoDispositivoId,
      catalogId: condicionId,
      missing: 'Condición no encontrada',
      exists: () =>
        this.prisma.condicion.findUnique({ where: { id: condicionId }, select: { id: true } }),
      duplicate: () =>
        this.prisma.tipoDispositivoCondicion.findFirst({
          where: { tipoDispositivoId, condicionId },
          select: { id: true },
        }),
      insert: () =>
        this.prisma.tipoDispositivoCondicion.create({
          data: { tipoDispositivoId, condicionId },
          select: { id: true },
        }),
      read: (id) => this.readCondition(id),
    });
  }

  listConditions(query: QueryDeviceTypeLinksDto) {
    return this.list(query, (where, skip, take) =>
      this.prisma.tipoDispositivoCondicion.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'asc' },
        select: {
          id: true,
          tipoDispositivo: { select: tipoSelect },
          condicion: { select: { id: true, codigo: true, nombre: true } },
        },
      }),
      (row) => ({ id: row.id, tipoDispositivo: row.tipoDispositivo, condicion: row.condicion }),
      (where) => this.prisma.tipoDispositivoCondicion.count({ where }),
    );
  }

  findCondition(id: number) {
    return this.readCondition(id);
  }

  async removeCondition(id: number) {
    await this.readCondition(id);
    await this.prisma.tipoDispositivoCondicion.delete({ where: { id } });
    return { id };
  }

  createCorrective(tipoDispositivoId: number, correctivaId: number) {
    return this.createLink({
      tipoDispositivoId,
      catalogId: correctivaId,
      missing: 'Acción correctiva no encontrada',
      exists: () =>
        this.prisma.accionCorrectiva.findUnique({
          where: { id: correctivaId },
          select: { id: true },
        }),
      duplicate: () =>
        this.prisma.tipoDispositivoAccionCorrectiva.findFirst({
          where: { tipoDispositivoId, correctivaId },
          select: { id: true },
        }),
      insert: () =>
        this.prisma.tipoDispositivoAccionCorrectiva.create({
          data: { tipoDispositivoId, correctivaId },
          select: { id: true },
        }),
      read: (id) => this.readCorrective(id),
    });
  }

  listCorrectives(query: QueryDeviceTypeLinksDto) {
    return this.list(query, (where, skip, take) =>
      this.prisma.tipoDispositivoAccionCorrectiva.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'asc' },
        select: {
          id: true,
          tipoDispositivo: { select: tipoSelect },
          correctiva: { select: { id: true, codigo: true, nombre: true } },
        },
      }),
      (row) => ({
        id: row.id,
        tipoDispositivo: row.tipoDispositivo,
        correctiva: row.correctiva,
      }),
      (where) => this.prisma.tipoDispositivoAccionCorrectiva.count({ where }),
    );
  }

  findCorrective(id: number) {
    return this.readCorrective(id);
  }

  async removeCorrective(id: number) {
    await this.readCorrective(id);
    await this.prisma.tipoDispositivoAccionCorrectiva.delete({ where: { id } });
    return { id };
  }

  private async createLink<T>(input: {
    tipoDispositivoId: number;
    catalogId: number;
    missing: string;
    exists: () => Promise<{ id: number } | null>;
    duplicate: () => Promise<{ id: number } | null>;
    insert: () => Promise<{ id: number }>;
    read: (id: number) => Promise<T>;
  }): Promise<T> {
    const tipo = await this.prisma.tipoDispositivo.findUnique({
      where: { id: input.tipoDispositivoId },
      select: { id: true },
    });
    if (!tipo) {
      throw new NotFoundException('Tipo de dispositivo no encontrado');
    }
    const catalog = await input.exists();
    if (!catalog) {
      throw new NotFoundException(input.missing);
    }
    const existing = await input.duplicate();
    if (existing) {
      throw new ConflictException('La relación ya está registrada');
    }
    const created = await input.insert();
    return input.read(created.id);
  }

  private async list<TRow, TView>(
    query: QueryDeviceTypeLinksDto,
    load: (
      where: { tipoDispositivoId?: number },
      skip: number,
      take: number,
    ) => Promise<TRow[]>,
    map: (row: TRow) => TView,
    count: (where: { tipoDispositivoId?: number }) => Promise<number>,
  ) {
    const where = query.tipoDispositivoId ? { tipoDispositivoId: query.tipoDispositivoId } : {};
    const [total, rows] = await Promise.all([
      count(where),
      load(where, (query.page - 1) * query.pageSize, query.pageSize),
    ]);
    return { data: rows.map(map), meta: pageMeta(query.page, query.pageSize, total) };
  }

  private async readOrganism(id: number) {
    const row = await this.prisma.tipoDispositivoOrganismo.findUnique({
      where: { id },
      select: {
        id: true,
        tipoDispositivo: { select: tipoSelect },
        organismo: {
          select: { id: true, codigo: true, nombre: true, familia: { select: { nombre: true } } },
        },
      },
    });
    if (!row) throw new NotFoundException('Relación no encontrada');
    return {
      id: row.id,
      tipoDispositivo: row.tipoDispositivo,
      organismo: {
        id: row.organismo.id,
        codigo: row.organismo.codigo,
        nombre: row.organismo.nombre,
        familia: row.organismo.familia.nombre,
      },
    };
  }

  private readCatalog<T>(label: string, load: () => Promise<T | null>) {
    return load().then((row) => {
      if (!row) throw new NotFoundException(label);
      return row;
    });
  }

  private readAction(id: number) {
    return this.readCatalog('Relación no encontrada', () =>
      this.prisma.tipoDispositivoAccion
        .findUnique({
          where: { id },
          select: {
            id: true,
            tipoDispositivoId: true,
            accionId: true,
            tipoDispositivo: { select: tipoSelect },
            accion: { select: { id: true, codigo: true, nombre: true } },
          },
        })
        .then((row) =>
          row
            ? {
                id: row.id,
                tipoDispositivo: row.tipoDispositivo,
                accion: row.accion,
              }
            : null,
        ),
    );
  }

  private readChange(id: number) {
    return this.readCatalog('Relación no encontrada', () =>
      this.prisma.tipoDispositivoCambio
        .findUnique({
          where: { id },
          select: {
            id: true,
            tipoDispositivoId: true,
            cambioId: true,
            tipoDispositivo: { select: tipoSelect },
            cambio: { select: { id: true, codigo: true, nombre: true } },
          },
        })
        .then((row) =>
          row
            ? {
                id: row.id,
                tipoDispositivo: row.tipoDispositivo,
                cambio: row.cambio,
              }
            : null,
        ),
    );
  }

  private readCondition(id: number) {
    return this.readCatalog('Relación no encontrada', () =>
      this.prisma.tipoDispositivoCondicion
        .findUnique({
          where: { id },
          select: {
            id: true,
            tipoDispositivoId: true,
            condicionId: true,
            tipoDispositivo: { select: tipoSelect },
            condicion: { select: { id: true, codigo: true, nombre: true } },
          },
        })
        .then((row) =>
          row
            ? {
                id: row.id,
                tipoDispositivo: row.tipoDispositivo,
                condicion: row.condicion,
              }
            : null,
        ),
    );
  }

  private readCorrective(id: number) {
    return this.readCatalog('Relación no encontrada', () =>
      this.prisma.tipoDispositivoAccionCorrectiva
        .findUnique({
          where: { id },
          select: {
            id: true,
            tipoDispositivoId: true,
            correctivaId: true,
            tipoDispositivo: { select: tipoSelect },
            correctiva: { select: { id: true, codigo: true, nombre: true } },
          },
        })
        .then((row) =>
          row
            ? {
                id: row.id,
                tipoDispositivo: row.tipoDispositivo,
                correctiva: row.correctiva,
              }
            : null,
        ),
    );
  }
}
