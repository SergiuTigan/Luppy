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
import { MedicationsService } from './medications.service';
import { CreateMedicationDto, MedicationResponseDto, UpdateMedicationDto } from './dto';

@ApiTags('dobby-pet-medications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class MedicationsController {
  constructor(private readonly medicationsService: MedicationsService) {}

  @Get(':id/medications')
  @CheckPolicies((ability) => ability.can('read', 'Medication'))
  @ApiOperation({ summary: "List an animal's medications" })
  @ApiOkResponse({ type: [MedicationResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MedicationResponseDto[]> {
    return this.medicationsService.findAllForAnimal(user.userId, id);
  }

  @Post(':id/medications')
  @CheckPolicies((ability) => ability.can('create', 'Medication'))
  @ApiOperation({ summary: 'Add a medication as owner-entered' })
  @ApiCreatedResponse({ type: MedicationResponseDto })
  async create(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateMedicationDto,
  ): Promise<MedicationResponseDto> {
    return this.medicationsService.create(user.userId, id, dto);
  }

  @Patch(':id/medications/:recordId')
  @CheckPolicies((ability) => ability.can('update', 'Medication'))
  @ApiOperation({ summary: 'Update an owner-entered medication' })
  @ApiOkResponse({ type: MedicationResponseDto })
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body() dto: UpdateMedicationDto,
  ): Promise<MedicationResponseDto> {
    return this.medicationsService.update(user.userId, id, recordId, dto);
  }
}
