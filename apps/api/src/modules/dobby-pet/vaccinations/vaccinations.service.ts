import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { toPersonSummary } from '../lib/person-summary.dto';
import { VaccinationResponseDto } from './dto';

@Injectable()
export class VaccinationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<VaccinationResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.vaccination.findMany({
      where: { animalId },
      include: { recordedBy: { select: { id: true, name: true, role: true } } },
      orderBy: { givenOn: 'desc' },
    });

    return rows.map(
      (v) =>
        new VaccinationResponseDto({
          id: v.id,
          animalId: v.animalId,
          disease: v.disease,
          product: v.product,
          manufacturer: v.manufacturer,
          batch: v.batch,
          expiry: v.expiry,
          givenOn: v.givenOn,
          datePrecision: v.datePrecision,
          site: v.site,
          courseRole: v.courseRole,
          validUntil: v.validUntil,
          provenance: v.provenance,
          recordedBy: toPersonSummary(v.recordedBy),
          clinicId: v.clinicId,
          flag: v.flag,
          note: v.note,
        }),
    );
  }
}
