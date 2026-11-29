import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SERVICE_STATUSES } from '../service-status.js';

export const SERVICE_SORT_FIELDS = ['id', 'folio', 'inicio', 'estado'] as const;

export class QueryServicesDto {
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

  @ApiPropertyOptional()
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

  @ApiPropertyOptional({ description: 'Técnico responsable o asignado' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tecnicoId?: number;

  @ApiPropertyOptional({ enum: SERVICE_STATUSES })
  @IsOptional()
  @IsIn(SERVICE_STATUSES)
  estado?: (typeof SERVICE_STATUSES)[number];

  @ApiPropertyOptional({ description: 'Inicio programado desde' })
  @IsOptional()
  @IsDateString()
  desde?: string;

  @ApiPropertyOptional({ description: 'Inicio programado hasta' })
  @IsOptional()
  @IsDateString()
  hasta?: string;

  @ApiPropertyOptional({ example: 'SRV-000001' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  folio?: string;

  @ApiPropertyOptional({ description: 'Busca en folio, observaciones y nombre de instalación' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ enum: SERVICE_SORT_FIELDS, default: 'id' })
  @IsOptional()
  @IsIn(SERVICE_SORT_FIELDS)
  sortBy: (typeof SERVICE_SORT_FIELDS)[number] = 'id';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'asc';
}
