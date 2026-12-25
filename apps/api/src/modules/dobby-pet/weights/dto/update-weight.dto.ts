import { PartialType } from '@nestjs/swagger';

import { CreateWeightDto } from './create-weight.dto';

/** Omitted fields stay unchanged; null is only accepted where the field can be cleared. */
export class UpdateWeightDto extends PartialType(CreateWeightDto, { skipNullProperties: false }) {}
