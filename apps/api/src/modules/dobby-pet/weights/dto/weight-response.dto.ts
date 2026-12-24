import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PersonSummaryDto } from '../../lib/person-summary.dto';

export class WeightResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() on: string;
  @ApiProperty() kg: number;
  @ApiProperty() provenance: string;
  @ApiPropertyOptional({ type: PersonSummaryDto, nullable: true })
  recordedBy: PersonSummaryDto | null;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: WeightResponseDto) {
    Object.assign(this, partial);
  }
}
