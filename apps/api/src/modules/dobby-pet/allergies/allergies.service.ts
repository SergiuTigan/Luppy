import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { toPersonSummary } from '../lib/person-summary.dto';
import { AllergyResponseDto } from './dto';

@Injectable()
export class AllergiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<AllergyResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.allergy.findMany({
      where: { animalId },
      include: { recordedBy: { select: { id: true, name: true, role: true } } },
      orderBy: { recordedOn: 'desc' },
    });

    return rows.map(
      (al) =>
        new AllergyResponseDto({
          id: al.id,
          animalId: al.animalId,
          substance: al.substance,
          reaction: al.reaction,
          severity: al.severity,
          recordedOn: al.recordedOn,
          provenance: al.provenance,
          recordedBy: toPersonSummary(al.recordedBy),
          showOnEmergencyCard: al.showOnEmergencyCard,
        }),
    );
  }
}
