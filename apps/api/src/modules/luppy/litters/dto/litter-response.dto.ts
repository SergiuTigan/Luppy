import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CorridorDto } from './corridor.dto';

export class LitterResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() accountId: string;
  @ApiProperty() damId: string;
  @ApiProperty() sireId: string;
  @ApiProperty() whelpedOn: string;
  @ApiProperty() delivery: string;
  @ApiProperty() liveBorn: number;
  @ApiProperty() stillborn: number;
  @ApiProperty() weighingSchedule: string;
  @ApiProperty({ type: CorridorDto }) corridor: CorridorDto;
  @ApiProperty() puppyCount: number;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: LitterResponseDto) {
    Object.assign(this, partial);
  }
}
