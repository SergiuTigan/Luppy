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
import { AllergiesService } from './allergies.service';
import { AllergyResponseDto, CreateAllergyDto, UpdateAllergyDto } from './dto';

@ApiTags('dobby-pet-allergies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class AllergiesController {
  constructor(private readonly allergiesService: AllergiesService) {}

  @Get(':id/allergies')
  @CheckPolicies((ability) => ability.can('read', 'Allergy'))
  @ApiOperation({ summary: "List an animal's allergies" })
  @ApiOkResponse({ type: [AllergyResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AllergyResponseDto[]> {
    return this.allergiesService.findAllForAnimal(user.userId, id);
  }

  @Post(':id/allergies')
  @CheckPolicies((ability) => ability.can('create', 'Allergy'))
  @ApiOperation({ summary: 'Add an allergy as owner-entered' })
  @ApiCreatedResponse({ type: AllergyResponseDto })
  async create(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateAllergyDto,
  ): Promise<AllergyResponseDto> {
    return this.allergiesService.create(user.userId, id, dto);
  }

  @Patch(':id/allergies/:recordId')
  @CheckPolicies((ability) => ability.can('update', 'Allergy'))
  @ApiOperation({ summary: 'Update an owner-entered allergy' })
  @ApiOkResponse({ type: AllergyResponseDto })
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body() dto: UpdateAllergyDto,
  ): Promise<AllergyResponseDto> {
    return this.allergiesService.update(user.userId, id, recordId, dto);
  }
}
