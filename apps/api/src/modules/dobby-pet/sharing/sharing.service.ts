import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { PersonSummaryDto, toPersonSummary } from '../lib/person-summary.dto';
import { formatRange, formatValue } from '../lib/format-range';
import { CreateShareLinkDto, ShareLinkResponseDto, ShareViewResponseDto } from './dto';

/** Categories an owner can tick; any left out is reported to the vet as withheld. */
const SHAREABLE_SCOPES = [
  'allergies',
  'vaccinations',
  'labs',
  'medications',
  'conditions',
  'weights',
];

@Injectable()
export class SharingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAllForAnimal(userId: string, animalId: string): Promise<ShareLinkResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.shareLink.findMany({
      where: { animalId },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
        openedBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((sl) => this.toDto(sl));
  }

  async create(
    userId: string,
    animalId: string,
    dto: CreateShareLinkDto,
  ): Promise<ShareLinkResponseDto> {
    const { person, accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const now = new Date();
    const expiresAt = dto.expiresInHours
      ? new Date(now.getTime() + dto.expiresInHours * 60 * 60 * 1000).toISOString()
      : null;

    const created = await this.prisma.shareLink.create({
      data: {
        animalId,
        createdById: person.id,
        createdAt: now.toISOString(),
        expiresAt,
        status: 'ACTIVE',
        scopes: dto.scopes ?? [],
        excluded: [],
      },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
        openedBy: { select: { id: true, name: true, role: true } },
      },
    });

    return this.toDto(created);
  }

  async revoke(userId: string, linkId: string): Promise<ShareLinkResponseDto> {
    const { accountIds } = await this.access.resolve(userId);

    const link = await this.prisma.shareLink.findUnique({ where: { id: linkId } });
    if (!link || !link.animalId) {
      throw new NotFoundException('Share link not found');
    }
    const animalAccountId = await this.animalAccountId(link.animalId);
    if (!animalAccountId || !accountIds.includes(animalAccountId)) {
      throw new NotFoundException('Share link not found');
    }

    const updated = await this.prisma.shareLink.update({
      where: { id: linkId },
      data: { status: 'REVOKED' },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
        openedBy: { select: { id: true, name: true, role: true } },
      },
    });

    return this.toDto(updated);
  }

  /**
   * Public lookup by token (== ShareLink.id). `callerUserId` is set only when
   * the request carried a bearer token that resolved to a Person — used to
   * stamp `openedById`/`openedAt` on a valid read. Anonymous reads pass null.
   */
  async viewByToken(token: string, callerUserId: string | null): Promise<ShareViewResponseDto> {
    // ShareLink.id is a Postgres uuid column — a malformed token would make
    // Prisma throw at the DB layer. Treat anything non-UUID-shaped as
    // not_found rather than let it surface as a generic 500.
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_RE.test(token)) {
      return new ShareViewResponseDto({ state: 'not_found' });
    }

    const link = await this.prisma.shareLink.findUnique({ where: { id: token } });
    if (!link) {
      return new ShareViewResponseDto({ state: 'not_found' });
    }

    if (link.status === 'REVOKED') {
      return new ShareViewResponseDto({ state: 'revoked', id: link.id });
    }

    const isPastExpiry = !!link.expiresAt && new Date(link.expiresAt).getTime() < Date.now();
    if (link.status === 'EXPIRED' || isPastExpiry) {
      if (link.status !== 'EXPIRED') {
        await this.prisma.shareLink.update({ where: { id: link.id }, data: { status: 'EXPIRED' } });
      }
      return new ShareViewResponseDto({ state: 'expired', id: link.id });
    }

    // status === 'ACTIVE' and not past expiry → valid.
    if (!link.animalId) {
      // Household-wide grants aren't created/served through this API this round.
      return new ShareViewResponseDto({ state: 'not_found' });
    }

    if (callerUserId) {
      const person = await this.prisma.person.findUnique({ where: { userId: callerUserId } });
      if (person) {
        await this.prisma.shareLink.update({
          where: { id: link.id },
          data: { openedById: person.id, openedAt: new Date().toISOString() },
        });
      }
    }

    const animal = await this.buildScopedAnimalPayload(link.animalId, link.scopes);

    return new ShareViewResponseDto({
      state: 'valid',
      id: link.id,
      animal,
      scopes: link.scopes,
      excluded: [
        ...new Set([...SHAREABLE_SCOPES.filter((s) => !link.scopes.includes(s)), ...link.excluded]),
      ],
    });
  }

  private async animalAccountId(animalId: string): Promise<string | null> {
    const animal = await this.prisma.animal.findUnique({
      where: { id: animalId },
      select: { accountId: true },
    });
    return animal?.accountId ?? null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async buildScopedAnimalPayload(
    animalId: string,
    scopes: string[],
  ): Promise<Record<string, any>> {
    const animal = await this.prisma.animal.findUnique({ where: { id: animalId } });
    if (!animal) return {};

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: Record<string, any> = {
      id: animal.id,
      callName: animal.callName,
      registeredName: animal.registeredName,
      species: animal.species,
      breed: animal.breed,
      sex: animal.sex,
      neutered: animal.neutered,
      dobValue: animal.dobValue,
      dobPrecision: animal.dobPrecision,
      dobEstimated: animal.dobEstimated,
      microchip: animal.microchip,
      status: animal.status,
    };

    if (scopes.includes('vaccinations')) {
      payload.vaccinations = await this.prisma.vaccination.findMany({
        where: { animalId },
        orderBy: { givenOn: 'desc' },
      });
    }
    if (scopes.includes('labs')) {
      const reports = await this.prisma.labReport.findMany({
        where: { animalId },
        include: { lab: { select: { name: true } }, analytes: true },
        orderBy: { sampledOn: 'desc' },
      });
      payload.labReports = reports.map((r) => ({
        id: r.id,
        labId: r.labId,
        labName: r.lab.name,
        sampledOn: r.sampledOn,
        title: r.title,
        provenance: r.provenance,
        analytes: r.analytes.map((a) => ({
          name: a.name,
          value: a.value,
          valueText: formatValue(a.value),
          unit: a.unit,
          refLow: a.refLow,
          refHigh: a.refHigh,
          refText: a.hasRange ? formatRange(a.refLow, a.refHigh) : null,
          hasRange: a.hasRange,
          flag: a.flag,
        })),
      }));
    }
    if (scopes.includes('medications')) {
      payload.medications = await this.prisma.medication.findMany({
        where: { animalId },
        orderBy: { startedOn: 'desc' },
      });
    }
    if (scopes.includes('conditions')) {
      payload.conditions = await this.prisma.condition.findMany({
        where: { animalId },
        orderBy: { diagnosedOn: 'desc' },
      });
    }
    if (scopes.includes('weights')) {
      payload.currentWeightKg = animal.currentWeightKg;
      payload.currentWeightOn = animal.currentWeightOn;
      payload.weights = await this.prisma.weight.findMany({
        where: { animalId },
        orderBy: { on: 'asc' },
      });
    }
    if (scopes.includes('allergies')) {
      payload.allergies = await this.prisma.allergy.findMany({
        where: { animalId },
        orderBy: [{ showOnEmergencyCard: 'desc' }, { recordedOn: 'desc' }],
      });
    }
    if (scopes.includes('documents')) {
      payload.documents = await this.prisma.document.findMany({
        where: { animalId },
        orderBy: { addedOn: 'desc' },
      });
    }

    return payload;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private toDto(sl: any): ShareLinkResponseDto {
    return new ShareLinkResponseDto({
      id: sl.id,
      animalId: sl.animalId,
      createdBy: toPersonSummary(sl.createdBy) as PersonSummaryDto,
      createdAt: sl.createdAt,
      expiresAt: sl.expiresAt,
      status: sl.status,
      openedBy: toPersonSummary(sl.openedBy),
      openedAt: sl.openedAt,
      scopes: sl.scopes,
      excluded: sl.excluded,
      grantedToClinicId: sl.grantedToClinicId,
      kind: sl.kind,
      note: sl.note,
    });
  }
}
