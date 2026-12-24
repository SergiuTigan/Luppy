import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PersonSummaryDto } from '../../lib/person-summary.dto';

export class VaccinationResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty({ type: [String] }) disease: string[];
  @ApiProperty() product: string;
  @ApiProperty() manufacturer: string;
  @ApiProperty() batch: string;
  @ApiProperty() expiry: string;
  @ApiProperty() givenOn: string;
  @ApiProperty() datePrecision: string;
  @ApiPropertyOptional({ nullable: true }) site: string | null;
  @ApiPropertyOptional({ nullable: true }) courseRole: string | null;
  @ApiPropertyOptional({ nullable: true }) validUntil: string | null;
  @ApiProperty() provenance: string;
  @ApiPropertyOptional({ type: PersonSummaryDto, nullable: true })
  recordedBy: PersonSummaryDto | null;
  @ApiPropertyOptional({ nullable: true }) clinicId: string | null;
  @ApiPropertyOptional({ nullable: true }) flag: string | null;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: VaccinationResponseDto) {
    Object.assign(this, partial);
  }
}
