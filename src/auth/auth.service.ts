import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AppConfigService } from '../config/app-config.service.js';
import { toPublicUser, type PublicUser } from './current-user.js';
import { LoginDto } from './dto/login.dto.js';
import { dummyPasswordHash, verifyPassword } from './password.js';
import { isAppRole } from './roles.js';
import { TokenService } from './token.service.js';

export type LoginResult = {
  accessToken: string;
  refreshToken: string;
  csrfToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: PublicUser;
};

type Account = {
  id: number;
  nombre: string;
  email: string;
  passwordHash: string;
  activo: boolean;
  rol: { nombre: string };
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly config: AppConfigService,
  ) {}

  async login(dto: LoginDto): Promise<LoginResult> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.usuario.findUnique({
      where: { email },
      include: { rol: true },
    });

    const passwordMatches = user
      ? await verifyPassword(user.passwordHash, dto.password)
      : await verifyPassword(await dummyPasswordHash(), dto.password);

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    if (!user.activo) {
      throw new ForbiddenException('Usuario inactivo');
    }

    if (!isAppRole(user.rol.nombre)) {
      throw new ForbiddenException('El rol del usuario no está autorizado');
    }

    return this.openSession(user);
  }

  async profile(userId: number): Promise<PublicUser> {
    const user = await this.prisma.usuario.findUnique({
      where: { id: userId },
      include: { rol: true },
    });
    if (!user?.activo) {
      throw new UnauthorizedException('Token inválido');
    }
    return toPublicUser({
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol.nombre,
    });
  }

  async refresh(refreshToken: string): Promise<LoginResult> {
    const payload = await this.tokens.verifyRefresh(refreshToken);
    const session = await this.prisma.sesion.findUnique({
      where: { jti: payload.sid },
      include: { usuario: { include: { rol: true } } },
    });

    if (!session || session.usuarioId !== Number(payload.sub)) {
      throw new UnauthorizedException('Token inválido');
    }

    if (session.revocadaEn || session.tokenHash !== this.tokens.hashToken(refreshToken)) {
      await this.revokeFamily(session.familiaId, 'reuso');
      throw new UnauthorizedException('La sesión ya no es válida');
    }

    if (session.expiraEn.getTime() <= Date.now() || !session.usuario.activo) {
      await this.revokeSession(session.jti, 'expirada');
      throw new UnauthorizedException('La sesión ya no es válida');
    }

    if (!isAppRole(session.usuario.rol.nombre)) {
      throw new ForbiddenException('El rol del usuario no está autorizado');
    }

    const next = await this.issueTokens(session.usuario, session.familiaId);
    await this.prisma.$transaction([
      this.prisma.sesion.update({
        where: { jti: session.jti },
        data: { revocadaEn: new Date(), motivoRevocacion: 'rotacion' },
      }),
      this.prisma.sesion.create({ data: next.session }),
    ]);

    return next.result;
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }

    try {
      const payload = await this.tokens.verifyRefresh(refreshToken);
      await this.revokeSession(payload.sid, 'logout');
    } catch {
      return;
    }
  }

  async revokeUserSessions(usuarioId: number, exceptJti?: string): Promise<void> {
    await this.prisma.sesion.updateMany({
      where: {
        usuarioId,
        revocadaEn: null,
        ...(exceptJti ? { jti: { not: exceptJti } } : {}),
      },
      data: { revocadaEn: new Date(), motivoRevocacion: 'revocacion' },
    });
  }

  private async openSession(user: Account): Promise<LoginResult> {
    const issued = await this.issueTokens(user, this.tokens.newSessionIds().familiaId);
    await this.prisma.sesion.create({ data: issued.session });
    return issued.result;
  }

  private async issueTokens(user: Account, familiaId: string) {
    const jti = this.tokens.newSessionIds().jti;
    const refreshToken = await this.tokens.signRefresh({
      sub: user.id,
      sid: jti,
      fam: familiaId,
    });
    const accessToken = await this.tokens.signAccess({
      sub: user.id,
      email: user.email,
      role: user.rol.nombre,
      sid: jti,
    });
    const csrfToken = this.tokens.newCsrfToken();
    const expiraEn = new Date(Date.now() + this.config.refreshTtlSeconds * 1000);

    return {
      session: {
        jti,
        usuarioId: user.id,
        tokenHash: this.tokens.hashToken(refreshToken),
        familiaId,
        expiraEn,
      },
      result: {
        accessToken,
        refreshToken,
        csrfToken,
        tokenType: 'Bearer' as const,
        expiresIn: this.config.accessTtlSeconds,
        user: toPublicUser({
          id: user.id,
          nombre: user.nombre,
          email: user.email,
          rol: user.rol.nombre,
        }),
      },
    };
  }

  private async revokeSession(jti: string, motivo: string): Promise<void> {
    await this.prisma.sesion.updateMany({
      where: { jti, revocadaEn: null },
      data: { revocadaEn: new Date(), motivoRevocacion: motivo },
    });
  }

  private async revokeFamily(familiaId: string, motivo: string): Promise<void> {
    await this.prisma.sesion.updateMany({
      where: { familiaId, revocadaEn: null },
      data: { revocadaEn: new Date(), motivoRevocacion: motivo },
    });
  }
}
