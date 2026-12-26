// Date/weight formatting helpers for the Dobby Pet domain. Locale is fixed to
// ro-RO per docs/API_CONTRACT.md / fixtures.js `meta.locale`.
import type { AnimalDobFields, DatePrecision, ReminderState } from './types';

const MONTHS_RO = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
];

/** Formats an ISO-ish date string ("2022-05-06" | "2015-04" | "2021" | full timestamp) at a given precision. */
export function formatDateValue(value: string, precision: DatePrecision = 'DAY'): string {
  if (!value) return '—';
  const datePart = value.slice(0, 10);
  const [yearStr, monthStr, dayStr] = datePart.split('-');
  const year = Number(yearStr);
  if (precision === 'YEAR' || !monthStr) return String(year);
  const month = MONTHS_RO[Number(monthStr) - 1] ?? monthStr;
  if (precision === 'MONTH' || !dayStr) return `${month} ${year}`;
  return `${Number(dayStr)} ${month} ${year}`;
}

/** Formats a plain "YYYY-MM-DD" date string at day precision (most records). */
export function formatDate(value?: string | null): string {
  if (!value) return '—';
  return formatDateValue(value, 'DAY');
}

/** Formats a datetime string, e.g. lab report `sampledOn` ("2026-07-28T09:14"). */
export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const [datePart, timePart] = value.split('T');
  const date = formatDateValue(datePart, 'DAY');
  if (!timePart) return date;
  return `${date}, ora ${timePart.slice(0, 5)}`;
}

// Accepts any object carrying the flat dobValue/dobPrecision/dobEstimated
// fields — in practice that's the whole `Animal`, so callers just do
// `formatDob(animal)` / `formatAge(animal)`.

export function formatDob(dob: AnimalDobFields): string {
  const formatted = formatDateValue(dob.dobValue, dob.dobPrecision);
  return dob.dobEstimated ? `cca ${formatted}` : formatted;
}

/** Approximate age in years from a DOB value (any precision). */
export function ageYears(dob: AnimalDobFields, today = new Date()): number {
  const year = Number(dob.dobValue.slice(0, 4));
  const month =
    dob.dobPrecision === 'DAY' || dob.dobPrecision === 'MONTH'
      ? Number(dob.dobValue.slice(5, 7)) - 1
      : 0;
  const day = dob.dobPrecision === 'DAY' ? Number(dob.dobValue.slice(8, 10)) : 1;
  const born = new Date(year, month, day);
  let age = today.getFullYear() - born.getFullYear();
  const hasHadBirthdayThisYear =
    today.getMonth() > born.getMonth() ||
    (today.getMonth() === born.getMonth() && today.getDate() >= born.getDate());
  if (!hasHadBirthdayThisYear) age -= 1;
  return Math.max(age, 0);
}

export function formatAge(dob: AnimalDobFields, today = new Date()): string {
  const years = ageYears(dob, today);
  const suffix = years === 1 ? 'an' : 'ani';
  return dob.dobEstimated ? `cca ${years} ${suffix}` : `${years} ${suffix}`;
}

/** Romanian day count: "o zi", "13 zile", "53 de zile". */
export function formatDays(days: number): string {
  if (days === 1) return 'o zi';
  const lastTwo = days % 100;
  const needsDe = days !== 0 && (lastTwo === 0 || lastTwo >= 20);
  return `${days} ${needsDe ? 'de ' : ''}zile`;
}

/** When a reminder falls: "de 53 de zile" (late), "azi", "mâine", "în 13 zile". */
export function formatReminderDays(state: ReminderState, days: number): string {
  if (state === 'OVERDUE') return `de ${formatDays(days)}`;
  if (days === 0) return 'azi';
  if (days === 1) return 'mâine';
  return `în ${formatDays(days)}`;
}

export function formatKg(kg: number): string {
  return `${kg} kg`;
}

export function formatGrams(g: number): string {
  return `${g} g`;
}
