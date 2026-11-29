import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ScanDeviceDto {
  @ApiProperty({
    example: 'a'.repeat(43),
    description: 'Token opaco del QR o la URL completa {FRONTEND_BASE_URL}/scan/{token}.',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(300)
  qrToken!: string;
}
