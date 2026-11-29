import { Module } from '@nestjs/common';
import { DeviceEvidenceOrganismsModule } from '../device-evidence-organisms/device-evidence-organisms.module.js';
import { InspectionEvidencesController } from './inspection-evidences.controller.js';
import { InspectionEvidencesService } from './inspection-evidences.service.js';
import { InspectionValidationService } from './inspection-validation.service.js';
import { InspectionsController } from './inspections.controller.js';
import { InspectionsService } from './inspections.service.js';

@Module({
  imports: [DeviceEvidenceOrganismsModule],
  controllers: [InspectionsController, InspectionEvidencesController],
  providers: [InspectionsService, InspectionValidationService, InspectionEvidencesService],
  exports: [InspectionsService],
})
export class InspectionsModule {}
