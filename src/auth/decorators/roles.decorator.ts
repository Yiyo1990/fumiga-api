import { SetMetadata } from '@nestjs/common';
import { ROLES_KEY, type AppRole } from '../roles.js';

export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
