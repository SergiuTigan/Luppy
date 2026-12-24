import { Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { SharingService } from './sharing.service';
import { ShareLinkResponseDto } from './dto';

@ApiTags('dobby-pet-sharing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/share-links')
export class ShareLinksController {
  constructor(private readonly sharingService: SharingService) {}

  @Post(':linkId/revoke')
  @HttpCode(HttpStatus.OK)
  @CheckPolicies((ability) => ability.can('update', 'ShareLink'))
  @ApiOperation({ summary: 'Revoke a share link (sets status REVOKED)' })
  @ApiOkResponse({ type: ShareLinkResponseDto })
  async revoke(
    @CurrentUser() user: JwtPayload,
    @Param('linkId', ParseUUIDPipe) linkId: string,
  ): Promise<ShareLinkResponseDto> {
    return this.sharingService.revoke(user.userId, linkId);
  }
}
