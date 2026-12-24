import { ApiProperty } from '@nestjs/swagger';

/** Expected weight-gain corridor for the litter's puppies. */
export class CorridorDto {
  @ApiProperty() lowerAtBirth: number;
  @ApiProperty() lowerPerDay: number;
  @ApiProperty() upperAtBirth: number;
  @ApiProperty() upperPerDay: number;

  constructor(partial: CorridorDto) {
    Object.assign(this, partial);
  }
}
