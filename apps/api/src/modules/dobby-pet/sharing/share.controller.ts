import { Controller, Get, Param, Req, Res, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';

import { JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '../lib/optional-jwt-auth.guard';
import { SharingService } from './sharing.service';
import { ShareViewResponseDto } from './dto';

/**
 * The one public route. No `JwtAuthGuard` — `OptionalJwtAuthGuard` decodes a
 * bearer token if present (to stamp `openedById`) but never rejects the
 * request when it's absent or invalid.
 */
@ApiTags('dobby-pet-sharing')
@UseGuards(OptionalJwtAuthGuard)
@Controller('api/v1/dobby-pet/share')
export class ShareController {
  constructor(private readonly sharingService: SharingService) {}

  @Get(':token')
  @ApiOperation({
    summary: 'Public share-link landing lookup',
    description: 'Returns { state: valid | expired | revoked | not_found }. No auth required.',
  })
  @ApiOkResponse({ type: ShareViewResponseDto })
  async getByToken(
    @Param('token') token: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ShareViewResponseDto> {
    const user = req.user as JwtPayload | null | undefined;
    const result = await this.sharingService.viewByToken(token, user?.userId ?? null);
    if (result.state === 'not_found') {
      res.status(404);
    }
    return result;
  }
}
