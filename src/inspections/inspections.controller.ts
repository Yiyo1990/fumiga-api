import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/current-user.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CompleteInspectionDto } from './dto/complete-inspection.dto.js';
import { CreateInspectionDto } from './dto/create-inspection.dto.js';
import { QueryInspectionsDto } from './dto/query-inspections.dto.js';
import { ScanDeviceDto } from './dto/scan-device.dto.js';
import { UpdateInspectionDto } from './dto/update-inspection.dto.js';
import { InspectionsService } from './inspections.service.js';

@ApiTags('inspections')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente o servicio no asignado' })
@Controller()
export class InspectionsController {
  constructor(private readonly inspections: InspectionsService) {}

  @Post('services/:id/scan')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({
    summary: 'Validar un QR dentro de un servicio en proceso. No crea una inspección.',
  })
  @ApiOkResponse({ description: 'Dispositivo, formulario y borrador existente si lo hay' })
  @ApiConflictResponse({ description: 'Servicio pausado o dispositivo no asignado' })
  scan(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ScanDeviceDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.inspections.scan(id, dto, actor);
  }

  @Post('services/:id/inspections')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({ summary: 'Crear un borrador. El tipo se toma del dispositivo, no del cliente.' })
  @ApiCreatedResponse({ description: 'Inspección en BORRADOR' })
  @ApiConflictResponse({ description: 'Ya existe una inspección vigente para ese dispositivo' })
  create(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateInspectionDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.inspections.create(id, dto, actor);
  }

  @Get('services/:id/inspections')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Listar inspecciones de un servicio. El técnico solo ve los suyos.' })
  findByService(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryInspectionsDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.inspections.findByService(id, query, actor);
  }

  @Get('inspections/latest-service')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary:
      'Servicio de la inspección vigente más reciente. Excluye anuladas. Un técnico solo consulta servicios asignados.',
  })
  @ApiOkResponse({ description: 'Identificador del servicio y fecha, o ambos nulos si no hay inspecciones vigentes' })
  latestService(@CurrentUser() actor: AuthUser) {
    return this.inspections.latestService(actor);
  }

  @Get('inspections/:id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Detalle de una inspección y sus catálogos' })
  @ApiNotFoundResponse({ description: 'Inspección no encontrada' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.inspections.findOne(id, actor);
  }

  @Patch('inspections/:id')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({
    summary:
      'Actualizar un borrador. Las colecciones enviadas reemplazan la lista; las omitidas se conservan.',
  })
  @ApiConflictResponse({ description: 'La inspección no es borrador o el servicio no está en proceso' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInspectionDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.inspections.update(id, dto, actor);
  }

  @Post('inspections/:id/complete')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({
    summary: 'Completar el borrador y marcar el dispositivo del servicio como REVISADO.',
  })
  @ApiBody({ type: CompleteInspectionDto, required: false })
  @ApiConflictResponse({ description: 'La inspección ya fue completada o el servicio no está en proceso' })
  complete(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.inspections.complete(id, actor);
  }
}
