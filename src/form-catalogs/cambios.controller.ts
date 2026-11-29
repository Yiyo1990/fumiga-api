import {
  Body,
  Controller,
  Delete,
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
import { CambiosService } from './cambios.service.js';
import { CreateCambioDto, UpdateCambioDto } from './dto/cambio.dto.js';
import { PageQueryDto } from './dto/page-query.dto.js';

@ApiTags('cambios')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('cambios')
export class CambiosController {
  constructor(private readonly cambios: CambiosService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Crear un cambio de catálogo. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Cambio creado' })
  @ApiConflictResponse({ description: 'El código ya existe' })
  create(@Body() dto: CreateCambioDto) {
    return this.cambios.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Listar cambios de catálogo' })
  findAll(@Query() query: PageQueryDto) {
    return this.cambios.findAll(query);
  }

  @Get(':id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Consultar un cambio' })
  @ApiNotFoundResponse({ description: 'Cambio no encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.cambios.findOne(id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Actualizar código o nombre de un cambio. Solo ADMIN.' })
  @ApiConflictResponse({ description: 'El código ya existe' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCambioDto) {
    return this.cambios.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Eliminar un cambio que no esté en uso. Solo ADMIN.' })
  @ApiOkResponse({ description: 'Cambio eliminado' })
  @ApiConflictResponse({ description: 'El cambio está en inspecciones o formularios' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.cambios.remove(id);
  }
}
