import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReminderResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() what: string;
  @ApiProperty({ enum: ['OVERDUE', 'DUE', 'UPCOMING'] }) state: string;
  @ApiProperty({ description: 'Days late when OVERDUE, days left otherwise (0 = today)' })
  days: number;
  @ApiProperty() dueOn: string;
  @ApiPropertyOptional({ nullable: true, description: 'Source record, when there is one' })
  fromRef: string | null;

  constructor(partial: ReminderResponseDto) {
    Object.assign(this, partial);
  }
}
