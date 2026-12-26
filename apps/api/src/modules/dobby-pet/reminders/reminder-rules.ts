import { Medication, Reminder, ReminderState, Vaccination } from '@prisma/client';

import { diseaseLabel } from '../lib/disease-labels';
import { isRealDate } from '../lib/input-validators';
import { ReminderResponseDto } from './dto';

const TIME_ZONE = 'Europe/Bucharest';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A reminder is DUE from this many days before its date, up to the day itself.
 * The fixtures don't agree on one cutoff (13 and 37 days are "due", 28 is
 * "upcoming"); 14 contradicts only the 37-day row.
 */
export const DUE_WINDOW_DAYS = 14;

/** OVERDUE first, then DUE, then UPCOMING. */
const STATE_ORDER: Record<ReminderState, number> = { OVERDUE: 0, DUE: 1, UPCOMING: 2 };

export type VaccinationSource = Pick<
  Vaccination,
  'id' | 'animalId' | 'disease' | 'givenOn' | 'validUntil'
>;
export type MedicationSource = Pick<
  Medication,
  'id' | 'animalId' | 'name' | 'startedOn' | 'reviewOn' | 'nextDue' | 'status'
>;
export type StoredReminder = Pick<Reminder, 'id' | 'animalId' | 'what' | 'dueOn' | 'fromRef'>;

export interface ReminderSources {
  vaccinations: VaccinationSource[];
  medications: MedicationSource[];
  stored: StoredReminder[];
}

/** The calendar day in Romania at `now`, as "YYYY-MM-DD". */
export function todayInBucharest(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** `days` is always positive: days late when OVERDUE, days left otherwise (0 = today). */
export function reminderTiming(
  dueOn: string,
  today: string,
): { state: ReminderState; days: number } {
  // Date-only strings parse as UTC midnight, so DST can't shift the difference.
  const daysLeft = Math.round((Date.parse(dueOn) - Date.parse(today)) / DAY_MS);
  if (daysLeft < 0) return { state: ReminderState.OVERDUE, days: -daysLeft };
  return {
    state: daysLeft <= DUE_WINDOW_DAYS ? ReminderState.DUE : ReminderState.UPCOMING,
    days: daysLeft,
  };
}

const normalize = (value: string) => value.trim().toLowerCase();

/** One reminder per vaccination, naming only the diseases it is still the latest dose for. */
function fromVaccinations(vaccinations: VaccinationSource[]): StoredReminder[] {
  // A partial givenOn ("2025") sorts before any full date in that period, so a
  // vague entry never hides a reminder that comes from an exact one.
  const isNewer = (a: VaccinationSource, b: VaccinationSource) =>
    a.givenOn === b.givenOn ? (a.validUntil ?? '') > (b.validUntil ?? '') : a.givenOn > b.givenOn;

  const latest = new Map<string, VaccinationSource>();
  for (const v of vaccinations) {
    for (const disease of v.disease) {
      const key = `${v.animalId}|${normalize(disease)}`;
      const current = latest.get(key);
      if (!current || isNewer(v, current)) latest.set(key, v);
    }
  }

  return vaccinations.flatMap((v) => {
    const diseases = v.disease.filter((d) => latest.get(`${v.animalId}|${normalize(d)}`) === v);
    if (!v.validUntil || diseases.length === 0) return [];
    return {
      id: `vaccination-${v.id}`,
      animalId: v.animalId,
      what: `Rapel ${diseases.map(diseaseLabel).join(', ')}`,
      dueOn: v.validUntil,
      fromRef: v.id,
    };
  });
}

/** One reminder per medicine: its latest record, unless that one is finished. */
function fromMedications(medications: MedicationSource[]): StoredReminder[] {
  const rank = (m: MedicationSource) =>
    `${m.startedOn}|${m.status === 'ACTIVE' ? 1 : 0}|${m.nextDue ?? ''}`;

  const latest = new Map<string, MedicationSource>();
  for (const m of medications) {
    const key = `${m.animalId}|${normalize(m.name)}`;
    const current = latest.get(key);
    if (!current || rank(m) > rank(current)) latest.set(key, m);
  }

  return [...latest.values()].flatMap((m) =>
    m.status === 'ACTIVE' && m.nextDue
      ? {
          id: `medication-${m.id}`,
          animalId: m.animalId,
          what: `${m.name} — următoarea doză`,
          dueOn: m.nextDue,
          fromRef: m.id,
        }
      : [],
  );
}

/**
 * Whether a stored row says something the derived reminders don't. `fromRef` is
 * a record id or, in seeded rows, a fixture label ("v07", "med02") that exists
 * nowhere in the database, so a labelled medication is found by its dates.
 */
function isStandalone(
  row: StoredReminder,
  { vaccinations, medications }: ReminderSources,
): boolean {
  const ref = row.fromRef ?? '';
  // Always derived. A row whose vaccine was since renewed must not linger either.
  if (/^v\d+$/.test(ref) || vaccinations.some((v) => v.id === ref)) return false;

  if (/^med\d+$/.test(ref) || medications.some((m) => m.id === ref)) {
    // Doses are derived from nextDue; only a review of an ongoing treatment is kept.
    return medications.some(
      (m) =>
        m.animalId === row.animalId &&
        (m.id === ref || /^med\d+$/.test(ref)) &&
        m.status === 'ACTIVE' &&
        m.reviewOn === row.dueOn,
    );
  }
  return true;
}

/** Callers pass only the records of living animals. */
export function buildReminders(sources: ReminderSources, now: Date): ReminderResponseDto[] {
  const today = todayInBucharest(now);

  return [
    ...fromVaccinations(sources.vaccinations),
    ...fromMedications(sources.medications),
    ...sources.stored.filter((row) => isStandalone(row, sources)),
  ]
    .filter((r) => isRealDate(r.dueOn))
    .map((r) => ({ ...r, ...reminderTiming(r.dueOn, today) }))
    .sort(
      (a, b) =>
        STATE_ORDER[a.state] - STATE_ORDER[b.state] ||
        a.days - b.days ||
        a.what.localeCompare(b.what, 'ro'),
    )
    .map((r) => new ReminderResponseDto(r));
}
