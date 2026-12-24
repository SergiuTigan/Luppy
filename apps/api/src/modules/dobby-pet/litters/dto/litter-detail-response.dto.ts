import { ApiProperty } from '@nestjs/swagger';

import { LitterResponseDto } from './litter-response.dto';
import { PuppyResponseDto } from './puppy-response.dto';

export class LitterDetailResponseDto extends LitterResponseDto {
  @ApiProperty({ type: [PuppyResponseDto] }) puppies: PuppyResponseDto[];

  constructor(partial: LitterDetailResponseDto) {
    super(partial);
    this.puppies = partial.puppies;
  }
}
