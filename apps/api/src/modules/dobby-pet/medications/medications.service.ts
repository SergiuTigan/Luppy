import { Injectable } from '@nestjs/common';
import { Medication, Provenance } from '@prisma/client';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { PersonSummaryDto, toPersonSummary } from '../lib/person-summary.dto';
import { CreateMedicationDto, MedicationResponseDto, UpdateMedicationDto } from './dto';

const RECORDED_BY = { recordedBy: { select: { id: true, name: true, role: true } } } as const;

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
      include: RECORDED_BY,
      orderBy: { startedOn: 'desc' },
    });

    return rows.map((m) => this.toDto(m));
  }

  async create(
    userId: string,
    animalId: string,
    dto: CreateMedicationDto,
  ): Promise<MedicationResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);

    const row = await this.prisma.medication.create({
      data: {
        ...dto,
        animalId,
        provenance: Provenance.OWNER,
        recordedById: person.id,
      },
      include: RECORDED_BY,
    });
    return this.toDto(row);
  }

  async update(
    userId: string,
    animalId: string,
    recordId: string,
    dto: UpdateMedicationDto,
  ): Promise<MedicationResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);
    const existing = await this.prisma.medication.findUnique({ where: { id: recordId } });
    this.access.assertRecordEditable(existing, animalId);

    const row = await this.prisma.medication.update({
      where: { id: recordId },
      data: {
        ...dto,
        recordedById: person.id,
      },
      include: RECORDED_BY,
    });
    return this.toDto(row);
  }

  private toDto(m: Medication & { recordedBy: PersonSummaryDto | null }): MedicationResponseDto {
    return new MedicationResponseDto({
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
    });
  }
}
