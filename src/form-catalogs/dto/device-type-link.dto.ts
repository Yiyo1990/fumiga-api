import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';
import { PageQueryDto } from './page-query.dto.js';

export class QueryDeviceTypeLinksDto extends PageQueryDto {
  @ApiPropertyOptional({ description: 'Filtra por el id del tipo de dispositivo' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoDispositivoId?: number;
}

export class CreateOrganismLinkDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoDispositivoId!: number;

  @ApiProperty({ example: 5, description: 'Id del organismo, incluida su familia' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organismoId!: number;
}

export class CreateActionLinkDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoDispositivoId!: number;

  @ApiProperty({ example: 2 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  accionId!: number;
}

export class CreateCambioLinkDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoDispositivoId!: number;

  @ApiProperty({ example: 3 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cambioId!: number;
}

export class CreateConditionLinkDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoDispositivoId!: number;

  @ApiProperty({ example: 4 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  condicionId!: number;
}

export class CreateCorrectiveLinkDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoDispositivoId!: number;

  @ApiProperty({ example: 6 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  correctivaId!: number;
}
