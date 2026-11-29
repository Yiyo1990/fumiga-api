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
import { CreateInstallationDto } from './dto/create-installation.dto.js';
import { QueryInstallationsDto } from './dto/query-installations.dto.js';
import { UpdateInstallationDto } from './dto/update-installation.dto.js';
import { UpdateInstallationStatusDto } from './dto/update-installation-status.dto.js';
import { InstallationsService } from './installations.service.js';

@ApiTags('installations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('installations')
export class InstallationsController {
  constructor(private readonly installations: InstallationsService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Registrar una instalación de un cliente activo. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Instalación creada' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  @ApiConflictResponse({ description: 'El cliente está inactivo' })
  create(@Body() dto: CreateInstallationDto) {
    return this.installations.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar instalaciones con filtros y paginación' })
  @ApiOkResponse({ description: 'Página de instalaciones' })
  findAll(@Query() query: QueryInstallationsDto) {
    return this.installations.findAll(query);
  }

  @Get(':id')
  @Roles('ADMIN', 'SUPERVISOR')
  @ApiOperation({
    summary: 'Consultar una instalación, su cliente y el conteo de dispositivos y servicios',
  })
  @ApiNotFoundResponse({ description: 'Instalación no encontrada' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.installations.findOne(id);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Activar o desactivar una instalación sin borrar su historial' })
  @ApiConflictResponse({ description: 'El cliente está inactivo' })
  @ApiNotFoundResponse({ description: 'Instalación no encontrada' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInstallationStatusDto,
  ) {
    return this.installations.updateStatus(id, dto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Actualizar una instalación. El cambio de cliente se rechaza si hay historial.' })
  @ApiConflictResponse({ description: 'Hay dispositivos, servicios o inspecciones, o el cliente destino está inactivo' })
  @ApiNotFoundResponse({ description: 'Instalación o cliente no encontrado' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInstallationDto,
  ) {
    return this.installations.update(id, dto);
  }
}
