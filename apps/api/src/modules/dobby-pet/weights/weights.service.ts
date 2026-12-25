import { Injectable } from '@nestjs/common';
import { Prisma, Provenance, Weight } from '@prisma/client';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { PersonSummaryDto, toPersonSummary } from '../lib/person-summary.dto';
import { CreateWeightDto, UpdateWeightDto, WeightResponseDto } from './dto';

const RECORDED_BY = { recordedBy: { select: { id: true, name: true, role: true } } } as const;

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
      include: RECORDED_BY,
      orderBy: { on: 'asc' },
    });

    return rows.map((w) => this.toDto(w));
  }

  async create(userId: string, animalId: string, dto: CreateWeightDto): Promise<WeightResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);

    const row = await this.prisma.$transaction(async (tx) => {
      const animal = await this.lockAnimal(tx, animalId);
      const created = await tx.weight.create({
        data: { ...dto, animalId, provenance: Provenance.OWNER, recordedById: person.id },
        include: RECORDED_BY,
      });
      // A backdated entry is history; it must not replace a newer weight.
      if (!animal.currentWeightOn || created.on >= animal.currentWeightOn) {
        await this.syncCurrentWeight(tx, created);
      }
      return created;
    });
    return this.toDto(row);
  }

  async update(
    userId: string,
    animalId: string,
    recordId: string,
    dto: UpdateWeightDto,
  ): Promise<WeightResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);

    const row = await this.prisma.$transaction(async (tx) => {
      const animal = await this.lockAnimal(tx, animalId);
      const existing = await tx.weight.findUnique({ where: { id: recordId } });
      this.access.assertRecordEditable(existing, animalId);

      const updated = await tx.weight.update({
        where: { id: recordId },
        data: { ...dto, recordedById: person.id },
        include: RECORDED_BY,
      });
      const changed = updated.on !== existing.on || updated.kg !== existing.kg;
      const latestOn = animal.currentWeightOn;
      if (changed && (!latestOn || existing.on === latestOn || updated.on >= latestOn)) {
        await this.syncCurrentWeight(tx, updated);
      }
      return updated;
    });
    return this.toDto(row);
  }

  /** Serialises weight writes per animal so concurrent ones can't leave a stale current weight. */
  private async lockAnimal(tx: Prisma.TransactionClient, animalId: string) {
    await tx.$queryRaw`SELECT id FROM "Animal" WHERE id = ${animalId}::uuid FOR UPDATE`;
    return tx.animal.findUniqueOrThrow({
      where: { id: animalId },
      select: { currentWeightOn: true },
    });
  }

  /** Copies the newest weight onto the animal; `touched` wins a same-day tie. */
  private async syncCurrentWeight(tx: Prisma.TransactionClient, touched: Weight): Promise<void> {
    const newer = await tx.weight.findFirst({
      where: { animalId: touched.animalId, on: { gt: touched.on } },
      orderBy: { on: 'desc' },
    });
    const latest = newer ?? touched;
    await tx.animal.update({
      where: { id: touched.animalId },
      data: { currentWeightKg: latest.kg, currentWeightOn: latest.on },
    });
  }

  private toDto(w: Weight & { recordedBy: PersonSummaryDto | null }): WeightResponseDto {
    return new WeightResponseDto({
      id: w.id,
      animalId: w.animalId,
      on: w.on,
      kg: w.kg,
      provenance: w.provenance,
      recordedBy: toPersonSummary(w.recordedBy),
      note: w.note,
    });
  }
}
