import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { SharingService } from './sharing.service';
import { CreateShareLinkDto, ShareLinkResponseDto } from './dto';

@ApiTags('dobby-pet-sharing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class AnimalShareLinksController {
  constructor(private readonly sharingService: SharingService) {}

  @Get(':id/share-links')
  @CheckPolicies((ability) => ability.can('read', 'ShareLink'))
  @ApiOperation({ summary: "List an animal's share links" })
  @ApiOkResponse({ type: [ShareLinkResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ShareLinkResponseDto[]> {
    return this.sharingService.findAllForAnimal(user.userId, id);
  }

  @Post(':id/share-links')
  @CheckPolicies((ability) => ability.can('create', 'ShareLink'))
  @ApiOperation({ summary: 'Create a new ACTIVE share link for an animal' })
  @ApiCreatedResponse({ type: ShareLinkResponseDto })
  async create(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateShareLinkDto,
  ): Promise<ShareLinkResponseDto> {
    return this.sharingService.create(user.userId, id, dto);
  }
}
