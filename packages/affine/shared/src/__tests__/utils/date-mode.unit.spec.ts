/**
 * The one rule a dated @-mention and a database date property both follow
 * (ADR 0061): a date shows as past (red) when its local DAY is before today,
 * except a start date, whose passing is the expected outcome. Held here as a
 * pure function so the two callers cannot drift.
 *
 * What it would have caught:
 * - a due date today shown late (comparing instants instead of days);
 * - a start date turning red;
 * - a mode appended by a newer client read as one of ours, or breaking the read;
 * - an export day shifted by the time zone (`toISOString` is UTC).
 */
import { describe, expect, test } from 'vitest';

import {
  DATE_MODES,
  isDatePast,
  isoLocalDay,
  readDateMode,
  startOfLocalDay,
} from '../../utils/date-mode.js';

const NOW = new Date(2026, 11, 9, 15, 30).getTime();
const YESTERDAY_LATE = new Date(2026, 11, 8, 23, 59).getTime();
const TODAY_EARLY = new Date(2026, 11, 9, 0, 1).getTime();
const TOMORROW = new Date(2026, 11, 10, 9).getTime();

describe('isDatePast', () => {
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

describe('days', () => {
  test('startOfLocalDay is the local midnight', () => {
    expect(startOfLocalDay(NOW)).toBe(new Date(2026, 11, 9).getTime());
  });

  test('isoLocalDay writes the local day', () => {
    expect(isoLocalDay(YESTERDAY_LATE)).toBe('2026-12-08');
    expect(isoLocalDay(new Date(2026, 0, 5).getTime())).toBe('2026-01-05');
  });
});
