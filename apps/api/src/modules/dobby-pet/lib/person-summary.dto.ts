import { ApiProperty } from '@nestjs/swagger';

/** Minimal person reference attached to clinical records ("recorded by X"). */
export class PersonSummaryDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() role: string;

  constructor(partial: PersonSummaryDto) {
    Object.assign(this, partial);
  }
}

export type PersonLike = { id: string; name: string; role: string } | null | undefined;

export function toPersonSummary(person: PersonLike): PersonSummaryDto | null {
  if (!person) return null;
  return new PersonSummaryDto({ id: person.id, name: person.name, role: person.role });
}
