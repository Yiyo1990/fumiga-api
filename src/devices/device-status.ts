export const DEVICE_STATUSES = ['ACTIVO', 'INACTIVO'] as const;

export type DeviceStatus = (typeof DEVICE_STATUSES)[number];

export const ACTIVE_DEVICE_STATUS: DeviceStatus = 'ACTIVO';
export const INACTIVE_DEVICE_STATUS: DeviceStatus = 'INACTIVO';
