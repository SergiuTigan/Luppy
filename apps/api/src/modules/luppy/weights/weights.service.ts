import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { toPersonSummary } from '../lib/person-summary.dto';
import { WeightResponseDto } from './dto';

@Injectable()
export class WeightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  /** Oldest → newest, per API_CONTRACT.md. */
  async findAllForAnimal(userId: string, animalId: string): Promise<WeightResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.weight.findMany({
      where: { animalId },
      include: { recordedBy: { select: { id: true, name: true, role: true } } },
      orderBy: { on: 'asc' },
    });

    return rows.map(
      (w) =>
        new WeightResponseDto({
          id: w.id,
          animalId: w.animalId,
          on: w.on,
          kg: w.kg,
          provenance: w.provenance,
          recordedBy: toPersonSummary(w.recordedBy),
          note: w.note,
        }),
    );
  }
}
