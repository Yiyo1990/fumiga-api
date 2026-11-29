import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateOrganismFamilyDto {
  @ApiProperty({ example: 'LEPIDOPTEROS', maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nombre!: string;
}

export class UpdateOrganismFamilyDto extends PartialType(CreateOrganismFamilyDto) {}
