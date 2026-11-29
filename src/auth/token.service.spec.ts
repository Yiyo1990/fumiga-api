import { UnauthorizedException } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { AppConfigService } from '../config/app-config.service.js';
import { TokenService } from './token.service.js';

describe('TokenService', () => {
  let tokens: TokenService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({})],
      providers: [TokenService, AppConfigService],
    }).compile();
    tokens = moduleRef.get(TokenService);
  });

  it('rechaza un access token expirado', async () => {
    const base = new AppConfigService();
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({})],
      providers: [
        TokenService,
        {
          provide: AppConfigService,
          useValue: {
            jwtAccessSecret: base.jwtAccessSecret,
            jwtRefreshSecret: base.jwtRefreshSecret,
            jwtIssuer: base.jwtIssuer,
            jwtAudience: base.jwtAudience,
            accessTtlSeconds: -1,
            refreshTtlSeconds: base.refreshTtlSeconds,
            cookieSecure: false,
          },
        },
      ],
    }).compile();
    const shortTokens = moduleRef.get(TokenService);
    const token = await shortTokens.signAccess({
      sub: 1,
      email: 'admin@ejemplo.com',
      role: 'ADMIN',
      sid: 'sesion',
    });

    await expect(tokens.verifyAccess(token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rechaza un token con firma inválida', async () => {
    await expect(tokens.verifyAccess('no.es.un.jwt')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(
      tokens.verifyRefresh('tampoco.es.valido'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('no acepta un refresh token como access token', async () => {
    const refresh = await tokens.signRefresh({
      sub: 1,
      sid: 'sesion',
      fam: 'familia',
    });

    await expect(tokens.verifyAccess(refresh)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
