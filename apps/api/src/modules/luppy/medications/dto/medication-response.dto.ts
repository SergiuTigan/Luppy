import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PersonSummaryDto } from '../../lib/person-summary.dto';

export class MedicationResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() name: string;
  @ApiPropertyOptional({ nullable: true }) activeIngredient: string | null;
  @ApiProperty() dose: string;
  @ApiProperty() startedOn: string;
  @ApiPropertyOptional({ nullable: true }) reviewOn: string | null;
  @ApiPropertyOptional({ nullable: true }) nextDue: string | null;
  @ApiProperty() status: string;
  @ApiProperty() provenance: string;
  @ApiPropertyOptional({ type: PersonSummaryDto, nullable: true })
  recordedBy: PersonSummaryDto | null;
  @ApiPropertyOptional({ nullable: true }) conditionId: string | null;

  constructor(partial: MedicationResponseDto) {
    Object.assign(this, partial);
  }
}
