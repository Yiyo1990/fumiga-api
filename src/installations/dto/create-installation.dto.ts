import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateInstallationDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  clienteId!: number;

  @ApiProperty({ example: 'Planta Norte' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  nombre!: string;

  @ApiProperty({ example: 'Av. Industria 120, Monterrey' })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  direccion!: string;

  @ApiProperty({ example: 'Laura Méndez' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  contactoNombre!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
