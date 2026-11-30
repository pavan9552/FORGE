/**
 * Shared calendar-date helpers.
 *
 * FORGE is local-first: the Next.js server runs on the user's own machine, so the
 * server's local timezone IS the user's timezone. All "day" logic therefore uses
 * LOCAL calendar days on both client and server.
 *
 * Rules:
 *  - Clients send calendar days as `yyyy-mm-dd` built from LOCAL date parts
 *    (use `toDateKey`). Never use `toISOString().slice(0, 10)` for a day key:
 *    in UTC+ timezones (e.g. IST) that yields the previous day.
 *  - Servers parse day keys with `parseDateKey`, which returns LOCAL midnight.
 *    `new Date('2026-11-30')` would return UTC midnight instead — don't use it.
 *  - Day ranges for queries use `startOfLocalDay` / `endOfLocalDay`.
 */

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Local calendar day as `yyyy-mm-dd`. */
export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** True if the string is a `yyyy-mm-dd` day key. */
export function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && DATE_KEY_RE.test(value);
}

/**
 * Parse a `yyyy-mm-dd` key as LOCAL midnight. Full ISO timestamps are parsed
 * normally. Returns null for missing/invalid input.
 */
export function parseDateKey(value: unknown): Date | null {
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const m = DATE_KEY_RE.exec(value);
  if (m) {
    const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
}

export function startOfLocalDay(date: Date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function endOfLocalDay(date: Date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** True when both dates fall on the same local calendar day. */
export function isSameLocalDay(a: Date | string, b: Date | string): boolean {
  const da = typeof a === 'string' ? parseDateKey(a) : a;
  const db = typeof b === 'string' ? parseDateKey(b) : b;
  if (!da || !db) return false;
  return toDateKey(da) === toDateKey(db);
}
