import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class SaveClosureDto {
  @ApiProperty({
    example: 'Se revisaron los dispositivos asignados al servicio.',
    description: 'Se guarda en servicios.observaciones. Recomendaciones y puesto requieren columnas nuevas.',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  observaciones!: string;
}
