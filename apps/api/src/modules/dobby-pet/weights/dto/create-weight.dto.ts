import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, Max, Min } from 'class-validator';

import { IsCalendarDate, OptionalText } from '../../lib/input-validators';

export class CreateWeightDto {
  @ApiProperty({ description: 'YYYY-MM-DD' }) @IsCalendarDate() on: string;

  @ApiProperty({ minimum: 0.01, maximum: 200 })
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.01)
  @Max(200)
  kg: number;

  @ApiPropertyOptional({ nullable: true }) @OptionalText(2000) note?: string | null;
}
