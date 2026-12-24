import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Person } from '@prisma/client';

import { PrismaService } from '@/prisma/prisma.service';

export interface CallerContext {
  person: Person;
  accountIds: string[];
}

/**
 * Central auth-scoping helper for the Dobby Pet domain.
 *
 * The caller authenticates as a `User` (JWT). Every Dobby Pet resource is scoped
 * to `Account`s reachable by that user's `Person` row — either as the
 * account's `holderId`, or via an `AccountMember` row. A record that exists
 * but isn't reachable is reported as 404 (never 403) so the caller can't
 * distinguish "doesn't exist" from "not yours" — see docs/API_CONTRACT.md.
 */
@Injectable()
export class AccountAccessService {
  constructor(private readonly prisma: PrismaService) {}

  /** Resolve the caller's `Person` row from their `User` id. */
  async getPersonForUser(userId: string): Promise<Person> {
    const person = await this.prisma.person.findUnique({ where: { userId } });
    if (!person) {
      throw new ForbiddenException('No Dobby Pet profile is linked to this account');
    }
    return person;
  }

  /** All `Account` ids the given `Person` can reach — as holder or as a member. */
  async getAccessibleAccountIds(personId: string): Promise<string[]> {
    const [held, memberOf] = await Promise.all([
      this.prisma.account.findMany({ where: { holderId: personId }, select: { id: true } }),
      this.prisma.accountMember.findMany({ where: { personId }, select: { accountId: true } }),
    ]);
    const ids = new Set<string>();
    for (const a of held) ids.add(a.id);
    for (const m of memberOf) ids.add(m.accountId);
    return [...ids];
  }

  /** Resolves the caller's `Person` and accessible account ids in one call. */
  async resolve(userId: string): Promise<CallerContext> {
    const person = await this.getPersonForUser(userId);
    const accountIds = await this.getAccessibleAccountIds(person.id);
    return { person, accountIds };
  }

  /** Loads an `Animal`; 404s if it doesn't exist or isn't in an accessible account. */
  async assertAnimalAccess(animalId: string, accountIds: string[]) {
    const animal = await this.prisma.animal.findUnique({ where: { id: animalId } });
    if (!animal || !accountIds.includes(animal.accountId)) {
      throw new NotFoundException('Animal not found');
    }
    return animal;
  }

  /** Loads a `Litter`; 404s if it doesn't exist or isn't in an accessible account. */
  async assertLitterAccess(litterId: string, accountIds: string[]) {
    const litter = await this.prisma.litter.findUnique({ where: { id: litterId } });
    if (!litter || !accountIds.includes(litter.accountId)) {
      throw new NotFoundException('Litter not found');
    }
    return litter;
  }
}
