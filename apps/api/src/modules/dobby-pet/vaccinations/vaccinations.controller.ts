import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { VaccinationsService } from './vaccinations.service';
import { VaccinationResponseDto } from './dto';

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
}
