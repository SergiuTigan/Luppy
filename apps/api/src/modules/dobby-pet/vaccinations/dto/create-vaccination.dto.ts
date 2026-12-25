import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { IsCalendarDate, OptionalText, Trim } from '../../lib/input-validators';

/**
 * manufacturer/batch/expiry are optional because an owner may not have the
 * vial label; the columns are non-null, so a missing value is stored as ''.
 */
export class CreateVaccinationDto {
  @ApiProperty({ type: [String], description: 'e.g. ["rabies"]' })
  @Transform(({ value }) =>
    Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? v.trim() : v)) : value,
  )
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(60, { each: true })
  disease: string[];

  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(120) product: string;
  @ApiPropertyOptional({ nullable: true }) @OptionalText(120) manufacturer?: string | null;
  @ApiPropertyOptional({ nullable: true }) @OptionalText(60) batch?: string | null;

  @ApiPropertyOptional({ nullable: true, description: 'Vial expiry, "YYYY-MM" or "YYYY-MM-DD"' })
  @IsOptional()
  @IsCalendarDate({ allowPartial: true, allowFuture: true })
  expiry?: string | null;

  @ApiProperty({
    description: '"YYYY", "YYYY-MM" or "YYYY-MM-DD"; datePrecision is derived from the length',
  })
  @IsCalendarDate({ allowPartial: true })
  givenOn: string;

  @ApiPropertyOptional({ nullable: true }) @OptionalText(120) site?: string | null;
  @ApiPropertyOptional({ nullable: true }) @OptionalText(120) courseRole?: string | null;

  @ApiPropertyOptional({ nullable: true, description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsCalendarDate({ allowFuture: true })
  validUntil?: string | null;

  @ApiPropertyOptional({ nullable: true }) @OptionalText(2000) note?: string | null;
}
