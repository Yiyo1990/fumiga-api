import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class AssignEvidenceOrganismDto {
  @ApiProperty({ example: 1, description: 'Id de ORGANISMOS_EVIDENCIA. No crea el organismo.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organismoEvidenciaId!: number;
}
