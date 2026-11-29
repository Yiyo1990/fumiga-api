import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginThrottleGuard } from './guards/login-throttle.guard.js';
import {
  CSRF_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  setSessionCookies,
} from './cookies.js';
import { AppConfigService } from '../config/app-config.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import type { AuthUser } from './current-user.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';

type CookieRequest = Request & { cookies?: Record<string, string> };

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: AppConfigService,
  ) {}

  @Public()
  @UseGuards(LoginThrottleGuard)
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Iniciar sesión y abrir una sesión renovable' })
  @ApiOkResponse({
    description: 'Access token y datos públicos del usuario. El refresh va en cookie HttpOnly.',
  })
  @ApiUnauthorizedResponse({ description: 'Credenciales incorrectas' })
  @ApiForbiddenResponse({ description: 'Usuario inactivo o rol no autorizado' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.auth.login(dto);
    setSessionCookies(
      response,
      this.config,
      session.refreshToken,
      session.csrfToken,
    );
    return this.publicSession(session);
  }

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perfil del usuario autenticado' })
  @ApiOkResponse({ description: 'Datos públicos del usuario' })
  @ApiUnauthorizedResponse({ description: 'Token ausente, inválido o sesión revocada' })
  profile(@CurrentUser() user: AuthUser) {
    return this.auth.profile(user.id);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiCookieAuth('refresh')
  @ApiOperation({
    summary: 'Rotar el refresh token y emitir un access token nuevo',
  })
  @ApiOkResponse({ description: 'Nueva sesión. El refresh anterior queda invalidado.' })
  @ApiUnauthorizedResponse({ description: 'Refresh ausente, revocado o reutilizado' })
  @ApiForbiddenResponse({ description: 'CSRF inválido' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() request: CookieRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertCsrf(request);
    const refreshToken = request.cookies?.[REFRESH_COOKIE] ?? dto.refreshToken;
    if (!refreshToken) {
      throw new ForbiddenException('No hay una sesión para renovar');
    }
    const session = await this.auth.refresh(refreshToken);
    setSessionCookies(
      response,
      this.config,
      session.refreshToken,
      session.csrfToken,
    );
    return this.publicSession(session);
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth('refresh')
  @ApiOperation({ summary: 'Revocar la sesión actual en el servidor' })
  @ApiUnauthorizedResponse({ description: 'No aplica: la cookie se limpia igual' })
  async logout(
    @Body() dto: RefreshTokenDto,
    @Req() request: CookieRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.assertCsrf(request);
    const refreshToken = request.cookies?.[REFRESH_COOKIE] ?? dto.refreshToken;
    await this.auth.logout(refreshToken);
    clearSessionCookies(response, this.config);
  }

  private publicSession(session: Awaited<ReturnType<AuthService['login']>>) {
    return {
      accessToken: session.accessToken,
      tokenType: session.tokenType,
      expiresIn: session.expiresIn,
      csrfToken: session.csrfToken,
      user: session.user,
    };
  }

  private assertCsrf(request: CookieRequest): void {
    if (!request.cookies?.[REFRESH_COOKIE]) {
      return;
    }
    const cookie = request.cookies[CSRF_COOKIE];
    const header = request.get('x-csrf-token');
    if (!cookie || cookie !== header) {
      throw new ForbiddenException('Token CSRF inválido');
    }
  }
}
