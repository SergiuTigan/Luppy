import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PuppyWeightResponseDto } from './puppy-weight-response.dto';

export class PuppyResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() litterId: string;
  @ApiProperty() letter: string;
  @ApiProperty() collar: string;
  @ApiProperty() collarEn: string;
  @ApiProperty() collarHex: string;
  @ApiProperty() sex: string;
  @ApiProperty() birthG: number;
  @ApiPropertyOptional({ nullable: true }) microchip: string | null;
  @ApiPropertyOptional({ nullable: true }) chipNote: string | null;
  @ApiProperty() flagged: boolean;
  @ApiProperty() status: string;
  @ApiProperty({ type: [PuppyWeightResponseDto] }) weights: PuppyWeightResponseDto[];

  constructor(partial: PuppyResponseDto) {
    Object.assign(this, partial);
  }
}
