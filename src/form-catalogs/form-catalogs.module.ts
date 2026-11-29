import { Module } from '@nestjs/common';
import { CambiosController } from './cambios.controller.js';
import { CambiosService } from './cambios.service.js';
import { DeviceTypeCatalogsController } from './device-type-catalogs.controller.js';
import { DeviceTypeCatalogsService } from './device-type-catalogs.service.js';
import { DeviceTypesController } from './device-types.controller.js';
import { DeviceTypesService } from './device-types.service.js';
import { OrganismFamiliesController } from './organism-families.controller.js';
import { OrganismFamiliesService } from './organism-families.service.js';

@Module({
  controllers: [
    OrganismFamiliesController,
    CambiosController,
    DeviceTypeCatalogsController,
    DeviceTypesController,
  ],
  providers: [OrganismFamiliesService, CambiosService, DeviceTypeCatalogsService, DeviceTypesService],
})
export class FormCatalogsModule {}
