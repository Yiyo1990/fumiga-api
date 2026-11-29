import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateServiceDto {
  @ApiProperty({ example: 4 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  instalacionId!: number;

  @ApiProperty({
    example: '2026-11-20T15:00:00.000Z',
    description: 'Fecha programada. Se guarda en servicios.inicio.',
  })
  @IsDateString()
  inicio!: string;

  @ApiProperty({ example: [3], type: [Number] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  tecnicoIds!: number[];

  @ApiPropertyOptional({ example: [7, 8], type: [Number] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  dispositivoIds: number[] = [];

  @ApiPropertyOptional({ example: 'Inspección periódica' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  observaciones?: string;
}
