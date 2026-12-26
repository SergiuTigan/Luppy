import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export type ResetTokenProblem = 'invalid' | 'expired' | 'used';

export class ResetStatusDto {
  @ApiProperty({ description: 'Token from the emailed reset link' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  token: string;
}

export class ResetPasswordDto extends ResetStatusDto {
  @ApiProperty({ example: 'N3wP@ssw0rd!', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;
}

export class ResetStatusResponseDto {
  @ApiProperty()
  valid: boolean;

  @ApiPropertyOptional({ enum: ['invalid', 'expired', 'used'] })
  reason?: ResetTokenProblem;
}
