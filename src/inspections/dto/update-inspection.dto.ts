import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateInspectionDto } from './create-inspection.dto.js';

export class UpdateInspectionDto extends PartialType(
  OmitType(CreateInspectionDto, ['dispositivoId'] as const),
) {}
