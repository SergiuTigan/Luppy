import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { AccountAnimalSummaryDto, AccountMemberDto, AccountResponseDto } from './dto';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  /**
   * The caller's "own" account: the one they hold, or (if they hold none —
   * e.g. a household member) the first one they're a member of.
   */
  async getMyAccount(userId: string): Promise<AccountResponseDto> {
    const person = await this.access.getPersonForUser(userId);

    const include = {
      members: {
        include: {
          person: { select: { id: true, name: true, role: true, email: true, phone: true } },
        },
      },
      animals: {
        select: {
          id: true,
          callName: true,
          species: true,
          breed: true,
          sex: true,
          status: true,
          currentWeightKg: true,
        },
      },
    } as const;

    // Prefer the account this person holds (their "own" account); fall back
    // to the first account they're merely a member of (e.g. household member).
    const account =
      (await this.prisma.account.findFirst({ where: { holderId: person.id }, include })) ??
      (await this.prisma.account.findFirst({
        where: { members: { some: { personId: person.id } } },
        include,
      }));

    if (!account) {
      throw new NotFoundException('No Dobby Pet account found for this user');
    }

    const members = account.members.map(
      (m) =>
        new AccountMemberDto({
          personId: m.person.id,
          name: m.person.name,
          role: m.person.role,
          email: m.person.email,
          phone: m.person.phone,
        }),
    );

    const toAnimal = (a: (typeof account.animals)[number]) =>
      new AccountAnimalSummaryDto({
        id: a.id,
        callName: a.callName,
        species: a.species,
        breed: a.breed,
        sex: a.sex,
        status: a.status,
        currentWeightKg: a.currentWeightKg,
      });

    return new AccountResponseDto({
      id: account.id,
      kind: account.kind,
      holderId: account.holderId,
      kennelName: account.kennelName,
      kennelPrefix: account.kennelPrefix,
      createdAt: account.createdAt,
      note: account.note,
      members,
      animals: account.animals.filter((a) => a.status === 'ACTIVE').map(toAnimal),
      archivedAnimals: account.animals.filter((a) => a.status === 'DECEASED').map(toAnimal),
    });
  }
}
