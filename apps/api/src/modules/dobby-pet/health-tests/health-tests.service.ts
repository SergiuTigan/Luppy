import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { HealthTestResponseDto } from './dto';

@Injectable()
export class HealthTestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<HealthTestResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.healthTest.findMany({
      where: { animalId },
      orderBy: { on: 'desc' },
    });

    return rows.map(
      (ht) =>
        new HealthTestResponseDto({
          id: ht.id,
          animalId: ht.animalId,
          test: ht.test,
          result: ht.result,
          on: ht.on,
          body: ht.body,
          note: ht.note,
        }),
    );
  }
}
