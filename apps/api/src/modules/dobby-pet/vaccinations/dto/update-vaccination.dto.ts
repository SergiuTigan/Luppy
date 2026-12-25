import { PartialType } from '@nestjs/swagger';

import { CreateVaccinationDto } from './create-vaccination.dto';

/** Omitted fields stay unchanged; null is only accepted where the field can be cleared. */
export class UpdateVaccinationDto extends PartialType(CreateVaccinationDto, {
  skipNullProperties: false,
}) {}
