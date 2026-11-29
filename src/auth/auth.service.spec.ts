import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { AppConfigService } from '../config/app-config.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { hashPassword } from './password.js';
import { TokenService } from './token.service.js';

const admin = {
  id: 1,
  nombre: 'Administrador',
  email: 'admin@ejemplo.com',
  activo: true,
  rol: { nombre: 'ADMIN' },
};

describe('AuthService', () => {
  let service: AuthService;
  let tokens: TokenService;
  let prisma: {
    usuario: { findUnique: ReturnType<typeof vi.fn> };
    sesion: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    prisma = {
      usuario: { findUnique: vi.fn() },
      sesion: {
        create: vi.fn().mockResolvedValue({}),
        findUnique: vi.fn(),
        update: vi.fn().mockResolvedValue({}),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({})],
      providers: [
        AuthService,
        TokenService,
        AppConfigService,
        JwtService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
    tokens = moduleRef.get(TokenService);
  });

  it('inicia sesión con credenciales válidas', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      ...admin,
      passwordHash: await hashPassword('Clave-Segura-1'),
    });

    const result = await service.login({
      email: 'admin@ejemplo.com',
      password: 'Clave-Segura-1',
    });

    expect(result.tokenType).toBe('Bearer');
    expect(result.expiresIn).toBe(900);
    expect(result.user).toEqual({
      id: 1,
      name: 'Administrador',
      email: 'admin@ejemplo.com',
      role: 'ADMIN',
    });
    expect(result.accessToken).not.toContain('Clave-Segura-1');
    expect(prisma.sesion.create).toHaveBeenCalledOnce();
  });

  it('rechaza una contraseña incorrecta', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      ...admin,
      passwordHash: await hashPassword('Clave-Segura-1'),
    });

    await expect(
      service.login({ email: admin.email, password: 'otra-clave-mal' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un usuario inexistente', async () => {
    prisma.usuario.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ email: 'nadie@ejemplo.com', password: 'Clave-Segura-1' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un usuario inactivo', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      ...admin,
      activo: false,
      passwordHash: await hashPassword('Clave-Segura-1'),
    });

    await expect(
      service.login({ email: admin.email, password: 'Clave-Segura-1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rota el refresh token e invalida el anterior', async () => {
    const refreshToken = await tokens.signRefresh({
      sub: 1,
      sid: 'sesion-1',
      fam: 'familia-1',
    });
    prisma.sesion.findUnique.mockResolvedValue({
      jti: 'sesion-1',
      usuarioId: 1,
      familiaId: 'familia-1',
      tokenHash: tokens.hashToken(refreshToken),
      expiraEn: new Date(Date.now() + 60_000),
      revocadaEn: null,
      usuario: admin,
    });
    const result = await service.refresh(refreshToken);

    expect(result.accessToken).toBeTruthy();
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('detecta la reutilización de un refresh token revocado', async () => {
    const refreshToken = await tokens.signRefresh({
      sub: 1,
      sid: 'sesion-1',
      fam: 'familia-1',
    });
    prisma.sesion.findUnique.mockResolvedValue({
      jti: 'sesion-1',
      usuarioId: 1,
      familiaId: 'familia-1',
      tokenHash: tokens.hashToken(refreshToken),
      expiraEn: new Date(Date.now() + 60_000),
      revocadaEn: new Date(),
      usuario: admin,
    });

    await expect(service.refresh(refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.sesion.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { familiaId: 'familia-1', revocadaEn: null },
      }),
    );
  });

  it('cierra la sesión revocando el refresh token', async () => {
    const refreshToken = await tokens.signRefresh({
      sub: 1,
      sid: 'sesion-1',
      fam: 'familia-1',
    });

    await service.logout(refreshToken);

    expect(prisma.sesion.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { jti: 'sesion-1', revocadaEn: null },
      }),
    );
  });
});
