import { ApiProperty } from '@nestjs/swagger';

export type TimelineKind =
  'vaccination' | 'labReport' | 'weight' | 'medication' | 'condition' | 'allergy' | 'document';

/** One merged, `on`-sorted timeline entry. `...ref` carries the full record. */
export class TimelineItemDto {
  @ApiProperty({
    enum: ['vaccination', 'labReport', 'weight', 'medication', 'condition', 'allergy', 'document'],
  })
  kind: TimelineKind;

  @ApiProperty({ description: 'ISO date/datetime this entry is anchored on' })
  on: string;

  constructor(kind: TimelineKind, on: string, ref: Record<string, unknown>) {
    // Spread the record first, then set the discriminator/anchor last —
    // Document has its own `kind` field ("PDF"/"photograph") that would
    // otherwise clobber the timeline's `kind` discriminator.
    Object.assign(this, ref);
    this.kind = kind;
    this.on = on;
  }
}
