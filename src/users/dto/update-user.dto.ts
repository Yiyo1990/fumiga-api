import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { APP_ROLES } from '../../auth/roles.js';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Ana López' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional({ example: 'ana@ejemplo.com' })
  @IsOptional()
  @IsEmail({}, { message: 'El correo no es válido' })
  email?: string;

  @ApiPropertyOptional({ enum: APP_ROLES })
  @IsOptional()
  @IsIn(APP_ROLES, { message: 'El rol no es válido' })
  rol?: (typeof APP_ROLES)[number];
}
