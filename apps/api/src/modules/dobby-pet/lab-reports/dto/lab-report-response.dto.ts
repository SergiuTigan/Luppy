import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PersonSummaryDto } from '../../lib/person-summary.dto';

/** Summary shape — no analytes. Used by the list endpoint. */
export class LabReportResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() labId: string;
  @ApiProperty() labName: string;
  @ApiProperty() sampledOn: string;
  @ApiProperty() title: string;
  @ApiPropertyOptional({ type: PersonSummaryDto, nullable: true })
  requestedBy: PersonSummaryDto | null;
  @ApiProperty() provenance: string;
  @ApiPropertyOptional({ nullable: true }) documentId: string | null;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: LabReportResponseDto) {
    Object.assign(this, partial);
  }
}
