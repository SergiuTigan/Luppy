import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { WeightsService } from './weights.service';
import { WeightResponseDto } from './dto';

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
}
