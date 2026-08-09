import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { ReminderResponseDto } from './dto';

/** OVERDUE first, then DUE, then UPCOMING. */
const STATE_ORDER: Record<string, number> = { OVERDUE: 0, DUE: 1, UPCOMING: 2 };

@Injectable()
export class RemindersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  /** Account-wide, across all of the caller's animals. */
  async findAll(userId: string): Promise<ReminderResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);

    const rows = await this.prisma.reminder.findMany({
      where: { animal: { accountId: { in: accountIds } } },
    });

    return rows
      .map(
        (r) =>
          new ReminderResponseDto({
            id: r.id,
            animalId: r.animalId,
            what: r.what,
            state: r.state,
            days: r.days,
            dueOn: r.dueOn,
            fromRef: r.fromRef,
          }),
      )
      .sort((a, b) => {
        const stateDiff = (STATE_ORDER[a.state] ?? 99) - (STATE_ORDER[b.state] ?? 99);
        return stateDiff !== 0 ? stateDiff : a.days - b.days;
      });
  }
}
