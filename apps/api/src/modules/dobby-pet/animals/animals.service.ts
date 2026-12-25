import { Injectable } from '@nestjs/common';
import { Animal } from '@prisma/client';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { precisionOf } from '../lib/date-precision';
import { AnimalResponseDto, CreateAnimalDto, TimelineItemDto, UpdateAnimalDto } from './dto';

@Injectable()
export class AnimalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAll(userId: string, includeArchived: boolean): Promise<AnimalResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    const animals = await this.prisma.animal.findMany({
      where: {
        accountId: { in: accountIds },
        ...(includeArchived ? {} : { status: 'ACTIVE' }),
      },
      orderBy: { callName: 'asc' },
    });
    return animals.map((a) => this.toDto(a));
  }

  async findOne(userId: string, animalId: string): Promise<AnimalResponseDto> {
    const { accountIds } = await this.access.resolve(userId);
    const animal = await this.access.assertAnimalAccess(animalId, accountIds);
    return this.toDto(animal);
  }

  async create(userId: string, dto: CreateAnimalDto): Promise<AnimalResponseDto> {
    const person = await this.access.getPersonForUser(userId);
    const accountId = await this.access.getOwnAccountId(person.id);
    const animal = await this.prisma.animal.create({
      data: { ...dto, accountId, dobPrecision: precisionOf(dto.dobValue) },
    });
    return this.toDto(animal);
  }

  async update(userId: string, animalId: string, dto: UpdateAnimalDto): Promise<AnimalResponseDto> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);
    const animal = await this.prisma.animal.update({
      where: { id: animalId },
      data: {
        ...dto,
        ...(dto.dobValue ? { dobPrecision: precisionOf(dto.dobValue) } : {}),
      },
    });
    return this.toDto(animal);
  }

  /**
   * Merged, `on`-sorted-desc feed of vaccinations + labReports + weights +
   * medications + conditions + allergies + documents for one animal.
   */
  async timeline(userId: string, animalId: string): Promise<TimelineItemDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const [vaccinations, labReports, weights, medications, conditions, allergies, documents] =
      await Promise.all([
        this.prisma.vaccination.findMany({ where: { animalId } }),
        this.prisma.labReport.findMany({ where: { animalId } }),
        this.prisma.weight.findMany({ where: { animalId } }),
        this.prisma.medication.findMany({ where: { animalId } }),
        this.prisma.condition.findMany({ where: { animalId } }),
        this.prisma.allergy.findMany({ where: { animalId } }),
        this.prisma.document.findMany({ where: { animalId } }),
      ]);

    const items: TimelineItemDto[] = [
      ...vaccinations.map((v) => new TimelineItemDto('vaccination', v.givenOn, v)),
      ...labReports.map((lr) => new TimelineItemDto('labReport', lr.sampledOn, lr)),
      ...weights.map((w) => new TimelineItemDto('weight', w.on, w)),
      ...medications.map((m) => new TimelineItemDto('medication', m.startedOn, m)),
      ...conditions.map((c) => new TimelineItemDto('condition', c.diagnosedOn, c)),
      ...allergies.map((al) => new TimelineItemDto('allergy', al.recordedOn, al)),
      ...documents.map((d) => new TimelineItemDto('document', d.addedOn, d)),
    ];

    items.sort((a, b) => b.on.localeCompare(a.on));
    return items;
  }

  private toDto(a: Animal): AnimalResponseDto {
    return new AnimalResponseDto({
      id: a.id,
      accountId: a.accountId,
      callName: a.callName,
      registeredName: a.registeredName,
      species: a.species,
      breed: a.breed,
      sex: a.sex,
      neutered: a.neutered,
      dobValue: a.dobValue,
      dobPrecision: a.dobPrecision,
      dobEstimated: a.dobEstimated,
      adopted: a.adopted,
      historyBefore: a.historyBefore,
      microchip: a.microchip,
      chipImplanted: a.chipImplanted,
      currentWeightKg: a.currentWeightKg,
      currentWeightOn: a.currentWeightOn,
      status: a.status,
      deceasedOn: a.deceasedOn,
      caesareanCount: a.caesareanCount,
      caesareanLimit: a.caesareanLimit,
      note: a.note,
    });
  }
}
