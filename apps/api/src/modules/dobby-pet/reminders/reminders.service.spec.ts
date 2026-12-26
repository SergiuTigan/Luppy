import 'reflect-metadata';

import * as fx from '@/prisma/dobby-pet-fixtures';
import type { PrismaService } from '@/prisma/prisma.service';
import type { AccountAccessService } from '../lib/account-access.service';
import {
  buildReminders,
  MedicationSource,
  ReminderSources,
  StoredReminder,
  VaccinationSource,
} from './reminder-rules';
import { RemindersService } from './reminders.service';

const NOW = new Date('2026-08-09T09:00:00Z');

const vaccination = (over: Partial<VaccinationSource> = {}): VaccinationSource => ({
  id: 'vac-1',
  animalId: 'dog',
  disease: ['rabies'],
  givenOn: '2025-08-01',
  validUntil: '2026-08-01',
  ...over,
});
const medication = (over: Partial<MedicationSource> = {}): MedicationSource => ({
  id: 'medication-1',
  animalId: 'dog',
  name: 'Bravecto',
  startedOn: '2026-05-30',
  reviewOn: null,
  nextDue: '2026-08-22',
  status: 'ACTIVE',
  ...over,
});
const stored = (over: Partial<StoredReminder> = {}): StoredReminder => ({
  id: 'stored-1',
  animalId: 'dog',
  what: 'Recontrol',
  dueOn: '2026-08-09',
  fromRef: null,
  ...over,
});
const build = (sources: Partial<ReminderSources>, now = NOW) =>
  buildReminders({ vaccinations: [], medications: [], stored: [], ...sources }, now);

describe('reminder state and days', () => {
  it.each([
    ['2026-06-17', 'OVERDUE', 53],
    ['2026-08-08', 'OVERDUE', 1],
    ['2026-08-09', 'DUE', 0],
    ['2026-08-23', 'DUE', 14],
    ['2026-08-24', 'UPCOMING', 15],
    ['2027-03-14', 'UPCOMING', 217],
  ])('%s is %s with %i days', (dueOn, state, days) => {
    expect(build({ stored: [stored({ dueOn })] })).toMatchObject([{ dueOn, state, days }]);
  });

  it('rolls over at midnight in Bucharest, in summer and in winter', () => {
    const at = (dueOn: string, now: string) =>
      build({ stored: [stored({ dueOn })] }, new Date(now))[0]?.state;
    expect(at('2026-08-09', '2026-08-09T20:59:00Z')).toBe('DUE');
    expect(at('2026-08-09', '2026-08-09T21:01:00Z')).toBe('OVERDUE');
    expect(at('2026-12-25', '2026-12-25T21:59:00Z')).toBe('DUE');
    expect(at('2026-12-25', '2026-12-25T22:01:00Z')).toBe('OVERDUE');
  });

  it('sorts on the computed state, then days', () => {
    const dates = ['2027-01-01', '2026-08-20', '2026-01-01', '2026-08-10', '2026-08-01'];
    const rows = dates.map((dueOn, i) => stored({ id: `${i}`, dueOn }));
    expect(build({ stored: rows }).map((r) => r.dueOn)).toEqual([
      '2026-08-01',
      '2026-01-01',
      '2026-08-10',
      '2026-08-20',
      '2027-01-01',
    ]);
  });
});

describe('reminders from vaccinations', () => {
  it('uses only the latest dose, whatever order the rows come in', () => {
    const old = vaccination();
    const renewed = vaccination({ id: 'vac-2', givenOn: '2026-08-02', validUntil: '2027-08-02' });
    for (const vaccinations of [
      [old, renewed],
      [renewed, old],
    ]) {
      expect(build({ vaccinations })).toMatchObject([{ fromRef: 'vac-2', state: 'UPCOMING' }]);
    }
  });

  it('tracks each disease of a combined vaccine on its own', () => {
    const combined = vaccination({ disease: ['distemper', 'leptospirosis'] });
    const renewed = vaccination({
      id: 'vac-2',
      disease: ['distemper'],
      givenOn: '2026-07-01',
      validUntil: '2029-07-01',
    });
    expect(build({ vaccinations: [combined, renewed] }).map((r) => [r.what, r.state])).toEqual([
      ['Rapel leptospiroză', 'OVERDUE'],
      ['Rapel jigodie', 'UPCOMING'],
    ]);
  });

  it('does not let one animal renew the vaccine of another', () => {
    const other = vaccination({ id: 'vac-2', animalId: 'cat', givenOn: '2026-08-02' });
    expect(build({ vaccinations: [vaccination(), other] })).toHaveLength(2);
  });

  it('stays silent when the latest dose has no validity', () => {
    const latest = vaccination({ id: 'vac-2', givenOn: '2026-08-02', validUntil: null });
    expect(build({ vaccinations: [vaccination(), latest] })).toEqual([]);
  });
});

describe('reminders from medications', () => {
  it('uses the latest record of a medicine', () => {
    const next = medication({ id: 'm2', startedOn: '2026-08-05', nextDue: '2026-10-28' });
    expect(build({ medications: [medication(), next] })).toMatchObject([{ fromRef: 'm2' }]);
  });

  it('skips finished medicines, including their stored review', () => {
    const stopped = medication({ status: 'STOPPED', reviewOn: '2026-09-06' });
    const review = stored({ dueOn: '2026-09-06', fromRef: 'med01' });
    expect(build({ medications: [stopped], stored: [review] })).toEqual([]);
  });
});

describe('stored rows', () => {
  it('drops a seeded vaccine row once the vaccine is renewed', () => {
    const renewed = vaccination({ id: 'vac-2', givenOn: '2026-08-02', validUntil: '2027-08-02' });
    const seeded = stored({ dueOn: '2026-08-01', fromRef: 'v07' });
    expect(build({ vaccinations: [vaccination(), renewed], stored: [seeded] })).toHaveLength(1);
  });

  it('drops a seeded dose row after nextDue is edited', () => {
    const seeded = stored({ dueOn: '2026-08-22', fromRef: 'med02' });
    const medications = [medication({ nextDue: '2026-11-14' })];
    expect(build({ medications, stored: [seeded] })).toMatchObject([{ dueOn: '2026-11-14' }]);
  });

  it('gives each seeded reminder exactly once on the fixture data', () => {
    const active = new Set(fx.animals.filter((a) => a.status === 'active').map((a) => a.id));
    const living = <T extends { animalId: string }>(rows: T[]) =>
      rows.filter((r) => active.has(r.animalId));
    // The database holds uuids, so fixture ids must not match fromRef here either.
    const result = build({
      vaccinations: living(fx.vaccinations).map((v) => ({
        ...v,
        id: `uuid-${v.id}`,
        validUntil: v.validUntil ?? null,
      })),
      medications: living(fx.medications).map((m) => ({
        id: `uuid-${m.id}`,
        animalId: m.animalId,
        name: m.name,
        startedOn: m.startedOn,
        reviewOn: 'reviewOn' in m ? (m.reviewOn ?? null) : null,
        nextDue: 'nextDue' in m ? (m.nextDue ?? null) : null,
        status: m.status === 'active' ? 'ACTIVE' : 'STOPPED',
      })),
      stored: living(fx.reminders).map((r, i) => ({ ...r, id: `${i}`, fromRef: r.from })),
    });

    for (const seeded of living(fx.reminders)) {
      const refs = [seeded.from, `uuid-${seeded.from}`];
      const matches = result.filter((r) => refs.includes(r.fromRef ?? ''));
      expect(matches).toMatchObject([{ dueOn: seeded.dueOn, days: seeded.days }]);
    }
  });
});

describe('RemindersService', () => {
  it('reads only living animals in the accounts of the caller', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = {
      vaccination: { findMany },
      medication: { findMany },
      reminder: { findMany },
    } as unknown as PrismaService;
    const access = {
      resolve: jest.fn().mockResolvedValue({ accountIds: ['acc'] }),
    } as unknown as AccountAccessService;

    await new RemindersService(prisma, access).findAll('user', NOW);

    expect(findMany).toHaveBeenCalledTimes(3);
    for (const [args] of findMany.mock.calls) {
      expect(args.where).toEqual({ animal: { accountId: { in: ['acc'] }, status: 'ACTIVE' } });
    }
  });
});
