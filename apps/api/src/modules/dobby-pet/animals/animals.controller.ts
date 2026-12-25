import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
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
import { AnimalsService } from './animals.service';
import {
  AnimalQueryDto,
  AnimalResponseDto,
  CreateAnimalDto,
  TimelineItemDto,
  UpdateAnimalDto,
} from './dto';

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
      'vaccinations + labReports + weights + medications + conditions + allergies + documents, sorted `on` desc.',
  })
  @ApiOkResponse({ type: [TimelineItemDto] })
  async timeline(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TimelineItemDto[]> {
    return this.animalsService.timeline(user.userId, id);
  }

  @Post()
  @CheckPolicies((ability) => ability.can('create', 'Animal'))
  @ApiOperation({ summary: "Add an animal to the caller's account" })
  @ApiCreatedResponse({ type: AnimalResponseDto })
  async create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateAnimalDto,
  ): Promise<AnimalResponseDto> {
    return this.animalsService.create(user.userId, dto);
  }

  @Patch(':id')
  @CheckPolicies((ability) => ability.can('update', 'Animal'))
  @ApiOperation({ summary: 'Update an animal' })
  @ApiOkResponse({ type: AnimalResponseDto })
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAnimalDto,
  ): Promise<AnimalResponseDto> {
    return this.animalsService.update(user.userId, id, dto);
  }
}
