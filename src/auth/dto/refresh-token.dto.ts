import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class RefreshTokenDto {
  @ApiPropertyOptional({
    description:
      'Refresh token. En el navegador se lee de la cookie HttpOnly y este campo puede omitirse.',
  })
  @IsOptional()
  @IsString()
  @MinLength(20)
  refreshToken?: string;
}
