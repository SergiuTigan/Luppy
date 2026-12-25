import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, registerDecorator, ValidateIf } from 'class-validator';

const PARTIAL_DATE_RE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const FULL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date ("2026-02-30" is not one). */
export function isRealDate(value: unknown, allowPartial = false): value is string {
  if (typeof value !== 'string') return false;
  if (!(allowPartial ? PARTIAL_DATE_RE : FULL_DATE_RE).test(value)) return false;
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number);
  if (year < 1900) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Compares against the latest calendar day anywhere on Earth (UTC+14), so
 * "today" is never rejected because the server clock runs in UTC.
 */
export function isFutureDate(value: string, now = new Date()): boolean {
  const latestToday = new Date(now.getTime() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return value > latestToday.slice(0, value.length);
}

interface CalendarDateOptions {
  /** Accept "YYYY" and "YYYY-MM" as well as "YYYY-MM-DD". */
  allowPartial?: boolean;
  /** Accept dates after today (due dates, expiry dates). */
  allowFuture?: boolean;
}

/** Validates the plain date strings the schema stores. */
export function IsCalendarDate({
  allowPartial = false,
  allowFuture = false,
}: CalendarDateOptions = {}): PropertyDecorator {
  return (target, propertyKey) => {
    registerDecorator({
      name: 'isCalendarDate',
      target: target.constructor,
      propertyName: propertyKey as string,
      validator: {
        validate: (value: unknown) =>
          isRealDate(value, allowPartial) && (allowFuture || !isFutureDate(value)),
        defaultMessage: () =>
          `$property trebuie să fie o dată validă (${allowPartial ? 'AAAA, AAAA-LL sau AAAA-LL-ZZ' : 'AAAA-LL-ZZ'})${allowFuture ? '' : ', nu din viitor'}`,
      },
    });
  };
}

export function Trim(): PropertyDecorator {
  return Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
}

/** May be omitted, but null is rejected (the column has a default and is non-null). */
export function OptionalNotNull(): PropertyDecorator {
  return ValidateIf((_, value) => value !== undefined);
}

/** Optional free text: trimmed, blank becomes null, null clears the field. */
export function OptionalText(maxLength: number): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value)),
    IsOptional(),
    IsString(),
    MaxLength(maxLength),
  );
}
