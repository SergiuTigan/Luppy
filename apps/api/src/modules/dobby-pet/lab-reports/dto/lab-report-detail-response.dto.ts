import { ApiProperty } from '@nestjs/swagger';

import { LabReportResponseDto } from './lab-report-response.dto';
import { AnalyteResponseDto } from './analyte-response.dto';

export class LabReportDetailResponseDto extends LabReportResponseDto {
  @ApiProperty({ type: [AnalyteResponseDto] }) analytes: AnalyteResponseDto[];

  constructor(partial: LabReportDetailResponseDto) {
    super(partial);
    this.analytes = partial.analytes;
  }
}
