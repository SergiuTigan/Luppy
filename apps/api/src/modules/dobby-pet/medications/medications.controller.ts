import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { MedicationsService } from './medications.service';
import { MedicationResponseDto } from './dto';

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
}
