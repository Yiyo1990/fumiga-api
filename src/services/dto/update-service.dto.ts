import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateServiceDto {
  @ApiPropertyOptional({
    example: '2026-11-21T15:00:00.000Z',
    description: 'Nueva fecha programada. No cambia la hora real de inicio.',
  })
  @IsOptional()
  @IsDateString()
  inicio?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  observaciones?: string;
}
