import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { toPersonSummary } from '../lib/person-summary.dto';
import { ConditionResponseDto } from './dto';

@Injectable()
export class ConditionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<ConditionResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.condition.findMany({
      where: { animalId },
      include: { recordedBy: { select: { id: true, name: true, role: true } } },
      orderBy: { diagnosedOn: 'desc' },
    });

    return rows.map(
      (c) =>
        new ConditionResponseDto({
          id: c.id,
          animalId: c.animalId,
          name: c.name,
          diagnosedOn: c.diagnosedOn,
          status: c.status,
          provenance: c.provenance,
          recordedBy: toPersonSummary(c.recordedBy),
          note: c.note,
        }),
    );
  }
}
