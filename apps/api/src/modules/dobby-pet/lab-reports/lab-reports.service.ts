import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { toPersonSummary } from '../lib/person-summary.dto';
import { formatRange, formatValue } from '../lib/format-range';
import {
  AnalyteResponseDto,
  AnalyteTrendPointDto,
  LabReportDetailResponseDto,
  LabReportResponseDto,
} from './dto';

@Injectable()
export class LabReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<LabReportResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.labReport.findMany({
      where: { animalId },
      include: {
        lab: { select: { name: true } },
        requestedBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { sampledOn: 'desc' },
    });

    return rows.map((lr) => this.toSummaryDto(lr));
  }

  async findOne(
    userId: string,
    animalId: string,
    reportId: string,
  ): Promise<LabReportDetailResponseDto> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const report = await this.prisma.labReport.findUnique({
      where: { id: reportId },
      include: {
        lab: { select: { name: true } },
        requestedBy: { select: { id: true, name: true, role: true } },
        analytes: true,
      },
    });

    if (!report || report.animalId !== animalId) {
      throw new NotFoundException('Lab report not found');
    }

    return new LabReportDetailResponseDto({
      ...this.toSummaryDto(report),
      analytes: report.analytes.map(
        (a) =>
          new AnalyteResponseDto({
            id: a.id,
            name: a.name,
            value: a.value,
            valueText: formatValue(a.value),
            unit: a.unit,
            refLow: a.refLow,
            refHigh: a.refHigh,
            refText: a.hasRange ? formatRange(a.refLow, a.refHigh) : null,
            hasRange: a.hasRange,
            flag: a.flag,
          }),
      ),
    });
  }

  /** All values of one analyte across the animal's reports, oldest → newest. */
  async trendForAnalyte(
    userId: string,
    animalId: string,
    analyteName: string,
  ): Promise<AnalyteTrendPointDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const analytes = await this.prisma.labAnalyte.findMany({
      where: { name: analyteName, report: { animalId } },
      include: { report: { select: { id: true, sampledOn: true } } },
    });

    return analytes
      .map(
        (a) =>
          new AnalyteTrendPointDto({
            reportId: a.report.id,
            on: a.report.sampledOn,
            value: a.value,
            valueText: formatValue(a.value),
            unit: a.unit,
            refLow: a.refLow,
            refHigh: a.refHigh,
            refText: a.hasRange ? formatRange(a.refLow, a.refHigh) : null,
            flag: a.flag,
          }),
      )
      .sort((a, b) => a.on.localeCompare(b.on));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private toSummaryDto(lr: any): LabReportResponseDto {
    return new LabReportResponseDto({
      id: lr.id,
      animalId: lr.animalId,
      labId: lr.labId,
      labName: lr.lab.name,
      sampledOn: lr.sampledOn,
      title: lr.title,
      requestedBy: toPersonSummary(lr.requestedBy),
      provenance: lr.provenance,
      documentId: lr.documentId,
      note: lr.note,
    });
  }
}
