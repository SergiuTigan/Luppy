import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DocumentResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() animalId: string;
  @ApiProperty() filename: string;
  @ApiProperty() kind: string;
  @ApiProperty() pages: number;
  @ApiProperty() sizeKb: number;
  @ApiProperty() addedOn: string;
  @ApiProperty() extraction: string;
  @ApiProperty() recordsCreated: number;
  @ApiPropertyOptional({ nullable: true }) confidence: string | null;
  @ApiPropertyOptional({ nullable: true }) failureReason: string | null;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  constructor(partial: DocumentResponseDto) {
    Object.assign(this, partial);
  }
}
