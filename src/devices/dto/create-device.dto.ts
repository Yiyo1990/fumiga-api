import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateDeviceDto {
  @ApiProperty({ example: 1, description: 'Id de la instalación activa' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  instalacionId!: number;

  @ApiProperty({
    example: 2,
    description: 'Id del catálogo tipos_dispositivo (INT_VOL, INT_ROE o EXT_ROE)',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoId!: number;

  @ApiProperty({ example: 'INT-ROE-00015' })
  @IsString()
  @MinLength(3)
  @MaxLength(60)
  codigo!: string;

  @ApiProperty({ example: 'Almacén A - Pasillo 3' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  ubicacion!: string;

  @ApiPropertyOptional({
    example: '2026-11-11T12:00:00.000Z',
    description: 'Si se omite, se usa la fecha actual',
  })
  @IsOptional()
  @IsDateString()
  fechaInstalacion?: string;
}
