import { Module } from '@nestjs/common';
import { InstallationsController } from './installations.controller.js';
import { InstallationsService } from './installations.service.js';

@Module({
  controllers: [InstallationsController],
  providers: [InstallationsService],
  exports: [InstallationsService],
})
export class InstallationsModule {}
