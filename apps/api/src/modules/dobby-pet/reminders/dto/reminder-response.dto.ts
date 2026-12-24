import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReminderResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() what: string;
  @ApiProperty({ enum: ['OVERDUE', 'DUE', 'UPCOMING'] }) state: string;
  @ApiProperty() days: number;
  @ApiProperty() dueOn: string;
  @ApiPropertyOptional({ nullable: true }) fromRef: string | null;

  constructor(partial: ReminderResponseDto) {
    Object.assign(this, partial);
  }
}
