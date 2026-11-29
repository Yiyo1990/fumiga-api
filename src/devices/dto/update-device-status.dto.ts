import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { DEVICE_STATUSES, type DeviceStatus } from '../device-status.js';

export class UpdateDeviceStatusDto {
  @ApiProperty({ enum: DEVICE_STATUSES, example: 'INACTIVO' })
  @IsIn(DEVICE_STATUSES)
  estado!: DeviceStatus;
}
