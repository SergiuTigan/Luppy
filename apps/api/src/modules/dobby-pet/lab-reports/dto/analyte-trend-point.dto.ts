import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** One point in an analyte's trend across an animal's lab reports, oldest → newest. */
export class AnalyteTrendPointDto {
  @ApiProperty() reportId: string;
  @ApiProperty() on: string;
  @ApiPropertyOptional({ nullable: true }) value: number | null;
  @ApiProperty() valueText: string;
  @ApiPropertyOptional({ nullable: true }) unit: string | null;
  @ApiPropertyOptional({ nullable: true }) refLow: number | null;
  @ApiPropertyOptional({ nullable: true }) refHigh: number | null;
  @ApiPropertyOptional({ nullable: true }) refText: string | null;
  @ApiPropertyOptional({ nullable: true }) flag: string | null;

  constructor(partial: AnalyteTrendPointDto) {
    Object.assign(this, partial);
  }
}
