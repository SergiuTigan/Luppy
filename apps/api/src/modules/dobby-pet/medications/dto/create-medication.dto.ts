import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MedicationStatus } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { IsCalendarDate, OptionalNotNull, OptionalText, Trim } from '../../lib/input-validators';

export class CreateMedicationDto {
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @ApiPropertyOptional({ nullable: true }) @OptionalText(120) activeIngredient?: string | null;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(300) dose: string;
  @ApiProperty({ description: 'YYYY-MM-DD' }) @IsCalendarDate() startedOn: string;

  @ApiPropertyOptional({ nullable: true, description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsCalendarDate({ allowFuture: true })
  reviewOn?: string | null;

  @ApiPropertyOptional({ nullable: true, description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsCalendarDate({ allowFuture: true })
  nextDue?: string | null;

  @ApiPropertyOptional({ enum: MedicationStatus, default: MedicationStatus.ACTIVE })
  @OptionalNotNull()
  @IsEnum(MedicationStatus)
  status?: MedicationStatus;
}
