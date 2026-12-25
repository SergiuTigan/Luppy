import { DatePrecision } from '@prisma/client';

/** "2026" → YEAR, "2026-05" → MONTH, "2026-05-01" → DAY. */
export function precisionOf(value: string): DatePrecision {
  if (value.length === 4) return DatePrecision.YEAR;
  if (value.length === 7) return DatePrecision.MONTH;
  return DatePrecision.DAY;
}
