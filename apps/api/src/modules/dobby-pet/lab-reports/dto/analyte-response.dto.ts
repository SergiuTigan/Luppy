import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** One analyte row, with `valueText`/`refText` computed server-side (see lib/format-range.ts). */
export class AnalyteResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiPropertyOptional({ nullable: true }) value: number | null;
  @ApiProperty() valueText: string;
  @ApiPropertyOptional({ nullable: true }) unit: string | null;
  @ApiPropertyOptional({ nullable: true }) refLow: number | null;
  @ApiPropertyOptional({ nullable: true }) refHigh: number | null;
  @ApiPropertyOptional({ nullable: true }) refText: string | null;
  @ApiProperty() hasRange: boolean;
  @ApiPropertyOptional({ nullable: true }) flag: string | null;

  constructor(partial: AnalyteResponseDto) {
    Object.assign(this, partial);
  }
}
