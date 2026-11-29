import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { DeviceTypesService } from './device-types.service.js';
import { PageQueryDto } from './dto/page-query.dto.js';

@ApiTags('device-types')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('device-types')
export class DeviceTypesController {
  constructor(private readonly types: DeviceTypesService) {}

  @Get()
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({
    summary: 'Listar el catálogo de tipos de dispositivo, independiente de los dispositivos registrados.',
  })
  @ApiOkResponse({ description: 'Página de tipos de dispositivo' })
  findAll(@Query() query: PageQueryDto) {
    return this.types.findAll(query);
  }
}
