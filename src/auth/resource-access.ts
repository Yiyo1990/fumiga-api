import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from './current-user.js';

/**
 * Un técnico solo consulta recursos donde su id está asignado.
 * ADMIN y SUPERVISOR pasan. Las operaciones que un supervisor no puede
 * ejecutar se rechazan en el servicio, además de este filtro de lectura.
 */
export function assertAssignedTechnician(
  actor: AuthUser,
  assignedUserIds: readonly number[],
): void {
  if (actor.rol === 'ADMIN' || actor.rol === 'SUPERVISOR') {
    return;
  }

  if (actor.rol === 'TECNICO' && assignedUserIds.includes(actor.id)) {
    return;
  }

  throw new ForbiddenException('No tienes acceso a este recurso');
}
