import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { HealthTestsService } from './health-tests.service';
import { HealthTestResponseDto } from './dto';

@ApiTags('dobby-pet-health-tests')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class HealthTestsController {
  constructor(private readonly healthTestsService: HealthTestsService) {}

  @Get(':id/health-tests')
  @CheckPolicies((ability) => ability.can('read', 'HealthTest'))
  @ApiOperation({ summary: "List an animal's health tests" })
  @ApiOkResponse({ type: [HealthTestResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<HealthTestResponseDto[]> {
    return this.healthTestsService.findAllForAnimal(user.userId, id);
  }
}
