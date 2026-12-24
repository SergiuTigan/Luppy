import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PersonSummaryDto } from '../../lib/person-summary.dto';

export class ConditionResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() name: string;
  @ApiProperty() diagnosedOn: string;
  @ApiProperty() status: string;
  @ApiProperty() provenance: string;
  @ApiPropertyOptional({ type: PersonSummaryDto, nullable: true })
  recordedBy: PersonSummaryDto | null;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: ConditionResponseDto) {
    Object.assign(this, partial);
  }
}
