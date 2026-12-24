import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { ConditionsService } from './conditions.service';
import { ConditionResponseDto } from './dto';

@ApiTags('dobby-pet-conditions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class ConditionsController {
  constructor(private readonly conditionsService: ConditionsService) {}

  @Get(':id/conditions')
  @CheckPolicies((ability) => ability.can('read', 'Condition'))
  @ApiOperation({ summary: "List an animal's conditions" })
  @ApiOkResponse({ type: [ConditionResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ConditionResponseDto[]> {
    return this.conditionsService.findAllForAnimal(user.userId, id);
  }
}
