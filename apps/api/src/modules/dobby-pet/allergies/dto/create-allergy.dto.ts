import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { IsCalendarDate, OptionalNotNull, Trim } from '../../lib/input-validators';

export class CreateAllergyDto {
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(120) substance: string;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(500) reaction: string;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(60) severity: string;
  @ApiProperty({ description: 'YYYY-MM-DD' }) @IsCalendarDate() recordedOn: string;

  @ApiPropertyOptional({ default: false })
  @OptionalNotNull()
  @IsBoolean()
  showOnEmergencyCard?: boolean;
}
