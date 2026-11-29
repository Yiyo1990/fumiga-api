import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { DeviceTypeCatalogsService } from './device-type-catalogs.service.js';
import {
  CreateActionLinkDto,
  CreateCambioLinkDto,
  CreateConditionLinkDto,
  CreateCorrectiveLinkDto,
  CreateOrganismLinkDto,
  QueryDeviceTypeLinksDto,
} from './dto/device-type-link.dto.js';

@ApiTags('device-type-catalogs')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('device-type-catalogs')
export class DeviceTypeCatalogsController {
  constructor(private readonly links: DeviceTypeCatalogsService) {}

  @Post('organisms')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Asignar un organismo a un tipo de formulario. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Relación creada' })
  @ApiConflictResponse({ description: 'La relación ya existe' })
  @ApiNotFoundResponse({ description: 'Tipo u organismo inexistente' })
  createOrganism(@Body() dto: CreateOrganismLinkDto) {
    return this.links.createOrganism(dto.tipoDispositivoId, dto.organismoId);
  }

  @Get('organisms')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Listar organismos disponibles por tipo de formulario' })
  listOrganisms(@Query() query: QueryDeviceTypeLinksDto) {
    return this.links.listOrganisms(query);
  }

  @Get('organisms/:id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  findOrganism(@Param('id', ParseIntPipe) id: number) {
    return this.links.findOrganism(id);
  }

  @Delete('organisms/:id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Quitar un organismo de un tipo de formulario. Solo ADMIN.' })
  removeOrganism(@Param('id', ParseIntPipe) id: number) {
    return this.links.removeOrganism(id);
  }

  @Post('actions')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Asignar una acción a un tipo de formulario. Solo ADMIN.' })
  createAction(@Body() dto: CreateActionLinkDto) {
    return this.links.createAction(dto.tipoDispositivoId, dto.accionId);
  }

  @Get('actions')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  listActions(@Query() query: QueryDeviceTypeLinksDto) {
    return this.links.listActions(query);
  }

  @Get('actions/:id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  findAction(@Param('id', ParseIntPipe) id: number) {
    return this.links.findAction(id);
  }

  @Delete('actions/:id')
  @Roles('ADMIN')
  removeAction(@Param('id', ParseIntPipe) id: number) {
    return this.links.removeAction(id);
  }

  @Post('changes')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Asignar un cambio a un tipo de formulario. Solo ADMIN.' })
  createChange(@Body() dto: CreateCambioLinkDto) {
    return this.links.createChange(dto.tipoDispositivoId, dto.cambioId);
  }

  @Get('changes')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  listChanges(@Query() query: QueryDeviceTypeLinksDto) {
    return this.links.listChanges(query);
  }

  @Get('changes/:id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  findChange(@Param('id', ParseIntPipe) id: number) {
    return this.links.findChange(id);
  }

  @Delete('changes/:id')
  @Roles('ADMIN')
  removeChange(@Param('id', ParseIntPipe) id: number) {
    return this.links.removeChange(id);
  }

  @Post('conditions')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Asignar una condición a un tipo de formulario. Solo ADMIN.' })
  createCondition(@Body() dto: CreateConditionLinkDto) {
    return this.links.createCondition(dto.tipoDispositivoId, dto.condicionId);
  }

  @Get('conditions')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  listConditions(@Query() query: QueryDeviceTypeLinksDto) {
    return this.links.listConditions(query);
  }

  @Get('conditions/:id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  findCondition(@Param('id', ParseIntPipe) id: number) {
    return this.links.findCondition(id);
  }

  @Delete('conditions/:id')
  @Roles('ADMIN')
  removeCondition(@Param('id', ParseIntPipe) id: number) {
    return this.links.removeCondition(id);
  }

  @Post('corrective-actions')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Asignar una acción correctiva a un tipo de formulario. Solo ADMIN.' })
  createCorrective(@Body() dto: CreateCorrectiveLinkDto) {
    return this.links.createCorrective(dto.tipoDispositivoId, dto.correctivaId);
  }

  @Get('corrective-actions')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  listCorrectives(@Query() query: QueryDeviceTypeLinksDto) {
    return this.links.listCorrectives(query);
  }

  @Get('corrective-actions/:id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  findCorrective(@Param('id', ParseIntPipe) id: number) {
    return this.links.findCorrective(id);
  }

  @Delete('corrective-actions/:id')
  @Roles('ADMIN')
  removeCorrective(@Param('id', ParseIntPipe) id: number) {
    return this.links.removeCorrective(id);
  }
}
