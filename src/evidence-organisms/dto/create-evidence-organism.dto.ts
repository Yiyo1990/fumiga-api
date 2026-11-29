import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateEvidenceOrganismDto {
  @ApiProperty({ example: 'CR', description: 'Código único. Admite letras, números y /.' })
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  @Matches(/^[A-Za-z0-9/]+$/, { message: 'El código solo admite letras, números y /' })
  codigo!: string;

  @ApiProperty({ example: 'Consumo por roedor' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre!: string;
}
