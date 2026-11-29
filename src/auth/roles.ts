export const APP_ROLES = ['ADMIN', 'SUPERVISOR', 'TECNICO'] as const;

export type AppRole = (typeof APP_ROLES)[number];

export function isAppRole(value: string): value is AppRole {
  return (APP_ROLES as readonly string[]).includes(value);
}

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
