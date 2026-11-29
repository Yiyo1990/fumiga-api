import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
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
import type { AuthUser } from '../auth/current-user.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { AssignDevicesDto } from './dto/assign-devices.dto.js';
import { AssignTechniciansDto } from './dto/assign-technicians.dto.js';
import { CancelServiceDto } from './dto/cancel-service.dto.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { QueryServicesDto } from './dto/query-services.dto.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';
import { ServicesService } from './services.service.js';

@ApiTags('services')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente o servicio no asignado' })
@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Programar un servicio. Solo ADMIN. El folio se genera en la transacción.' })
  @ApiCreatedResponse({ description: 'Servicio en estado PROGRAMADO' })
  @ApiNotFoundResponse({ description: 'Instalación, técnico o dispositivo no encontrado' })
  @ApiConflictResponse({ description: 'Instalación, cliente, técnico o dispositivo no válido' })
  create(@Body() dto: CreateServiceDto) {
    return this.services.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary: 'Listar servicios. Un técnico solo recibe los que tiene asignados.',
  })
  findAll(@Query() query: QueryServicesDto, @CurrentUser() actor: AuthUser) {
    return this.services.findAll(query, actor);
  }

  @Get('my-services')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Servicios del usuario autenticado. Ignora cualquier otro usuario.' })
  findMine(@Query() query: QueryServicesDto, @CurrentUser() actor: AuthUser) {
    return this.services.findMine(query, actor);
  }

  @Put(':id/technicians')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Reemplazar los técnicos del servicio. Conserva al menos uno.' })
  @ApiConflictResponse({ description: 'Servicio finalizado o cancelado, o técnico no válido' })
  assignTechnicians(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignTechniciansDto,
  ) {
    return this.services.assignTechnicians(id, dto);
  }

  @Put(':id/devices')
  @Roles('ADMIN')
  @ApiOperation({
    summary:
      'Reemplazar los dispositivos. La respuesta incluye, por tipo, acciones, acciones correctivas, cambios, condiciones y organismos.',
  })
  @ApiConflictResponse({ description: 'Servicio cerrado o dispositivo con inspecciones' })
  assignDevices(@Param('id', ParseIntPipe) id: number, @Body() dto: AssignDevicesDto) {
    return this.services.assignDevices(id, dto);
  }

  @Post(':id/start')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({ summary: 'PROGRAMADO → EN_PROCESO. El técnico debe estar asignado.' })
  @ApiConflictResponse({ description: 'Transición inválida, sin dispositivos o sin técnicos activos' })
  start(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.services.start(id, actor);
  }

  @Post(':id/pause')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({ summary: 'EN_PROCESO → PAUSADO' })
  @ApiConflictResponse({ description: 'El servicio no está en proceso' })
  pause(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.services.pause(id, actor);
  }

  @Post(':id/resume')
  @Roles('ADMIN', 'TECNICO')
  @ApiOperation({ summary: 'PAUSADO → EN_PROCESO' })
  @ApiConflictResponse({ description: 'El servicio no está pausado' })
  resume(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.services.resume(id, actor);
  }

  @Post(':id/cancel')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'PROGRAMADO o PAUSADO → CANCELADO. No borra técnicos ni dispositivos.',
  })
  @ApiConflictResponse({ description: 'El servicio está en proceso, finalizado o cancelado' })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelServiceDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.services.cancel(id, dto, actor);
  }

  @Get(':id/devices')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Dispositivos del servicio y su estado de revisión' })
  listDevices(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.services.listDevices(id, actor);
  }

  @Get(':id/progress')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Avance calculado. No se guarda el porcentaje.' })
  @ApiOkResponse({ description: 'Totales de revisados, pendientes y omitidos' })
  progress(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.services.progress(id, actor);
  }

  @Get(':id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Detalle del servicio. Un técnico solo ve los suyos.' })
  @ApiNotFoundResponse({ description: 'Servicio no encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.services.findOne(id, actor);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Actualizar la programación. No aplica a servicios cerrados.' })
  @ApiConflictResponse({ description: 'Servicio finalizado o cancelado' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateServiceDto) {
    return this.services.update(id, dto);
  }
}
