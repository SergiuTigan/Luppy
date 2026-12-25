import { Injectable } from '@nestjs/common';
import { Allergy, Provenance } from '@prisma/client';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { PersonSummaryDto, toPersonSummary } from '../lib/person-summary.dto';
import { AllergyResponseDto, CreateAllergyDto, UpdateAllergyDto } from './dto';

const RECORDED_BY = { recordedBy: { select: { id: true, name: true, role: true } } } as const;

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
      include: RECORDED_BY,
      orderBy: { recordedOn: 'desc' },
    });

    return rows.map((al) => this.toDto(al));
  }

  async create(
    userId: string,
    animalId: string,
    dto: CreateAllergyDto,
  ): Promise<AllergyResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);

    const row = await this.prisma.allergy.create({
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
    dto: UpdateAllergyDto,
  ): Promise<AllergyResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);
    const existing = await this.prisma.allergy.findUnique({ where: { id: recordId } });
    this.access.assertRecordEditable(existing, animalId);

    const row = await this.prisma.allergy.update({
      where: { id: recordId },
      data: {
        ...dto,
        recordedById: person.id,
      },
      include: RECORDED_BY,
    });
    return this.toDto(row);
  }

  private toDto(al: Allergy & { recordedBy: PersonSummaryDto | null }): AllergyResponseDto {
    return new AllergyResponseDto({
      id: al.id,
      animalId: al.animalId,
      substance: al.substance,
      reaction: al.reaction,
      severity: al.severity,
      recordedOn: al.recordedOn,
      provenance: al.provenance,
      recordedBy: toPersonSummary(al.recordedBy),
      showOnEmergencyCard: al.showOnEmergencyCard,
    });
  }
}
