import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type ShareViewState = 'valid' | 'expired' | 'revoked' | 'not_found';

/**
 * Public payload for `GET /share/:token`. Shape varies by `state` — only
 * `valid` carries `animal`/`scopes`/`excluded`; the others are `{ state }`
 * (or `{ state, id }`) — see docs/API_CONTRACT.md's Navigation Map note.
 */
export class ShareViewResponseDto {
  @ApiProperty({ enum: ['valid', 'expired', 'revoked', 'not_found'] })
  state: ShareViewState;

  @ApiPropertyOptional() id?: string;
  @ApiPropertyOptional({
    description: 'Animal payload scoped to `scopes` — only present when state=valid',
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  animal?: Record<string, any>;
  @ApiPropertyOptional({ type: [String] }) scopes?: string[];
  @ApiPropertyOptional({ type: [String] }) excluded?: string[];

  constructor(partial: ShareViewResponseDto) {
    Object.assign(this, partial);
  }
}
