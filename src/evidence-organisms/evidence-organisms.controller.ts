import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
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
import { PageQueryDto } from '../form-catalogs/dto/page-query.dto.js';
import { CreateEvidenceOrganismDto } from './dto/create-evidence-organism.dto.js';
import { UpdateEvidenceOrganismDto } from './dto/update-evidence-organism.dto.js';
import { EvidenceOrganismsService } from './evidence-organisms.service.js';

@ApiTags('evidence-organisms')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('evidence-organisms')
export class EvidenceOrganismsController {
  constructor(private readonly organisms: EvidenceOrganismsService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Crear un organismo de evidencia. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Organismo de evidencia creado' })
  @ApiConflictResponse({ description: 'El código ya existe' })
  create(@Body() dto: CreateEvidenceOrganismDto) {
    return this.organisms.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary:
      'Listar organismos de evidencia. El técnico solo recibe los que ya están permitidos en algún tipo de dispositivo.',
  })
  @ApiOkResponse({ description: 'Página de organismos de evidencia' })
  findAll(@Query() query: PageQueryDto, @CurrentUser() actor: AuthUser) {
    return this.organisms.findAll(actor, query);
  }

  @Get(':id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Consultar un organismo de evidencia' })
  @ApiNotFoundResponse({ description: 'Organismo de evidencia no encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.organisms.findOne(id, actor);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Actualizar código o nombre. No cambia el id. Solo ADMIN.' })
  @ApiConflictResponse({ description: 'El código ya existe' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEvidenceOrganismDto) {
    return this.organisms.update(id, dto);
  }
}
