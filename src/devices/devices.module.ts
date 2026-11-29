import { Module } from '@nestjs/common';
import { InspectionsModule } from '../inspections/inspections.module.js';
import { DevicesController } from './devices.controller.js';
import { DevicesService } from './devices.service.js';
import { QrCodeService } from './qr-code.service.js';

@Module({
  imports: [InspectionsModule],
  controllers: [DevicesController],
  providers: [DevicesService, QrCodeService],
  exports: [DevicesService],
})
export class DevicesModule {}
