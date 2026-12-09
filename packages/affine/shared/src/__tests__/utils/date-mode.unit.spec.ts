/**
 * The one rule a dated @-mention and a database date property both follow
 * (ADR 0061): a date shows as past (red) when its calendar day is before the
 * viewer's local today, except a start date, whose passing is the expected
 * outcome. A mention's day is stored as UTC midnight and read in UTC, so
 * every collaborator sees the same day; a database cell keeps its local
 * instant and is read on the viewer's clock. Held here as pure functions so
 * the callers cannot drift.
 *
 * What it would have caught:
 * - a due date today shown late (comparing instants instead of days);
 * - a start date turning red;
 * - a mode appended by a newer client read as one of ours, or breaking the read;
 * - a day picked late in the evening stored, exported or shown as the next
 *   or the previous day in another time zone.
 */
import { afterEach, describe, expect, test } from 'vitest';

import {
  calendarDay,
  DATE_MODES,
  isDatePast,
  isoDay,
  localDateOfDay,
  readDateMode,
} from '../../utils/date-mode.js';

const NOW = new Date(2026, 11, 9, 15, 30).getTime();
const YESTERDAY_LATE = new Date(2026, 11, 8, 23, 59).getTime();
const TODAY_EARLY = new Date(2026, 11, 9, 0, 1).getTime();
const TOMORROW = new Date(2026, 11, 10, 9).getTime();

describe('isDatePast on a local instant (a database cell)', () => {
  test.each([undefined, 'due', 'expire'] as const)(
    'mode %s: yesterday is past, today and tomorrow are not',
    mode => {
      expect(isDatePast(YESTERDAY_LATE, mode, NOW)).toBe(true);
      expect(isDatePast(TODAY_EARLY, mode, NOW)).toBe(false);
      expect(isDatePast(TOMORROW, mode, NOW)).toBe(false);
    }
  );

  test('a start date is never past', () => {
    expect(isDatePast(YESTERDAY_LATE, 'start', NOW)).toBe(false);
    expect(isDatePast(TODAY_EARLY, 'start', NOW)).toBe(false);
  });

  test('a date that is not a finite number is not past', () => {
    expect(isDatePast(Number.NaN, 'due', NOW)).toBe(false);
  });
});

describe('isDatePast on a stored UTC day (a mention)', () => {
  // The viewer's local 9 December, late in the evening: still the 9th for
  // them, whatever the UTC day of that instant.
  const late = new Date(2026, 11, 9, 23, 30).getTime();
  test.each([undefined, 'due', 'expire'] as const)(
    'mode %s: the 8th is past, the 9th and the 10th are not',
    mode => {
      expect(isDatePast(Date.UTC(2026, 11, 8), mode, late, 'utc')).toBe(true);
      expect(isDatePast(Date.UTC(2026, 11, 9), mode, late, 'utc')).toBe(false);
      expect(isDatePast(Date.UTC(2026, 11, 10), mode, late, 'utc')).toBe(false);
    }
  );

  test('a start day is never past', () => {
    expect(isDatePast(Date.UTC(2026, 11, 8), 'start', late, 'utc')).toBe(false);
  });
});

describe('readDateMode', () => {
  test('reads the stored values, append-only', () => {
    expect(DATE_MODES).toEqual(['due', 'expire', 'start']);
    for (const mode of DATE_MODES) expect(readDateMode(mode)).toBe(mode);
  });

  test('anything else reads as no mode', () => {
    for (const value of [undefined, null, '', 'deadline', 3, {}]) {
      expect(readDateMode(value)).toBeUndefined();
    }
  });
});

describe('calendar days', () => {
  test('a day picked on the local calendar is stored as its UTC midnight', () => {
    expect(calendarDay(new Date(2026, 11, 25, 23, 30).getTime(), 'local')).toBe(
      Date.UTC(2026, 11, 25)
    );
    expect(calendarDay(new Date(2026, 11, 25).getTime(), 'local')).toBe(
      Date.UTC(2026, 11, 25)
    );
  });

  test('a stored day reads back as the same day, in UTC and on the picker', () => {
    const day = Date.UTC(2026, 11, 25);
    expect(calendarDay(day + 23.5 * 3600_000, 'utc')).toBe(day);
    expect(isoDay(day)).toBe('2026-12-25');
    expect(localDateOfDay(day)).toBe(new Date(2026, 11, 25).getTime());
    expect(isoDay(Date.UTC(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('a day picked at 23:30 in two time zones', () => {
  const zone = process.env.TZ;
  afterEach(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  // Node reads `TZ` again on every `Date`: the same evening, picked in New
  // York (UTC-5, already the 26th in UTC) and in Paris (UTC+1, still the 25th
  // in UTC), stores and exports the 25th.
  test.each(['America/New_York', 'Europe/Paris'])('in %s', tz => {
    process.env.TZ = tz;
    const picked = new Date(2026, 11, 25, 23, 30);
    const offset = tz === 'Europe/Paris' ? -60 : 300;
    expect(picked.getTimezoneOffset()).toBe(offset);
    const day = calendarDay(picked.getTime(), 'local');
    expect(day).toBe(Date.UTC(2026, 11, 25));
    expect(isoDay(day)).toBe('2026-12-25');
    expect(new Date(localDateOfDay(day)).getDate()).toBe(25);
  });
});
