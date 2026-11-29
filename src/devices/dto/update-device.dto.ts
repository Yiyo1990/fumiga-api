import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateDeviceDto {
  @ApiPropertyOptional({
    description:
      'Solo se acepta si el dispositivo no tiene inspecciones ni servicios asociados.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  instalacionId?: number;

  @ApiPropertyOptional({
    description: 'Solo se acepta si el dispositivo no tiene inspecciones.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoId?: number;

  @ApiPropertyOptional({ example: 'INT-ROE-00016' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(60)
  codigo?: string;

  @ApiPropertyOptional({ example: 'Almacén B - Pasillo 1' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  ubicacion?: string;

  @ApiPropertyOptional({ example: '2026-11-11T12:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  fechaInstalacion?: string;
}
