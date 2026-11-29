import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i;
const TELEFONO = /^(?:\+?52[\s-]?)?(?:\(?\d{2,3}\)?[\s-]?)?\d{4}[\s-]?\d{4}$/;

export class UpdateClientDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  razonSocial?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  nombreComercial?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(RFC, { message: 'El RFC no tiene un formato mexicano válido' })
  rfc?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(TELEFONO, { message: 'El teléfono no es válido' })
  telefono?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(200)
  email?: string;
}
