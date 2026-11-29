import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsString, Max, MaxLength, Min } from 'class-validator';

export class OrganismLineDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organismoId!: number;

  @ApiProperty({ example: 2, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cantidad!: number;
}

export class EvidenceLineDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organismoEvidenciaId!: number;

  @ApiProperty({ example: 0, minimum: 0, description: 'Porcentaje de consumo almacenado como entero.' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cantidad!: number;
}

export class ApplicationLineDto {
  @ApiProperty({ example: 7 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productoId!: number;

  @ApiProperty({ example: 1.5, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999_999_999.999)
  cantidad!: number;

  @ApiProperty({ example: 'Perímetro exterior' })
  @IsString()
  @MaxLength(255)
  ubicacion!: string;

  @ApiProperty({ example: 'Cebo' })
  @IsString()
  @MaxLength(255)
  metodo!: string;

  @ApiProperty({ example: 'Según etiqueta' })
  @IsString()
  @MaxLength(255)
  dosis!: string;
}
