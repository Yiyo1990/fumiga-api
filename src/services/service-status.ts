export const SERVICE_STATUSES = [
  'PROGRAMADO',
  'EN_PROCESO',
  'PAUSADO',
  'FINALIZADO',
  'CANCELADO',
] as const;

export type ServiceStatus = (typeof SERVICE_STATUSES)[number];

export const SCHEDULED_SERVICE: ServiceStatus = 'PROGRAMADO';
export const IN_PROGRESS_SERVICE: ServiceStatus = 'EN_PROCESO';
export const PAUSED_SERVICE: ServiceStatus = 'PAUSADO';
export const FINISHED_SERVICE: ServiceStatus = 'FINALIZADO';
export const CANCELLED_SERVICE: ServiceStatus = 'CANCELADO';

export const OPEN_SERVICE_STATUSES: ServiceStatus[] = [
  SCHEDULED_SERVICE,
  IN_PROGRESS_SERVICE,
  PAUSED_SERVICE,
];

export const REVIEW_STATUSES = ['PENDIENTE', 'REVISADO', 'OMITIDO'] as const;

export const PENDING_REVIEW = 'PENDIENTE';
export const REVIEWED = 'REVISADO';
export const OMITTED_REVIEW = 'OMITIDO';

export const DRAFT_INSPECTION = 'BORRADOR';
export const COMPLETED_INSPECTION = 'COMPLETADA';
export const VOID_INSPECTION = 'ANULADA';

export const INSPECTION_STATUSES = [
  DRAFT_INSPECTION,
  COMPLETED_INSPECTION,
  VOID_INSPECTION,
] as const;

export const IGNORED_INSPECTION_STATUSES = [DRAFT_INSPECTION, VOID_INSPECTION] as const;

const TERMINAL = new Set<string>([FINISHED_SERVICE, CANCELLED_SERVICE]);

export function isTerminalService(estado: string): boolean {
  return TERMINAL.has(estado);
}
