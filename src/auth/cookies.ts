import type { CookieOptions, Response } from 'express';
import type { AppConfigService } from '../config/app-config.service.js';

export const REFRESH_COOKIE = 'sifumiga_refresh';
export const CSRF_COOKIE = 'sifumiga_csrf';
const REFRESH_COOKIE_PATH = '/api/v1/auth';
const LEGACY_REFRESH_COOKIE_PATH = '/auth';

export function refreshCookieOptions(config: AppConfigService): CookieOptions {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
    maxAge: config.refreshTtlSeconds * 1000,
  };
}

function legacyRefreshCookieOptions(config: AppConfigService): CookieOptions {
  return { ...refreshCookieOptions(config), path: LEGACY_REFRESH_COOKIE_PATH };
}

export function csrfCookieOptions(config: AppConfigService): CookieOptions {
  return {
    httpOnly: false,
    secure: config.cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: config.refreshTtlSeconds * 1000,
  };
}

export function setSessionCookies(
  response: Response,
  config: AppConfigService,
  refreshToken: string,
  csrfToken: string,
): void {
  response.clearCookie(REFRESH_COOKIE, legacyRefreshCookieOptions(config));
  response.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions(config));
  response.cookie(CSRF_COOKIE, csrfToken, csrfCookieOptions(config));
}

export function clearSessionCookies(
  response: Response,
  config: AppConfigService,
): void {
  response.clearCookie(REFRESH_COOKIE, refreshCookieOptions(config));
  response.clearCookie(REFRESH_COOKIE, legacyRefreshCookieOptions(config));
  response.clearCookie(CSRF_COOKIE, csrfCookieOptions(config));
}
