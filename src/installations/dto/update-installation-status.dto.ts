import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateInstallationStatusDto {
  @ApiProperty({ example: false })
  @IsBoolean()
  activo!: boolean;
}
