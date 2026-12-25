import { PartialType } from '@nestjs/swagger';

import { CreateMedicationDto } from './create-medication.dto';

/** Omitted fields stay unchanged; null is only accepted where the field can be cleared. */
export class UpdateMedicationDto extends PartialType(CreateMedicationDto, {
  skipNullProperties: false,
}) {}
