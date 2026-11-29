import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthUser } from '../auth/current-user.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { QueryDeviceInspectionsDto } from '../inspections/dto/query-inspections.dto.js';
import { InspectionsService } from '../inspections/inspections.service.js';
import { DevicesService } from './devices.service.js';
import { CreateDeviceDto } from './dto/create-device.dto.js';
import { QueryDeviceQrDto } from './dto/query-device-qr.dto.js';
import { QueryDevicesDto } from './dto/query-devices.dto.js';
import { UpdateDeviceDto } from './dto/update-device.dto.js';
import { UpdateDeviceStatusDto } from './dto/update-device-status.dto.js';

@ApiTags('devices')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('devices')
export class DevicesController {
  constructor(
    private readonly devices: DevicesService,
    private readonly inspections: InspectionsService,
  ) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Registrar un dispositivo y generar su token QR. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Dispositivo creado. El token QR no se devuelve.' })
  @ApiNotFoundResponse({ description: 'Instalación o tipo no encontrado' })
  @ApiConflictResponse({ description: 'Código duplicado, o instalación o cliente inactivo' })
  create(@Body() dto: CreateDeviceDto) {
    return this.devices.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary: 'Listar dispositivos. Un técnico solo ve los de sus servicios asignados.',
  })
  @ApiOkResponse({ description: 'Página de dispositivos' })
  findAll(@Query() query: QueryDevicesDto, @CurrentUser() actor: AuthUser) {
    return this.devices.findAll(query, actor);
  }

  @Get('resolve-qr/:token')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary:
      'Identificar un dispositivo por su token QR. Devuelve los servicios abiertos visibles, sin elegir uno si hay varios.',
  })
  @ApiNotFoundResponse({ description: 'Token sin dispositivo' })
  @ApiForbiddenResponse({ description: 'El técnico no tiene un servicio con este dispositivo' })
  resolveQr(@Param('token') token: string, @CurrentUser() actor: AuthUser) {
    return this.devices.resolveQr(token, actor);
  }

  @Get('by-code/:codigo')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary:
      'Identificar un dispositivo por su código. Devuelve los mismos servicios abiertos que la resolución por QR.',
  })
  @ApiNotFoundResponse({ description: 'Código sin dispositivo' })
  resolveByCode(@Param('codigo') codigo: string, @CurrentUser() actor: AuthUser) {
    return this.devices.resolveByCode(codigo, actor);
  }

  @Get(':id/inspections')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary: 'Historial de inspecciones del dispositivo, de la más reciente a la más antigua.',
  })
  @ApiNotFoundResponse({ description: 'Dispositivo no encontrado' })
  inspectionsByDevice(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryDeviceInspectionsDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.inspections.findByDevice(id, query, actor);
  }

  @Get(':id/qr')
  @Roles('ADMIN', 'SUPERVISOR')
  @ApiOperation({
    summary: 'Generar el QR del dispositivo. El contenido es FRONTEND_BASE_URL/scan/{token}.',
  })
  @ApiProduces('image/png', 'image/svg+xml')
  @ApiOkResponse({ description: 'Imagen PNG o SVG' })
  @ApiNotFoundResponse({ description: 'Dispositivo no encontrado' })
  @Header('Cache-Control', 'private, no-store')
  async renderQr(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryDeviceQrDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const image = await this.devices.renderQr(id, query.format);
    response.setHeader('Content-Type', image.contentType);
    if (query.download) {
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="dispositivo-${id}.${image.extension}"`,
      );
    }
    return new StreamableFile(image.body);
  }

  @Get(':id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Consultar un dispositivo, su tipo, instalación y cliente' })
  @ApiNotFoundResponse({ description: 'Dispositivo no encontrado' })
  @ApiForbiddenResponse({ description: 'El técnico no tiene un servicio con este dispositivo' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.devices.findOne(id, actor);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Activar o desactivar un dispositivo sin borrar su historial' })
  @ApiConflictResponse({ description: 'La instalación o el cliente están inactivos' })
  @ApiNotFoundResponse({ description: 'Dispositivo no encontrado' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDeviceStatusDto,
  ) {
    return this.devices.updateStatus(id, dto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Actualizar un dispositivo. No modifica el token QR ni el id.',
  })
  @ApiConflictResponse({
    description: 'Código duplicado, o cambio de tipo o instalación con historial',
  })
  @ApiNotFoundResponse({ description: 'Dispositivo, instalación o tipo no encontrado' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDeviceDto) {
    return this.devices.update(id, dto);
  }
}
