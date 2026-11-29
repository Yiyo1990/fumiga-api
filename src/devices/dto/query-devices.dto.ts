import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const DEVICE_SORT_FIELDS = [
  'id',
  'codigo',
  'ubicacion',
  'estado',
  'fechaInstalacion',
] as const;

export class QueryDevicesDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;

  @ApiPropertyOptional({ description: 'Filtra por el cliente de la instalación' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clienteId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  instalacionId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoId?: number;

  @ApiPropertyOptional({ description: 'Coincidencia exacta del código' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  codigo?: string;

  @ApiPropertyOptional({ example: 'ACTIVO' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  estado?: string;

  @ApiPropertyOptional({ description: 'Coincidencia parcial de la ubicación' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  ubicacion?: string;

  @ApiPropertyOptional({ description: 'Busca en código y ubicación' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ enum: DEVICE_SORT_FIELDS, default: 'id' })
  @IsOptional()
  @IsIn(DEVICE_SORT_FIELDS)
  sortBy: (typeof DEVICE_SORT_FIELDS)[number] = 'id';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'asc';
}
