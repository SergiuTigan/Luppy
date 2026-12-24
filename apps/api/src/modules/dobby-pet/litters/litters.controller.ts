import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { LittersService } from './litters.service';
import { LitterDetailResponseDto, LitterResponseDto } from './dto';

@ApiTags('dobby-pet-litters')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/litters')
export class LittersController {
  constructor(private readonly littersService: LittersService) {}

  @Get()
  @CheckPolicies((ability) => ability.can('read', 'Litter'))
  @ApiOperation({ summary: 'List litters for the current account' })
  @ApiOkResponse({ type: [LitterResponseDto] })
  async findAll(@CurrentUser() user: JwtPayload): Promise<LitterResponseDto[]> {
    return this.littersService.findAll(user.userId);
  }

  @Get(':id')
  @CheckPolicies((ability) => ability.can('read', 'Litter'))
  @ApiOperation({ summary: 'One litter with puppies[] (each with weights[]) and corridor' })
  @ApiOkResponse({ type: LitterDetailResponseDto })
  async findOne(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LitterDetailResponseDto> {
    return this.littersService.findOne(user.userId, id);
  }
}
