import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PersonSummaryDto } from '../../lib/person-summary.dto';

export class ShareLinkResponseDto {
  @ApiProperty() id: string;
  @ApiPropertyOptional({ nullable: true }) animalId: string | null;
  @ApiProperty({ type: PersonSummaryDto }) createdBy: PersonSummaryDto;
  @ApiProperty() createdAt: string;
  @ApiPropertyOptional({ nullable: true }) expiresAt: string | null;
  @ApiProperty() status: string;
  @ApiPropertyOptional({ type: PersonSummaryDto, nullable: true })
  openedBy: PersonSummaryDto | null;
  @ApiPropertyOptional({ nullable: true }) openedAt: string | null;
  @ApiProperty({ type: [String] }) scopes: string[];
  @ApiProperty({ type: [String] }) excluded: string[];
  @ApiPropertyOptional({ nullable: true }) grantedToClinicId: string | null;
  @ApiPropertyOptional({ nullable: true }) kind: string | null;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: ShareLinkResponseDto) {
    Object.assign(this, partial);
  }
}
