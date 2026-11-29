import { PartialType } from '@nestjs/swagger';
import { CreateInspectionEvidenceDto } from './create-inspection-evidence.dto.js';

export class UpdateInspectionEvidenceDto extends PartialType(CreateInspectionEvidenceDto) {}
