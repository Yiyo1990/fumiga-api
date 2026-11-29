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
import { CreateOrganismFamilyDto, UpdateOrganismFamilyDto } from './dto/organism-family.dto.js';
import { PageQueryDto } from './dto/page-query.dto.js';
import { OrganismFamiliesService } from './organism-families.service.js';

@ApiTags('organism-families')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('organism-families')
export class OrganismFamiliesController {
  constructor(private readonly families: OrganismFamiliesService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Crear una familia de organismo. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Familia creada' })
  @ApiConflictResponse({ description: 'El nombre ya existe' })
  create(@Body() dto: CreateOrganismFamilyDto) {
    return this.families.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Listar familias de organismo' })
  findAll(@Query() query: PageQueryDto) {
    return this.families.findAll(query);
  }

  @Get(':id')
  @Roles('ADMIN', 'SUPERVISOR', 'TECNICO')
  @ApiOperation({ summary: 'Consultar una familia de organismo' })
  @ApiNotFoundResponse({ description: 'Familia no encontrada' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.families.findOne(id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Actualizar el nombre de una familia. Solo ADMIN.' })
  @ApiNotFoundResponse({ description: 'Familia no encontrada' })
  @ApiConflictResponse({ description: 'El nombre ya existe' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateOrganismFamilyDto) {
    return this.families.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Eliminar una familia sin organismos. Solo ADMIN.' })
  @ApiOkResponse({ description: 'Familia eliminada' })
  @ApiConflictResponse({ description: 'La familia tiene organismos' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.families.remove(id);
  }
}
