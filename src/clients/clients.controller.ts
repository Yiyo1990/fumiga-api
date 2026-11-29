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
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ClientsService } from './clients.service.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { QueryClientsDto } from './dto/query-clients.dto.js';
import { UpdateClientDto } from './dto/update-client.dto.js';
import { UpdateClientStatusDto } from './dto/update-client-status.dto.js';
import { QueryInstallationsDto } from '../installations/dto/query-installations.dto.js';
import { InstallationsService } from '../installations/installations.service.js';

@ApiTags('clients')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('clients')
export class ClientsController {
  constructor(
    private readonly clients: ClientsService,
    private readonly installations: InstallationsService,
  ) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Registrar un cliente. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Cliente creado' })
  create(@Body() dto: CreateClientDto) {
    return this.clients.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar clientes con paginación y búsqueda' })
  @ApiOkResponse({ description: 'Página de clientes' })
  findAll(@Query() query: QueryClientsDto) {
    return this.clients.findAll(query);
  }

  @Get(':id/installations')
  @Roles('ADMIN', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar las instalaciones de un cliente' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  findInstallations(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryInstallationsDto,
  ) {
    return this.installations.findByClient(id, query);
  }

  @Get(':id')
  @Roles('ADMIN', 'SUPERVISOR')
  @ApiOperation({ summary: 'Consultar un cliente y sus instalaciones' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clients.findOne(id);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Activar o desactivar un cliente sin borrar su historial',
  })
  @ApiOkResponse({
    description: 'Estado actualizado. Las instalaciones no cambian de estado.',
  })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClientStatusDto,
  ) {
    return this.clients.updateStatus(id, dto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Actualizar los datos de un cliente. No cambia el id.' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateClientDto) {
    return this.clients.update(id, dto);
  }
}
