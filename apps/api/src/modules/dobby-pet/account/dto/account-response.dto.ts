import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class AccountMemberDto {
  @ApiProperty() personId: string;
  @ApiProperty() name: string;
  @ApiProperty() role: string;
  @ApiPropertyOptional({ nullable: true }) email: string | null;
  @ApiPropertyOptional({ nullable: true }) phone: string | null;

  constructor(partial: AccountMemberDto) {
    Object.assign(this, partial);
  }
}

class AccountAnimalSummaryDto {
  @ApiProperty() id: string;
  @ApiProperty() callName: string;
  @ApiProperty() species: string;
  @ApiProperty() breed: string;
  @ApiProperty() sex: string;
  @ApiProperty() status: string;
  @ApiPropertyOptional({ nullable: true }) currentWeightKg: number | null;

  constructor(partial: AccountAnimalSummaryDto) {
    Object.assign(this, partial);
  }
}

export class AccountResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() kind: string;
  @ApiProperty() holderId: string;
  @ApiPropertyOptional({ nullable: true }) kennelName: string | null;
  @ApiPropertyOptional({ nullable: true }) kennelPrefix: string | null;
  @ApiPropertyOptional({ nullable: true }) createdAt: Date | null;
  @ApiPropertyOptional({ nullable: true }) note: string | null;

  @ApiProperty({ type: [AccountMemberDto] }) members: AccountMemberDto[];
  @ApiProperty({ type: [AccountAnimalSummaryDto] }) animals: AccountAnimalSummaryDto[];
  @ApiProperty({ type: [AccountAnimalSummaryDto] }) archivedAnimals: AccountAnimalSummaryDto[];

  constructor(partial: AccountResponseDto) {
    Object.assign(this, partial);
  }
}

export { AccountMemberDto, AccountAnimalSummaryDto };
