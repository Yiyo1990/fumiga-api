import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, ArrayUnique, IsArray, IsInt, Min } from 'class-validator';

export class AssignTechniciansDto {
  @ApiProperty({
    example: [3, 4],
    type: [Number],
    description: 'Reemplaza la lista completa de técnicos. El primero queda como responsable si el actual sale de la lista.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  tecnicoIds!: number[];
}
