import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { toPersonSummary } from '../lib/person-summary.dto';
import { BreedingRecordResponseDto } from './dto';

@Injectable()
export class BreedingRecordsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<BreedingRecordResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.breedingRecord.findMany({
      where: { animalId },
      include: { recordedBy: { select: { id: true, name: true, role: true } } },
      orderBy: { on: 'desc' },
    });

    return rows.map(
      (br) =>
        new BreedingRecordResponseDto({
          id: br.id,
          animalId: br.animalId,
          on: br.on,
          event: br.event,
          detail: br.detail,
          provenance: br.provenance,
          recordedBy: toPersonSummary(br.recordedBy),
          caesarean: br.caesarean,
          note: br.note,
        }),
    );
  }
}
