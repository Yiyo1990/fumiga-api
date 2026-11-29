import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AppConfigService } from '../config/app-config.service.js';

export type AccessTokenPayload = {
  sub: number;
  email: string;
  role: string;
  sid: string;
  typ: 'access';
};

export type RefreshTokenPayload = {
  sub: number;
  sid: string;
  fam: string;
  typ: 'refresh';
};

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: AppConfigService,
  ) {}

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  newCsrfToken(): string {
    return randomBytes(32).toString('base64url');
  }

  newSessionIds(): { jti: string; familiaId: string } {
    return { jti: randomUUID(), familiaId: randomUUID() };
  }

  async signAccess(payload: Omit<AccessTokenPayload, 'typ'>): Promise<string> {
    return this.jwt.signAsync(
      { ...payload, typ: 'access' },
      {
        secret: this.config.jwtAccessSecret,
        expiresIn: this.config.accessTtlSeconds,
        issuer: this.config.jwtIssuer,
        audience: this.config.jwtAudience,
      },
    );
  }

  async signRefresh(
    payload: Omit<RefreshTokenPayload, 'typ'>,
  ): Promise<string> {
    return this.jwt.signAsync(
      { ...payload, typ: 'refresh' },
      {
        secret: this.config.jwtRefreshSecret,
        expiresIn: this.config.refreshTtlSeconds,
        issuer: this.config.jwtIssuer,
        audience: this.config.jwtAudience,
      },
    );
  }

  async verifyAccess(token: string): Promise<AccessTokenPayload> {
    const payload = await this.verify<AccessTokenPayload>(
      token,
      this.config.jwtAccessSecret,
    );
    if (payload.typ !== 'access' || !payload.sid) {
      throw new UnauthorizedException('Token inválido');
    }
    return payload;
  }

  async verifyRefresh(token: string): Promise<RefreshTokenPayload> {
    const payload = await this.verify<RefreshTokenPayload>(
      token,
      this.config.jwtRefreshSecret,
    );
    if (payload.typ !== 'refresh' || !payload.sid || !payload.fam) {
      throw new UnauthorizedException('Token inválido');
    }
    return payload;
  }

  private async verify<T extends { typ: string }>(
    token: string,
    secret: string,
  ): Promise<T> {
    try {
      return await this.jwt.verifyAsync<T>(token, {
        secret,
        issuer: this.config.jwtIssuer,
        audience: this.config.jwtAudience,
      });
    } catch {
      throw new UnauthorizedException('Token inválido');
    }
  }
}
