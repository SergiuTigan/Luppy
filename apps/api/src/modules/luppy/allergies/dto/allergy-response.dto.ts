import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PersonSummaryDto } from '../../lib/person-summary.dto';

export class AllergyResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() substance: string;
  @ApiProperty() reaction: string;
  @ApiProperty() severity: string;
  @ApiProperty() recordedOn: string;
  @ApiProperty() provenance: string;
  @ApiPropertyOptional({ type: PersonSummaryDto, nullable: true })
  recordedBy: PersonSummaryDto | null;
  @ApiProperty() showOnEmergencyCard: boolean;

  constructor(partial: AllergyResponseDto) {
    Object.assign(this, partial);
  }
}
