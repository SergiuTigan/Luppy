import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { JwtPayload } from '@/modules/auth/decorators/current-user.decorator';

/**
 * Like `JwtAuthGuard`, but never rejects the request. Used on the one public
 * route (`GET /share/:token`): if a bearer token is present and valid,
 * `request.user` is populated (so the handler can stamp `openedById`); if
 * absent or invalid, `request.user` is `null` and the request proceeds
 * anonymously instead of 401ing.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = JwtPayload>(_err: unknown, user: TUser | false): TUser | null {
    return user || null;
  }
}
