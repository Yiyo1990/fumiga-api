import { PartialType } from '@nestjs/swagger';
import { CreateEvidenceOrganismDto } from './create-evidence-organism.dto.js';

export class UpdateEvidenceOrganismDto extends PartialType(CreateEvidenceOrganismDto) {}
