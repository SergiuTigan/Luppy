import { Injectable } from '@nestjs/common';
import { AnimalStatus } from '@prisma/client';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { ReminderResponseDto } from './dto';
import { buildReminders } from './reminder-rules';

@Injectable()
export class RemindersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  /**
   * Account-wide, across all of the caller's living animals. Computed on every
   * read: the stored `Reminder.state` / `Reminder.days` go stale and are ignored.
   */
  async findAll(userId: string, now = new Date()): Promise<ReminderResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    const where = {
      animal: { accountId: { in: accountIds }, status: AnimalStatus.ACTIVE },
    };

    const [vaccinations, medications, stored] = await Promise.all([
      this.prisma.vaccination.findMany({
        where,
        select: { id: true, animalId: true, disease: true, givenOn: true, validUntil: true },
      }),
      this.prisma.medication.findMany({
        where,
        select: {
          id: true,
          animalId: true,
          name: true,
          startedOn: true,
          reviewOn: true,
          nextDue: true,
          status: true,
        },
      }),
      this.prisma.reminder.findMany({
        where,
        select: { id: true, animalId: true, what: true, dueOn: true, fromRef: true },
      }),
    ]);

    return buildReminders({ vaccinations, medications, stored }, now);
  }
}
