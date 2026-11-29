import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApplicationLineDto, EvidenceLineDto, OrganismLineDto } from './inspection-lines.dto.js';

export class CreateInspectionDto {
  @ApiProperty({ example: 7 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  dispositivoId!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observaciones?: string;

  @ApiPropertyOptional({ type: [OrganismLineDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrganismLineDto)
  organismos?: OrganismLineDto[];

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  accionIds?: number[];

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  condicionIds?: number[];

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  correctivaIds?: number[];

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  cambioIds?: number[];

  @ApiPropertyOptional({ type: [EvidenceLineDto] })
  @IsOptional()
  @IsArray()
  @ArrayUnique((line: EvidenceLineDto) => line.organismoEvidenciaId)
  @ValidateNested({ each: true })
  @Type(() => EvidenceLineDto)
  evidencias?: EvidenceLineDto[];

  @ApiPropertyOptional({ type: [ApplicationLineDto] })
  @IsOptional()
  @IsArray()
  @ArrayUnique((line: ApplicationLineDto) => line.productoId)
  @ValidateNested({ each: true })
  @Type(() => ApplicationLineDto)
  aplicaciones?: ApplicationLineDto[];
}
