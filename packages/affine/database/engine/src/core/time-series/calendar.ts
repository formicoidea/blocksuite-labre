import { SeriesError } from './errors.js';
import type { SeriesAxis, SeriesStep } from './types.js';

const dayMs = 86_400_000;
const fixedUnits = {
  millisecond: 1,
  second: 1000,
  minute: 60_000,
  hour: 3_600_000,
} as const;

export type SeriesCalendarUnit = 'day' | 'week' | 'month' | 'year';
export type SeriesLocalTime = {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
};

// Keep only the last zone. A chart typically buckets many points in one zone.
let formatter: { zone: string; format: Intl.DateTimeFormat } | undefined;
function zoneFormat(zone: string) {
  if (!zone) throw new SeriesError('invalid-axis');
  if (formatter?.zone === zone) return formatter.format;
  try {
    const format = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      hourCycle: 'h23',
      era: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      fractionalSecondDigits: 3,
    });
    formatter = { zone, format };
    return format;
  } catch {
    throw new SeriesError('invalid-axis');
  }
}

function checked(date: Date): number {
  const ms = date.getTime();
  if (!Number.isFinite(ms)) throw new SeriesError('invalid-position');
  return ms;
}

export function localClock(ms: number, zone: string): Date {
  const parts: Record<string, string> = Object.fromEntries(
    zoneFormat(zone)
      .formatToParts(ms)
      .map(part => [part.type, part.value])
  );
  const result = new Date(0);
  result.setUTCFullYear(
    parts.era === 'BC' ? 1 - Number(parts.year) : Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day)
  );
  result.setUTCHours(
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
    Number(parts.fractionalSecond)
  );
  return result;
}

/** Local wall clock encoded as UTC, back to a real instant. At an overlap
 * prefer the earlier instant. At a gap, advance by the size of the gap.
 * Offsets may be fractional hours, or differ by an entire skipped day. */
export function resolveLocal(wall: Date, zone: string): number {
  const target = checked(wall);
  const candidates = new Set<number>();
  for (const delta of [-2 * dayMs, 2 * dayMs]) {
    const probe = checked(new Date(target + delta));
    candidates.add(target - (checked(localClock(probe, zone)) - probe));
  }
  let best: number | undefined;
  let gap = Infinity;
  for (const candidate of candidates) {
    const difference = checked(localClock(candidate, zone)) - target;
    if (difference < 0 || difference > gap) continue;
    if (difference === gap && best != null && best < candidate) continue;
    best = candidate;
    gap = difference;
  }
  if (best == null) throw new SeriesError('invalid-position');
  return best;
}

/** One-based months. Reject an invalid date instead of rolling it over. */
export function seriesLocalTime(
  {
    year,
    month,
    day,
    hour = 0,
    minute = 0,
    second = 0,
    millisecond = 0,
  }: SeriesLocalTime,
  timeZone: string
): number {
  const wall = new Date(0);
  wall.setUTCFullYear(year, month - 1, day);
  wall.setUTCHours(hour, minute, second, millisecond);
  if (
    wall.getUTCFullYear() !== year ||
    wall.getUTCMonth() + 1 !== month ||
    wall.getUTCDate() !== day ||
    wall.getUTCHours() !== hour ||
    wall.getUTCMinutes() !== minute ||
    wall.getUTCSeconds() !== second ||
    wall.getUTCMilliseconds() !== millisecond
  )
    throw new SeriesError('invalid-position');
  return resolveLocal(wall, timeZone);
}

/** The start of a `YYYY-MM-DD` day in this zone, NaN for anything else. */
export function startOfCalendarDay(day: string, timeZone: string): number {
  const wall = new Date(/^\d{4}-\d{2}-\d{2}$/.test(day) ? day : NaN);
  // Reject an invalid day instead of rolling it over.
  return Number.isNaN(wall.getTime()) || !wall.toISOString().startsWith(day)
    ? NaN
    : resolveLocal(wall, timeZone);
}

export function checkSeriesPosition(
  position: number,
  axis: SeriesAxis
): number {
  if (!Number.isSafeInteger(position))
    throw new SeriesError('invalid-position');
  if (axis.kind === 'absolute') {
    zoneFormat(axis.timeZone);
    checked(new Date(position));
  } else if (axis.kind !== 'relative') throw new SeriesError('invalid-axis');
  else if (position < 0) throw new SeriesError('invalid-position');
  return position;
}

/** ISO Monday weeks. Never use the viewer's time zone for source buckets. */
export function startOfSeriesBucket(
  position: number,
  unit: SeriesCalendarUnit,
  timeZone: string
): number {
  checkSeriesPosition(position, { kind: 'absolute', timeZone });
  const wall = localClock(position, timeZone);
  wall.setUTCHours(0, 0, 0, 0);
  switch (unit) {
    case 'day':
      break;
    case 'week':
      wall.setUTCDate(wall.getUTCDate() - ((wall.getUTCDay() + 6) % 7));
      break;
    case 'month':
      wall.setUTCDate(1);
      break;
    case 'year':
      wall.setUTCMonth(0, 1);
      break;
    default:
      throw new SeriesError('invalid-step');
  }
  return resolveLocal(wall, timeZone);
}

export function nextSeriesPosition(
  position: number,
  axis: SeriesAxis,
  step: SeriesStep
): number {
  checkSeriesPosition(position, axis);
  const { amount, unit } = step;
  if (!Number.isSafeInteger(amount) || amount <= 0)
    throw new SeriesError('invalid-step');
  if (Object.hasOwn(fixedUnits, unit)) {
    const multiplier = fixedUnits[unit as keyof typeof fixedUnits];
    return checkSeriesPosition(position + amount * multiplier, axis);
  }
  if (axis.kind !== 'absolute') throw new SeriesError('invalid-step');
  const wall = localClock(position, axis.timeZone);
  if (unit === 'day' || unit === 'week') {
    wall.setUTCDate(wall.getUTCDate() + amount * (unit === 'week' ? 7 : 1));
  } else if (unit === 'month' || unit === 'year') {
    const date = wall.getUTCDate();
    // Clamp to the last day of the target month, including leap years.
    wall.setUTCMonth(
      wall.getUTCMonth() + amount * (unit === 'year' ? 12 : 1) + 1,
      0
    );
    wall.setUTCDate(Math.min(date, wall.getUTCDate()));
  } else throw new SeriesError('invalid-step');
  return resolveLocal(wall, axis.timeZone);
}
