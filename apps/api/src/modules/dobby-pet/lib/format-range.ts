/**
 * Ported verbatim from docs/design/fixtures.js (`decimals` / `formatRange`).
 * Do not reimplement the rounding rule — the web/iOS/Android clients and the
 * seeded fixtures all assume this exact behaviour for lab analyte ranges.
 */

/** Number of decimal places present in `n`'s string form (0 for integers/null). */
export function decimals(n: number | null | undefined): number {
  if (n == null) return 0;
  const s = String(n);
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
}

/** Formats a reference range as printable text, e.g. "10 – 100" or "> 71". */
export function formatRange(
  lo: number | null | undefined,
  hi: number | null | undefined,
  unit?: string | null,
): string | null {
  const suffix = unit ? ' ' + unit : '';
  if (typeof lo === 'number' && typeof hi === 'number') {
    const d = Math.max(decimals(lo), decimals(hi));
    return lo.toFixed(d) + ' – ' + hi.toFixed(d) + suffix;
  }
  if (typeof lo === 'number') return '> ' + lo.toFixed(decimals(lo)) + suffix;
  if (typeof hi === 'number') return '< ' + hi.toFixed(decimals(hi)) + suffix;
  return null;
}

/** Formats a single analyte value as printable text, e.g. "118" or "—" for null. */
export function formatValue(value: number | null | undefined): string {
  return value == null ? '—' : Number(value).toFixed(decimals(value));
}
