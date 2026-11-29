import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class CreateInspectionEvidenceDto {
  @ApiProperty({ example: 1, description: 'Id del organismo de evidencia permitido para el tipo.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organismoEvidenciaId!: number;

  @ApiProperty({
    example: 2,
    minimum: 0,
    description: 'Cantidad entera capturada. El esquema no define porcentaje ni booleano.',
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cantidad!: number;
}
