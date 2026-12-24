import { ApiProperty } from '@nestjs/swagger';

export class PuppyWeightResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() day: number;
  @ApiProperty() on: string;
  @ApiProperty() g: number;

  constructor(partial: PuppyWeightResponseDto) {
    Object.assign(this, partial);
  }
}
