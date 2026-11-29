import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UploadSignatureDto {
  @ApiProperty({ example: 'Laura Méndez' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombreFirmante!: string;

  @ApiPropertyOptional({ example: 'CLIENTE', default: 'CLIENTE' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  tipoFirmante?: string;
}
