import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Sex, Species } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

import { IsCalendarDate, OptionalNotNull, OptionalText, Trim } from '../../lib/input-validators';

export class CreateAnimalDto {
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(80) callName: string;
  @ApiPropertyOptional({ nullable: true }) @OptionalText(120) registeredName?: string | null;
  @ApiProperty({ enum: Species }) @IsEnum(Species) species: Species;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(80) breed: string;
  @ApiProperty({ enum: Sex }) @IsEnum(Sex) sex: Sex;
  @ApiPropertyOptional({ default: false }) @OptionalNotNull() @IsBoolean() neutered?: boolean;

  @ApiProperty({
    description: '"YYYY", "YYYY-MM" or "YYYY-MM-DD"; dobPrecision is derived from the length',
  })
  @IsCalendarDate({ allowPartial: true })
  dobValue: string;

  @ApiPropertyOptional({ default: false }) @OptionalNotNull() @IsBoolean() dobEstimated?: boolean;

  @ApiPropertyOptional({ nullable: true, description: 'Adoption date' })
  @IsOptional()
  @IsCalendarDate()
  adopted?: string | null;

  @ApiPropertyOptional({ nullable: true, description: '9 to 15 letters or digits' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.replace(/[\s-]/g, '') || null : value,
  )
  @IsOptional()
  @Matches(/^[0-9A-Za-z]{9,15}$/, { message: 'microchip trebuie să aibă 9-15 cifre sau litere' })
  microchip?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsCalendarDate()
  chipImplanted?: string | null;

  @ApiPropertyOptional({ nullable: true }) @OptionalText(2000) note?: string | null;
}
