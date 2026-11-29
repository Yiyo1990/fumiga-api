import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { DeviceEvidenceOrganismsService } from './device-evidence-organisms.service.js';
import { AssignEvidenceOrganismDto } from './dto/assign-evidence-organism.dto.js';

@ApiTags('device-evidence-organisms')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('device-types')
export class DeviceEvidenceOrganismsController {
  constructor(private readonly links: DeviceEvidenceOrganismsService) {}

  @Get(':id/evidence-organisms')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary: 'Consultar los organismos de evidencia permitidos para un tipo de dispositivo.',
  })
  @ApiOkResponse({
    description: 'Tipo y organismos configurados en TIPOS_DISPOSITIVO_ORGANISMO_EVIDENCIA',
  })
  @ApiNotFoundResponse({ description: 'Tipo de dispositivo no encontrado' })
  findByDeviceType(@Param('id', ParseIntPipe) id: number) {
    return this.links.findByDeviceType(id);
  }

  @Post(':id/evidence-organisms')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Asociar un organismo de evidencia existente. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Relación creada' })
  @ApiConflictResponse({ description: 'La relación ya existe' })
  @ApiNotFoundResponse({ description: 'Tipo u organismo inexistente' })
  assign(@Param('id', ParseIntPipe) id: number, @Body() dto: AssignEvidenceOrganismDto) {
    return this.links.assign(id, dto.organismoEvidenciaId);
  }

  @Delete(':id/evidence-organisms/:organismId')
  @Roles('ADMIN')
  @ApiOperation({
    summary:
      'Quitar la asociación si no hay evidencias históricas de ese organismo en el tipo. Solo ADMIN.',
  })
  @ApiOkResponse({ description: 'Asociación eliminada' })
  @ApiConflictResponse({ description: 'Existen evidencias históricas y no hay baja lógica' })
  @ApiNotFoundResponse({ description: 'La relación no existe' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Param('organismId', ParseIntPipe) organismId: number,
  ) {
    return this.links.remove(id, organismId);
  }
}
