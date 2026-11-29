import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CancelServiceDto {
  @ApiProperty({
    example: 'El cliente reprogramó la visita',
    description:
      'Obligatorio. El esquema actual no tiene columna para persistir el motivo ni el responsable.',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  motivo!: string;
}
