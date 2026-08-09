import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class HealthTestResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() test: string;
  @ApiProperty() result: string;
  @ApiProperty() on: string;
  @ApiProperty() body: string;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: HealthTestResponseDto) {
    Object.assign(this, partial);
  }
}
