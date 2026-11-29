import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfigService } from '../../config/app-config.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUser } from '../current-user.js';
import type { AccessTokenPayload } from '../token.service.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: AppConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwtAccessSecret,
      issuer: config.jwtIssuer,
      audience: config.jwtAudience,
    });
  }

  async validate(payload: AccessTokenPayload): Promise<AuthUser> {
    if (payload.typ !== 'access' || !payload.sid) {
      throw new UnauthorizedException('Token inválido');
    }

    const user = await this.prisma.usuario.findUnique({
      where: { id: Number(payload.sub) },
      include: { rol: true },
    });
    const session = await this.prisma.sesion.findUnique({
      where: { jti: payload.sid },
    });

    if (
      !user?.activo ||
      !session ||
      session.revocadaEn ||
      session.usuarioId !== user.id
    ) {
      throw new UnauthorizedException('Token inválido');
    }

    return {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol.nombre,
      sid: payload.sid,
    };
  }
}
