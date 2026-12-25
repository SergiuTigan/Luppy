// Readers and Romanian validation for the owner data-entry dialogs
// (`components/forms`). The rules mirror the API's DTOs, which stay authoritative.

/** Today in the user's own time zone, as "YYYY-MM-DD". */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function readText(form: FormData, name: string): string {
  return String(form.get(name) ?? '').trim();
}

/** Blank means "not provided", which the API stores as null. */
export function readOptional(form: FormData, name: string): string | null {
  return readText(form, name) || null;
}

export function readBoolean(form: FormData, name: string): boolean {
  return form.get(name) !== null;
}

/** Accepts the Romanian decimal comma: "12,4" → 12.4. NaN when not a number. */
export function readDecimal(form: FormData, name: string): number {
  const text = readText(form, name).replace(',', '.');
  return text ? Number(text) : NaN;
}

export const REQUIRED = 'Completează acest câmp.';

export function requiredError(value: string): string | undefined {
  return value ? undefined : REQUIRED;
}

/** Checks "YYYY-MM-DD", "YYYY-MM" or "YYYY"; blank is valid unless `required`. */
export function dateError(
  value: string,
  { required = false, allowFuture = false }: { required?: boolean; allowFuture?: boolean } = {},
): string | undefined {
  if (!value) return required ? REQUIRED : undefined;
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(value)) return 'Data nu este validă.';
  const [year, month = 1, day = 1] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (year < 1900 || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return 'Data nu este validă.';
  }
  if (!allowFuture && value > todayIso().slice(0, value.length)) {
    return 'Data nu poate fi în viitor.';
  }
  return undefined;
}

/** Drops the fields without an error. */
export function collectErrors(errors: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors).filter((entry): entry is [string, string] => !!entry[1]),
  );
}
