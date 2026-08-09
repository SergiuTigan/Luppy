import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { toPersonSummary } from '../lib/person-summary.dto';
import { MedicationResponseDto } from './dto';

@Injectable()
export class MedicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<MedicationResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.medication.findMany({
      where: { animalId },
      include: { recordedBy: { select: { id: true, name: true, role: true } } },
      orderBy: { startedOn: 'desc' },
    });

    return rows.map(
      (m) =>
        new MedicationResponseDto({
          id: m.id,
          animalId: m.animalId,
          name: m.name,
          activeIngredient: m.activeIngredient,
          dose: m.dose,
          startedOn: m.startedOn,
          reviewOn: m.reviewOn,
          nextDue: m.nextDue,
          status: m.status,
          provenance: m.provenance,
          recordedBy: toPersonSummary(m.recordedBy),
          conditionId: m.conditionId,
        }),
    );
  }
}
