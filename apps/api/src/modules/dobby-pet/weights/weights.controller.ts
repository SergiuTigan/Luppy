import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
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
import { WeightsService } from './weights.service';
import { CreateWeightDto, UpdateWeightDto, WeightResponseDto } from './dto';

@ApiTags('dobby-pet-weights')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class WeightsController {
  constructor(private readonly weightsService: WeightsService) {}

  @Get(':id/weights')
  @CheckPolicies((ability) => ability.can('read', 'Weight'))
  @ApiOperation({ summary: "List an animal's weights, oldest to newest" })
  @ApiOkResponse({ type: [WeightResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<WeightResponseDto[]> {
    return this.weightsService.findAllForAnimal(user.userId, id);
  }

  @Post(':id/weights')
  @CheckPolicies((ability) => ability.can('create', 'Weight'))
  @ApiOperation({ summary: 'Add a weight as owner-entered' })
  @ApiCreatedResponse({ type: WeightResponseDto })
  async create(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateWeightDto,
  ): Promise<WeightResponseDto> {
    return this.weightsService.create(user.userId, id, dto);
  }

  @Patch(':id/weights/:recordId')
  @CheckPolicies((ability) => ability.can('update', 'Weight'))
  @ApiOperation({ summary: 'Update an owner-entered weight' })
  @ApiOkResponse({ type: WeightResponseDto })
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body() dto: UpdateWeightDto,
  ): Promise<WeightResponseDto> {
    return this.weightsService.update(user.userId, id, recordId, dto);
  }
}
