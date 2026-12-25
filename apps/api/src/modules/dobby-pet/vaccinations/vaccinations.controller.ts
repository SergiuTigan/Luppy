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
import { VaccinationsService } from './vaccinations.service';
import { CreateVaccinationDto, UpdateVaccinationDto, VaccinationResponseDto } from './dto';

@ApiTags('dobby-pet-vaccinations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class VaccinationsController {
  constructor(private readonly vaccinationsService: VaccinationsService) {}

  @Get(':id/vaccinations')
  @CheckPolicies((ability) => ability.can('read', 'Vaccination'))
  @ApiOperation({ summary: "List an animal's vaccinations" })
  @ApiOkResponse({ type: [VaccinationResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<VaccinationResponseDto[]> {
    return this.vaccinationsService.findAllForAnimal(user.userId, id);
  }

  @Post(':id/vaccinations')
  @CheckPolicies((ability) => ability.can('create', 'Vaccination'))
  @ApiOperation({ summary: 'Add a vaccination as owner-entered' })
  @ApiCreatedResponse({ type: VaccinationResponseDto })
  async create(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateVaccinationDto,
  ): Promise<VaccinationResponseDto> {
    return this.vaccinationsService.create(user.userId, id, dto);
  }

  @Patch(':id/vaccinations/:recordId')
  @CheckPolicies((ability) => ability.can('update', 'Vaccination'))
  @ApiOperation({ summary: 'Update an owner-entered vaccination' })
  @ApiOkResponse({ type: VaccinationResponseDto })
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body() dto: UpdateVaccinationDto,
  ): Promise<VaccinationResponseDto> {
    return this.vaccinationsService.update(user.userId, id, recordId, dto);
  }
}
