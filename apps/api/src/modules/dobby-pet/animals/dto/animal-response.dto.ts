import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AnimalResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() accountId: string;
  @ApiProperty() callName: string;
  @ApiPropertyOptional({ nullable: true }) registeredName: string | null;
  @ApiProperty() species: string;
  @ApiProperty() breed: string;
  @ApiProperty() sex: string;
  @ApiProperty() neutered: boolean;
  @ApiProperty() dobValue: string;
  @ApiProperty() dobPrecision: string;
  @ApiProperty() dobEstimated: boolean;
  @ApiPropertyOptional({ nullable: true }) adopted: string | null;
  @ApiPropertyOptional({ nullable: true }) historyBefore: string | null;
  @ApiPropertyOptional({ nullable: true }) microchip: string | null;
  @ApiPropertyOptional({ nullable: true }) chipImplanted: string | null;
  @ApiPropertyOptional({ nullable: true }) currentWeightKg: number | null;
  @ApiPropertyOptional({ nullable: true }) currentWeightOn: string | null;
  @ApiProperty() status: string;
  @ApiPropertyOptional({ nullable: true }) deceasedOn: string | null;
  @ApiPropertyOptional({ nullable: true }) caesareanCount: number | null;
  @ApiPropertyOptional({ nullable: true }) caesareanLimit: number | null;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: AnimalResponseDto) {
    Object.assign(this, partial);
  }
}
