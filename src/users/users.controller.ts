import {
  Body,
  Controller,
  Get,
  HttpCode,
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
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { AuthUser } from '../auth/current-user.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ListUsersQuery } from './dto/list-users.query.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
@ApiForbiddenResponse({ description: 'Rol insuficiente' })
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Registrar un usuario. Solo ADMIN.' })
  @ApiCreatedResponse({ description: 'Usuario creado, sin el hash de contraseña' })
  @ApiConflictResponse({ description: 'El correo ya existe' })
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Get()
  @Roles('ADMIN', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar usuarios con paginación y filtros' })
  @ApiOkResponse({ description: 'Página de usuarios públicos' })
  findAll(@Query() query: ListUsersQuery) {
    return this.users.findAll(query);
  }

  @Patch('me/password')
  @HttpCode(204)
  @ApiOperation({ summary: 'Cambiar la contraseña de la sesión actual' })
  @ApiOkResponse({ description: 'Contraseña actualizada y otras sesiones revocadas' })
  @ApiUnauthorizedResponse({ description: 'La contraseña actual no coincide' })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.users.changePassword(user, dto);
  }

  @Get(':id')
  @Roles('ADMIN', 'SUPERVISOR')
  @ApiOperation({ summary: 'Consultar un usuario por id numérico' })
  @ApiOkResponse({ description: 'Usuario público' })
  @ApiNotFoundResponse({ description: 'Usuario no encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.users.findOne(id);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Activar o desactivar un usuario' })
  @ApiOkResponse({ description: 'Estado actualizado. Si queda inactivo, sus sesiones se revocan.' })
  @ApiConflictResponse({ description: 'Se intentó desactivar al último administrador' })
  updateStatus(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.users.updateStatus(actor, id, dto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Actualizar nombre, correo o rol. No cambia la contraseña.' })
  @ApiOkResponse({ description: 'Usuario actualizado' })
  @ApiNotFoundResponse({ description: 'Usuario o rol no encontrado' })
  @ApiConflictResponse({ description: 'Correo duplicado o último administrador' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
    return this.users.update(id, dto);
  }
}
