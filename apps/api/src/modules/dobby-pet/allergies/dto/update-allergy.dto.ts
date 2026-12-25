import { PartialType } from '@nestjs/swagger';

import { CreateAllergyDto } from './create-allergy.dto';

/** Omitted fields stay unchanged; null is only accepted where the field can be cleared. */
export class UpdateAllergyDto extends PartialType(CreateAllergyDto, {
  skipNullProperties: false,
}) {}
