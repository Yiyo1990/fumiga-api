import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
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
import type { AuthUser } from '../auth/current-user.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CreateInspectionEvidenceDto } from './dto/create-inspection-evidence.dto.js';
import { UpdateInspectionEvidenceDto } from './dto/update-inspection-evidence.dto.js';
import { InspectionEvidencesService } from './inspection-evidences.service.js';

@ApiTags('inspections')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente o inspección no asignada' })
@Controller('inspections')
export class InspectionEvidencesController {
  constructor(private readonly evidences: InspectionEvidencesService) {}

  @Get(':id/evidences')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Consultar las evidencias de una inspección, incluidas las históricas.' })
  @ApiOkResponse({ description: 'Evidencias con su organismo' })
  @ApiNotFoundResponse({ description: 'Inspección no encontrada' })
  findAll(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.evidences.findAll(id, actor);
  }

  @Post(':id/evidences')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({
    summary: 'Registrar una evidencia en un borrador de un servicio en proceso.',
  })
  @ApiCreatedResponse({ description: 'Evidencia registrada' })
  @ApiConflictResponse({ description: 'Inspección cerrada, servicio fuera de proceso o dispositivo no asignado' })
  create(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateInspectionEvidenceDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.evidences.create(id, dto, actor);
  }

  @Patch(':id/evidences/:evidenceId')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({ summary: 'Actualizar cantidad u organismo de una evidencia de borrador.' })
  @ApiOkResponse({ description: 'Evidencia actualizada' })
  @ApiNotFoundResponse({ description: 'La evidencia no pertenece a la inspección' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Param('evidenceId', ParseIntPipe) evidenceId: number,
    @Body() dto: UpdateInspectionEvidenceDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.evidences.update(id, evidenceId, dto, actor);
  }

  @Delete(':id/evidences/:evidenceId')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({ summary: 'Retirar una evidencia mientras la inspección está en borrador.' })
  @ApiOkResponse({ description: 'Evidencia retirada' })
  @ApiConflictResponse({ description: 'La inspección ya no admite cambios' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Param('evidenceId', ParseIntPipe) evidenceId: number,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.evidences.remove(id, evidenceId, actor);
  }
}
