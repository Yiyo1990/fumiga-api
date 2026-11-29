import { Module } from '@nestjs/common';
import { DeviceEvidenceOrganismsController } from './device-evidence-organisms.controller.js';
import { DeviceEvidenceOrganismsService } from './device-evidence-organisms.service.js';

@Module({
  controllers: [DeviceEvidenceOrganismsController],
  providers: [DeviceEvidenceOrganismsService],
  exports: [DeviceEvidenceOrganismsService],
})
export class DeviceEvidenceOrganismsModule {}
