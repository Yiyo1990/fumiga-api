import { Module } from '@nestjs/common';
import { EvidenceOrganismsController } from './evidence-organisms.controller.js';
import { EvidenceOrganismsService } from './evidence-organisms.service.js';

@Module({
  controllers: [EvidenceOrganismsController],
  providers: [EvidenceOrganismsService],
  exports: [EvidenceOrganismsService],
})
export class EvidenceOrganismsModule {}
