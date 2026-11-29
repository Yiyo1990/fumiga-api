import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateClientStatusDto {
  @ApiProperty({ example: false })
  @IsBoolean()
  activo!: boolean;
}
