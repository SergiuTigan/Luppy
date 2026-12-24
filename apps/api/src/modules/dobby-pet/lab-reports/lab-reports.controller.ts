import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { LabReportsService } from './lab-reports.service';
import { AnalyteTrendPointDto, LabReportDetailResponseDto, LabReportResponseDto } from './dto';

@ApiTags('dobby-pet-lab-reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class LabReportsController {
  constructor(private readonly labReportsService: LabReportsService) {}

  @Get(':id/lab-reports')
  @CheckPolicies((ability) => ability.can('read', 'LabReport'))
  @ApiOperation({ summary: "List an animal's lab reports (summary, no analytes)" })
  @ApiOkResponse({ type: [LabReportResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LabReportResponseDto[]> {
    return this.labReportsService.findAllForAnimal(user.userId, id);
  }

  // Declared before ':reportId' — different path length (3 extra static/param
  // segments), so there is no routing ambiguity either way, but this keeps
  // the more specific route visually first.
  @Get(':id/lab-reports/analytes/:name/trend')
  @CheckPolicies((ability) => ability.can('read', 'LabReport'))
  @ApiOperation({
    summary: "Trend of one analyte across all of an animal's reports, oldest to newest",
  })
  @ApiOkResponse({ type: [AnalyteTrendPointDto] })
  async trend(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('name') name: string,
  ): Promise<AnalyteTrendPointDto[]> {
    return this.labReportsService.trendForAnalyte(user.userId, id, name);
  }

  @Get(':id/lab-reports/:reportId')
  @CheckPolicies((ability) => ability.can('read', 'LabReport'))
  @ApiOperation({ summary: 'One lab report with analytes[]' })
  @ApiOkResponse({ type: LabReportDetailResponseDto })
  async findOne(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('reportId', ParseUUIDPipe) reportId: string,
  ): Promise<LabReportDetailResponseDto> {
    return this.labReportsService.findOne(user.userId, id, reportId);
  }
}
