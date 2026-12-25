import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateShareLinkDto {
  @ApiPropertyOptional({
    description: 'Hours until the link expires. Omit for a link that never expires.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  expiresInHours?: number;

  @ApiPropertyOptional({
    description:
      'Categories granted, e.g. ["allergies","vaccinations","labs","medications","conditions","weights"]',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  scopes?: string[];
}
