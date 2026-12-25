import { PartialType } from '@nestjs/swagger';

import { CreateAnimalDto } from './create-animal.dto';

/** Omitted fields stay unchanged; null is only accepted where the field can be cleared. */
export class UpdateAnimalDto extends PartialType(CreateAnimalDto, { skipNullProperties: false }) {}
