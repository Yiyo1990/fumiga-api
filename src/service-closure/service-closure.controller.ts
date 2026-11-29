import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/current-user.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { FinalizeServiceDto } from './dto/finalize-service.dto.js';
import { SaveClosureDto } from './dto/save-closure.dto.js';
import { UploadSignatureDto } from './dto/upload-signature.dto.js';
import { ServiceClosureService } from './service-closure.service.js';

@ApiTags('service-closure')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente o servicio no asignado' })
@Controller('services')
export class ServiceClosureController {
  constructor(private readonly closure: ServiceClosureService) {}

  @Get(':id/closure/validation')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Requisitos de cierre calculados en la base de datos' })
  validate(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.closure.validate(id, actor);
  }

  @Put(':id/closure')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({ summary: 'Guardar observaciones finales mientras el servicio está en proceso' })
  @ApiConflictResponse({ description: 'El servicio está pausado, finalizado o cancelado' })
  save(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SaveClosureDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.closure.save(id, dto, actor);
  }

  @Post(':id/signature')
  @Roles('ADMIN', 'TECNICO')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Registrar la firma PNG del cliente. Una corrección agrega otra firma y conserva la anterior.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'nombreFirmante'],
      properties: {
        file: { type: 'string', format: 'binary' },
        nombreFirmante: { type: 'string' },
        tipoFirmante: { type: 'string', default: 'CLIENTE' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 1_048_576 } }))
  saveSignature(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: { mimetype?: string; buffer: Buffer } | undefined,
    @Body() dto: UploadSignatureDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.closure.saveSignature(id, file, dto, actor);
  }

  @Get(':id/signature/file')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Descargar la firma vigente. Requiere JWT y no publica la ruta interna.' })
  async signatureFile(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthUser,
  ): Promise<StreamableFile> {
    const bytes = await this.closure.signatureFile(id, actor);
    return new StreamableFile(bytes, { type: 'image/png' });
  }

  @Get(':id/signature')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Metadatos de la firma vigente, incluido el hash SHA-256' })
  signature(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.closure.signature(id, actor);
  }

  @Post(':id/finalize')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({ summary: 'Cierre definitivo. Vuelve a validar el servicio dentro de la transacción.' })
  @ApiBody({ type: FinalizeServiceDto, required: false })
  @ApiOkResponse({ description: 'Servicio en estado FINALIZADO' })
  @ApiConflictResponse({ description: 'Otro cierre ya finalizó el servicio' })
  finalize(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.closure.finalize(id, actor);
  }

  @Get(':id/closure')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Evidencia histórica del cierre' })
  evidence(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.closure.evidence(id, actor);
  }
}
