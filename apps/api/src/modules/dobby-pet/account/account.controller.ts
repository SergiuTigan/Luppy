import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { AccountService } from './account.service';
import { AccountResponseDto } from './dto';

@ApiTags('dobby-pet-account')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get('me')
  @CheckPolicies((ability) => ability.can('read', 'Account'))
  @ApiOperation({
    summary: 'Get the current account',
    description:
      'Account + members + animals (ACTIVE) + archivedAnimals (DECEASED) for the authenticated user.',
  })
  @ApiOkResponse({ type: AccountResponseDto })
  async me(@CurrentUser() user: JwtPayload): Promise<AccountResponseDto> {
    return this.accountService.getMyAccount(user.userId);
  }
}
