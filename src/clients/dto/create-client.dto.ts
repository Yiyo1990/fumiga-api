import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i;
const TELEFONO = /^(?:\+?52[\s-]?)?(?:\(?\d{2,3}\)?[\s-]?)?\d{4}[\s-]?\d{4}$/;

export class CreateClientDto {
  @ApiProperty({ example: 'Fumigaciones del Centro SA de CV' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  razonSocial!: string;

  @ApiProperty({ example: 'FumiCentro' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  nombreComercial!: string;

  @ApiProperty({
    example: 'FCE010101ABC',
    description: 'RFC de persona física (13) o moral (12). El esquema lo exige.',
  })
  @IsString()
  @Matches(RFC, { message: 'El RFC no tiene un formato mexicano válido' })
  rfc!: string;

  @ApiProperty({ example: '5512345678' })
  @IsString()
  @Matches(TELEFONO, { message: 'El teléfono no es válido' })
  telefono!: string;

  @ApiProperty({ example: 'contacto@fumicentro.mx' })
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(200)
  email!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
