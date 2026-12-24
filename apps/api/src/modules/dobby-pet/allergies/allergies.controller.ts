import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { AllergiesService } from './allergies.service';
import { AllergyResponseDto } from './dto';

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
}
