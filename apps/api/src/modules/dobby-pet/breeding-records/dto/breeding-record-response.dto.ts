import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PersonSummaryDto } from '../../lib/person-summary.dto';

export class BreedingRecordResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() on: string;
  @ApiProperty() event: string;
  @ApiProperty() detail: string;
  @ApiProperty() provenance: string;
  @ApiPropertyOptional({ type: PersonSummaryDto, nullable: true })
  recordedBy: PersonSummaryDto | null;
  @ApiProperty() caesarean: boolean;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: BreedingRecordResponseDto) {
    Object.assign(this, partial);
  }
}
