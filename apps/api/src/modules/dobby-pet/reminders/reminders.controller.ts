import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { RemindersService } from './reminders.service';
import { ReminderResponseDto } from './dto';

@ApiTags('dobby-pet-reminders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/reminders')
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Get()
  @CheckPolicies((ability) => ability.can('read', 'Reminder'))
  @ApiOperation({
    summary: 'Account-wide reminders',
    description:
      'All living animals. Computed on read from vaccinations, medications and stored reminders; sorted state (overdue→due→upcoming) then days.',
  })
  @ApiOkResponse({ type: [ReminderResponseDto] })
  async findAll(@CurrentUser() user: JwtPayload): Promise<ReminderResponseDto[]> {
    return this.remindersService.findAll(user.userId);
  }
}
