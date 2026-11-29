import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { AuthService } from '../auth/auth.service.js';
import type { AuthUser, PublicUser } from '../auth/current-user.js';
import { toPublicUser } from '../auth/current-user.js';
import {
  assertPasswordPolicy,
  hashPassword,
  verifyPassword,
} from '../auth/password.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ListUsersQuery } from './dto/list-users.query.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';

const userSelect = {
  id: true,
  nombre: true,
  email: true,
  activo: true,
  rol: { select: { nombre: true } },
} as const;

type UserRecord = {
  id: number;
  nombre: string;
  email: string;
  activo: boolean;
  rol: { nombre: string };
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreateUserDto): Promise<PublicUser & { active: boolean }> {
    assertPasswordPolicy(dto.password);
    const email = dto.email.trim().toLowerCase();
    const rol = await this.prisma.rol.findUnique({ where: { nombre: dto.rol } });
    if (!rol) {
      throw new NotFoundException('El rol no existe');
    }

    try {
      const user = await this.prisma.usuario.create({
        data: {
          nombre: dto.nombre.trim(),
          email,
          passwordHash: await hashPassword(dto.password),
          rolId: rol.id,
          activo: dto.activo ?? true,
        },
        select: userSelect,
      });
      return this.present(user);
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  async findAll(query: ListUsersQuery) {
    const where: Prisma.UsuarioWhereInput = {
      ...(query.search
        ? {
            OR: [
              { nombre: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.rol ? { rol: { nombre: query.rol } } : {}),
      ...(query.activo === undefined ? {} : { activo: query.activo }),
    };

    const orderBy: Prisma.UsuarioOrderByWithRelationInput[] = [
      { [query.sortBy]: query.order },
      ...(query.sortBy === 'id' ? [] : [{ id: 'asc' as const }]),
    ];

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.usuario.count({ where }),
      this.prisma.usuario.findMany({
        where,
        select: userSelect,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      data: rows.map((row) => this.present(row)),
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }

  async findOne(id: number): Promise<PublicUser & { active: boolean }> {
    const user = await this.prisma.usuario.findUnique({
      where: { id },
      select: userSelect,
    });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return this.present(user);
  }

  async update(
    id: number,
    dto: UpdateUserDto,
  ): Promise<PublicUser & { active: boolean }> {
    const current = await this.prisma.usuario.findUnique({
      where: { id },
      include: { rol: true },
    });
    if (!current) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (dto.rol && dto.rol !== 'ADMIN' && current.rol.nombre === 'ADMIN' && current.activo) {
      await this.assertNotLastAdmin(current.id);
    }

    const email = dto.email?.trim().toLowerCase();
    const rol = dto.rol
      ? await this.prisma.rol.findUnique({ where: { nombre: dto.rol } })
      : undefined;
    if (dto.rol && !rol) {
      throw new NotFoundException('El rol no existe');
    }

    try {
      const user = await this.prisma.usuario.update({
        where: { id },
        data: {
          ...(dto.nombre ? { nombre: dto.nombre.trim() } : {}),
          ...(email ? { email } : {}),
          ...(rol ? { rolId: rol.id } : {}),
        },
        select: userSelect,
      });
      return this.present(user);
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  async updateStatus(
    actor: AuthUser,
    id: number,
    dto: UpdateUserStatusDto,
  ): Promise<PublicUser & { active: boolean }> {
    if (actor.id === id && dto.activo === false) {
      throw new ForbiddenException('No puedes desactivar tu propio usuario');
    }

    const current = await this.prisma.usuario.findUnique({
      where: { id },
      include: { rol: true },
    });
    if (!current) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (dto.activo === false && current.rol.nombre === 'ADMIN' && current.activo) {
      await this.assertNotLastAdmin(current.id);
    }

    const user = await this.prisma.usuario.update({
      where: { id },
      data: { activo: dto.activo },
      select: userSelect,
    });

    if (!dto.activo) {
      await this.auth.revokeUserSessions(id);
    }

    return this.present(user);
  }

  async changePassword(actor: AuthUser, dto: ChangePasswordDto): Promise<void> {
    assertPasswordPolicy(dto.newPassword);
    if (dto.currentPassword === dto.newPassword) {
      throw new ConflictException('La nueva contraseña debe ser distinta');
    }

    const user = await this.prisma.usuario.findUnique({ where: { id: actor.id } });
    if (!user?.activo) {
      throw new UnauthorizedException('Token inválido');
    }

    const matches = await verifyPassword(user.passwordHash, dto.currentPassword);
    if (!matches) {
      throw new UnauthorizedException('La contraseña actual no es correcta');
    }

    await this.prisma.usuario.update({
      where: { id: actor.id },
      data: { passwordHash: await hashPassword(dto.newPassword) },
    });
    await this.auth.revokeUserSessions(actor.id, actor.sid);
  }

  private async assertNotLastAdmin(userId: number): Promise<void> {
    const activeAdmins = await this.prisma.usuario.count({
      where: { activo: true, rol: { nombre: 'ADMIN' }, id: { not: userId } },
    });
    if (activeAdmins === 0) {
      throw new ConflictException(
        'Debe permanecer al menos un administrador activo',
      );
    }
  }

  private present(user: UserRecord): PublicUser & { active: boolean } {
    return {
      ...toPublicUser({
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol.nombre,
      }),
      active: user.activo,
    };
  }

  private rethrowDuplicate(error: unknown): void {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('El correo ya está registrado');
    }
  }
}
