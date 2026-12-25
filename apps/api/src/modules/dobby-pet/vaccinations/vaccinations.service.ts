import { Injectable } from '@nestjs/common';
import { Provenance, Vaccination } from '@prisma/client';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { precisionOf } from '../lib/date-precision';
import { PersonSummaryDto, toPersonSummary } from '../lib/person-summary.dto';
import { CreateVaccinationDto, UpdateVaccinationDto, VaccinationResponseDto } from './dto';

const RECORDED_BY = { recordedBy: { select: { id: true, name: true, role: true } } } as const;

@Injectable()
export class VaccinationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<VaccinationResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.vaccination.findMany({
      where: { animalId },
      include: RECORDED_BY,
      orderBy: { givenOn: 'desc' },
    });

    return rows.map((v) => this.toDto(v));
  }

  async create(
    userId: string,
    animalId: string,
    dto: CreateVaccinationDto,
  ): Promise<VaccinationResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);

    const row = await this.prisma.vaccination.create({
      data: {
        ...dto,
        manufacturer: dto.manufacturer ?? '',
        batch: dto.batch ?? '',
        expiry: dto.expiry ?? '',
        datePrecision: precisionOf(dto.givenOn),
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
    dto: UpdateVaccinationDto,
  ): Promise<VaccinationResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalWritable(animalId, accountIds);
    const existing = await this.prisma.vaccination.findUnique({ where: { id: recordId } });
    this.access.assertRecordEditable(existing, animalId);

    const row = await this.prisma.vaccination.update({
      where: { id: recordId },
      data: {
        ...dto,
        // null clears these, but the columns are non-null.
        manufacturer: dto.manufacturer === null ? '' : dto.manufacturer,
        batch: dto.batch === null ? '' : dto.batch,
        expiry: dto.expiry === null ? '' : dto.expiry,
        ...(dto.givenOn ? { datePrecision: precisionOf(dto.givenOn) } : {}),
        recordedById: person.id,
      },
      include: RECORDED_BY,
    });
    return this.toDto(row);
  }

  private toDto(v: Vaccination & { recordedBy: PersonSummaryDto | null }): VaccinationResponseDto {
    return new VaccinationResponseDto({
      id: v.id,
      animalId: v.animalId,
      disease: v.disease,
      product: v.product,
      manufacturer: v.manufacturer,
      batch: v.batch,
      expiry: v.expiry,
      givenOn: v.givenOn,
      datePrecision: v.datePrecision,
      site: v.site,
      courseRole: v.courseRole,
      validUntil: v.validUntil,
      provenance: v.provenance,
      recordedBy: toPersonSummary(v.recordedBy),
      clinicId: v.clinicId,
      flag: v.flag,
      note: v.note,
    });
  }
}
