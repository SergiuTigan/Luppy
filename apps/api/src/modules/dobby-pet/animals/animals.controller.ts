import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { AnimalsService } from './animals.service';
import { AnimalQueryDto, AnimalResponseDto, TimelineItemDto } from './dto';

@ApiTags('dobby-pet-animals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class AnimalsController {
  constructor(private readonly animalsService: AnimalsService) {}

  @Get()
  @CheckPolicies((ability) => ability.can('read', 'Animal'))
  @ApiOperation({ summary: 'List animals for the current account' })
  @ApiOkResponse({ type: [AnimalResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Query() query: AnimalQueryDto,
  ): Promise<AnimalResponseDto[]> {
    return this.animalsService.findAll(user.userId, !!query.includeArchived);
  }

  @Get(':id')
  @CheckPolicies((ability) => ability.can('read', 'Animal'))
  @ApiOperation({ summary: 'Get one animal' })
  @ApiOkResponse({ type: AnimalResponseDto })
  async findOne(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AnimalResponseDto> {
    return this.animalsService.findOne(user.userId, id);
  }

  @Get(':id/timeline')
  @CheckPolicies((ability) => ability.can('read', 'Animal'))
  @ApiOperation({
    summary: 'Merged clinical timeline',
    description:
      'vaccinations + labReports + weights + medications + conditions + documents, sorted `on` desc.',
  })
  @ApiOkResponse({ type: [TimelineItemDto] })
  async timeline(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TimelineItemDto[]> {
    return this.animalsService.timeline(user.userId, id);
  }
}
