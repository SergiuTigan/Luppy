import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import {
  CorridorDto,
  LitterDetailResponseDto,
  LitterResponseDto,
  PuppyResponseDto,
  PuppyWeightResponseDto,
} from './dto';

@Injectable()
export class LittersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  async findAll(userId: string): Promise<LitterResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);

    const rows = await this.prisma.litter.findMany({
      where: { accountId: { in: accountIds } },
      include: { _count: { select: { puppies: true } } },
      orderBy: { whelpedOn: 'desc' },
    });

    return rows.map(
      (l) =>
        new LitterResponseDto({
          id: l.id,
          accountId: l.accountId,
          damId: l.damId,
          sireId: l.sireId,
          whelpedOn: l.whelpedOn,
          delivery: l.delivery,
          liveBorn: l.liveBorn,
          stillborn: l.stillborn,
          weighingSchedule: l.weighingSchedule,
          corridor: new CorridorDto({
            lowerAtBirth: l.corridorLowerAtBirth,
            lowerPerDay: l.corridorLowerPerDay,
            upperAtBirth: l.corridorUpperAtBirth,
            upperPerDay: l.corridorUpperPerDay,
          }),
          puppyCount: l._count.puppies,
          note: l.note,
        }),
    );
  }

  async findOne(userId: string, litterId: string): Promise<LitterDetailResponseDto> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertLitterAccess(litterId, accountIds);

    const litter = await this.prisma.litter.findUniqueOrThrow({
      where: { id: litterId },
      include: { puppies: { include: { weights: { orderBy: { day: 'asc' } } } } },
    });

    return new LitterDetailResponseDto({
      id: litter.id,
      accountId: litter.accountId,
      damId: litter.damId,
      sireId: litter.sireId,
      whelpedOn: litter.whelpedOn,
      delivery: litter.delivery,
      liveBorn: litter.liveBorn,
      stillborn: litter.stillborn,
      weighingSchedule: litter.weighingSchedule,
      corridor: new CorridorDto({
        lowerAtBirth: litter.corridorLowerAtBirth,
        lowerPerDay: litter.corridorLowerPerDay,
        upperAtBirth: litter.corridorUpperAtBirth,
        upperPerDay: litter.corridorUpperPerDay,
      }),
      puppyCount: litter.puppies.length,
      note: litter.note,
      puppies: litter.puppies.map(
        (p) =>
          new PuppyResponseDto({
            id: p.id,
            litterId: p.litterId,
            letter: p.letter,
            collar: p.collar,
            collarEn: p.collarEn,
            collarHex: p.collarHex,
            sex: p.sex,
            birthG: p.birthG,
            microchip: p.microchip,
            chipNote: p.chipNote,
            flagged: p.flagged,
            status: p.status,
            weights: p.weights.map(
              (w) => new PuppyWeightResponseDto({ id: w.id, day: w.day, on: w.on, g: w.g }),
            ),
          }),
      ),
    });
  }
}
