import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { APP_ROLES } from '../../auth/roles.js';

export class CreateUserDto {
  @ApiProperty({ example: 'Ana López' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre!: string;

  @ApiProperty({ example: 'ana@ejemplo.com' })
  @IsEmail({}, { message: 'El correo no es válido' })
  email!: string;

  @ApiProperty({ minLength: 12, example: 'Clave-Segura-1' })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ enum: APP_ROLES, example: 'TECNICO' })
  @IsIn(APP_ROLES, { message: 'El rol no es válido' })
  rol!: (typeof APP_ROLES)[number];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
