import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateCambioDto {
  @ApiProperty({ example: 'C/GS', description: 'Código único. Admite letras, números y /.' })
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  @Matches(/^[A-Za-z0-9/]+$/, { message: 'El código solo admite letras, números y /' })
  codigo!: string;

  @ApiProperty({ example: 'Cebo o goma sucia' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre!: string;
}

export class UpdateCambioDto extends PartialType(CreateCambioDto) {}
