import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthService } from '../auth/auth.service.js';
import type { AuthUser } from '../auth/current-user.js';
import { hashPassword } from '../auth/password.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

const actor: AuthUser = {
  id: 1,
  nombre: 'Administrador',
  email: 'admin@ejemplo.com',
  rol: 'ADMIN',
  sid: 'sesion-actual',
};

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    rol: { findUnique: ReturnType<typeof vi.fn> };
    usuario: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };
  const auth = { revokeUserSessions: vi.fn().mockResolvedValue(undefined) };

  beforeEach(async () => {
    prisma = {
      rol: { findUnique: vi.fn() },
      usuario: {
        create: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
      },
      $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuthService, useValue: auth },
      ],
    }).compile();

    service = moduleRef.get(UsersService);
    auth.revokeUserSessions.mockClear();
  });

  it('crea un usuario con contraseña hasheada', async () => {
    prisma.rol.findUnique.mockResolvedValue({ id: 3, nombre: 'TECNICO' });
    prisma.usuario.create.mockImplementation(async ({ data }) => ({
      id: 9,
      nombre: data.nombre,
      email: data.email,
      activo: data.activo,
      rol: { nombre: 'TECNICO' },
    }));

    const created = await service.create({
      nombre: 'Ana López',
      email: 'Ana@Ejemplo.com',
      password: 'Clave-Segura-1',
      rol: 'TECNICO',
    });

    expect(created).toMatchObject({
      id: 9,
      email: 'ana@ejemplo.com',
      role: 'TECNICO',
      active: true,
    });
    const saved = prisma.usuario.create.mock.calls[0]?.[0].data.passwordHash as string;
    expect(saved).not.toBe('Clave-Segura-1');
    expect(saved.startsWith('$argon2id$')).toBe(true);
  });

  it('rechaza un correo duplicado', async () => {
    prisma.rol.findUnique.mockResolvedValue({ id: 3, nombre: 'TECNICO' });
    prisma.usuario.create.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.create({
        nombre: 'Ana',
        email: 'ana@ejemplo.com',
        password: 'Clave-Segura-1',
        rol: 'TECNICO',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('responde 404 si el usuario no existe', async () => {
    prisma.usuario.findUnique.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('actualiza nombre, correo y rol', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 4,
      nombre: 'Ana',
      email: 'ana@ejemplo.com',
      activo: true,
      rol: { nombre: 'TECNICO' },
    });
    prisma.rol.findUnique.mockResolvedValue({ id: 2, nombre: 'SUPERVISOR' });
    prisma.usuario.update.mockResolvedValue({
      id: 4,
      nombre: 'Ana López',
      email: 'ana.lopez@ejemplo.com',
      activo: true,
      rol: { nombre: 'SUPERVISOR' },
    });

    const updated = await service.update(4, {
      nombre: 'Ana López',
      email: 'ana.lopez@ejemplo.com',
      rol: 'SUPERVISOR',
    });

    expect(updated.role).toBe('SUPERVISOR');
    expect(prisma.usuario.update.mock.calls[0]?.[0].data.passwordHash).toBeUndefined();
  });

  it('cambia la contraseña e invalida las demás sesiones', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 1,
      activo: true,
      passwordHash: await hashPassword('Clave-Segura-1'),
    });
    prisma.usuario.update.mockResolvedValue({});

    await service.changePassword(actor, {
      currentPassword: 'Clave-Segura-1',
      newPassword: 'Otra-Clave-Segura-2',
    });

    expect(auth.revokeUserSessions).toHaveBeenCalledWith(1, 'sesion-actual');
  });

  it('rechaza el cambio si la contraseña actual no coincide', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 1,
      activo: true,
      passwordHash: await hashPassword('Clave-Segura-1'),
    });

    await expect(
      service.changePassword(actor, {
        currentPassword: 'incorrecta-1A!',
        newPassword: 'Otra-Clave-Segura-2',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('desactiva un usuario y revoca sus sesiones', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 4,
      activo: true,
      rol: { nombre: 'TECNICO' },
    });
    prisma.usuario.update.mockResolvedValue({
      id: 4,
      nombre: 'Ana',
      email: 'ana@ejemplo.com',
      activo: false,
      rol: { nombre: 'TECNICO' },
    });

    const result = await service.updateStatus(actor, 4, { activo: false });

    expect(result.active).toBe(false);
    expect(auth.revokeUserSessions).toHaveBeenCalledWith(4);
  });

  it('impide que un administrador se desactive a sí mismo', async () => {
    await expect(
      service.updateStatus(actor, actor.id, { activo: false }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('protege al último administrador activo', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 8,
      activo: true,
      rol: { nombre: 'ADMIN' },
    });
    prisma.usuario.count.mockResolvedValue(0);

    await expect(
      service.updateStatus(actor, 8, { activo: false }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
