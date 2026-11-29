import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayUnique, IsArray, IsInt, Min } from 'class-validator';

export class AssignDevicesDto {
  @ApiProperty({
    example: [7, 8],
    type: [Number],
    description:
      'Reemplaza la lista. No retira dispositivos que ya tienen inspecciones en el servicio.',
  })
  @IsArray()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  dispositivoIds!: number[];
}
