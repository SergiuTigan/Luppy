import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { BreedingRecordsService } from './breeding-records.service';
import { BreedingRecordResponseDto } from './dto';

@ApiTags('dobby-pet-breeding-records')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class BreedingRecordsController {
  constructor(private readonly breedingRecordsService: BreedingRecordsService) {}

  @Get(':id/breeding-records')
  @CheckPolicies((ability) => ability.can('read', 'BreedingRecord'))
  @ApiOperation({ summary: "List an animal's breeding records" })
  @ApiOkResponse({ type: [BreedingRecordResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BreedingRecordResponseDto[]> {
    return this.breedingRecordsService.findAllForAnimal(user.userId, id);
  }
}
