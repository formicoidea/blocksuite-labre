import {
  type SeriesAxis,
  SeriesError,
  seriesLocalTime,
  type SeriesStep,
} from '@labre/affine-database-engine';
import type { ChromeWording } from '@labre/affine-shared/services';

import {
  DATABASE_SERIES_UNITS,
  DATABASE_SERIES_UNTITLED_PERIOD,
} from './translations.js';

/**
 * How the series chrome writes and reads a position (PRD J, « Temps »):
 * milliseconds on both axes, a date in the source's zone on an absolute
 * axis, a count of the step's unit from zero on a relative one. Units are
 * spelled out (« m » is ambiguous). Pure: no editor, no network.
 */

export type Unit = SeriesStep['unit'];
type Translate = (wording: ChromeWording, params?: { count: number }) => string;

export const FIXED_UNITS: readonly Unit[] = [
  'millisecond',
  'second',
  'minute',
  'hour',
];
export const CALENDAR_UNITS: readonly Unit[] = ['day', 'week', 'month', 'year'];

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = MS_PER_SECOND * SECONDS_PER_MINUTE;
const MS_PER_HOUR = MS_PER_MINUTE * MINUTES_PER_HOUR;
const UNIT_MS: Partial<Record<Unit, number>> = {
  millisecond: 1,
  second: MS_PER_SECOND,
  minute: MS_PER_MINUTE,
  hour: MS_PER_HOUR,
};
const PAD_WIDTH = 2;
const YEAR_WIDTH = 4;
const MS_WIDTH = 3;

export function isFixed(unit: Unit): boolean {
  return FIXED_UNITS.includes(unit);
}

/** « 1 week », « 250 milliseconds »: the host pluralises on `count`. */
export function amountText(t: Translate, count: number, unit: Unit): string {
  return t(DATABASE_SERIES_UNITS[unit], { count });
}

export type PositionInput = {
  readonly type: 'date' | 'datetime-local' | 'number';
  /** The `step` attribute of the native input. */
  readonly step: string;
};

/** A day picker for calendar steps, a time down to the step otherwise. */
export function positionInput(
  axis: SeriesAxis,
  step: SeriesStep
): PositionInput {
  if (axis.kind === 'relative') return { type: 'number', step: 'any' };
  if (!isFixed(step.unit)) return { type: 'date', step: '1' };
  if (step.unit === 'millisecond')
    return { type: 'datetime-local', step: '0.001' };
  if (step.unit === 'second') return { type: 'datetime-local', step: '1' };
  return { type: 'datetime-local', step: '60' };
}

/** The relative axis counts in the step's fixed unit (milliseconds otherwise). */
function relativeUnit(step: SeriesStep): Unit {
  return isFixed(step.unit) ? step.unit : 'millisecond';
}

type Wall = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  ms: number;
};

function wallOf(epoch: number, timeZone: string): Wall {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(epoch));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(part => part.type === type)?.value ?? 0);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
    ms: ((epoch % MS_PER_SECOND) + MS_PER_SECOND) % MS_PER_SECOND,
  };
}

// A native date or datetime-local value: matches "2026-12-08" and
// "2026-12-08T14:30:05.25", rejects "08/12/2026"
// (https://regex101.com/?regex=%5E(%5Cd%7B4%7D)-(%5Cd%7B2%7D)-(%5Cd%7B2%7D)).
const NATIVE_DATE =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/;

const pad = (value: number, size = PAD_WIDTH) =>
  String(value).padStart(size, '0');

/** The native input's value for `position`. */
export function toInputValue(
  position: number,
  axis: SeriesAxis,
  step: SeriesStep
): string {
  if (!Number.isFinite(position)) return '';
  if (axis.kind === 'relative') {
    return String(position / (UNIT_MS[relativeUnit(step)] ?? 1));
  }
  const w = wallOf(position, axis.timeZone);
  const date = `${pad(w.year, YEAR_WIDTH)}-${pad(w.month)}-${pad(w.day)}`;
  const input = positionInput(axis, step);
  if (input.type === 'date') return date;
  const time = `${pad(w.hour)}:${pad(w.minute)}`;
  if (input.step === '60') return `${date}T${time}`;
  if (input.step === '1') return `${date}T${time}:${pad(w.second)}`;
  return `${date}T${time}:${pad(w.second)}.${pad(w.ms, MS_WIDTH)}`;
}

/** The position a native input's value names; `undefined` when unreadable. */
export function fromInputValue(
  value: string,
  axis: SeriesAxis,
  step: SeriesStep
): number | undefined {
  if (axis.kind === 'relative') {
    if (value.trim() === '') return undefined;
    const count = Number(value);
    if (!Number.isFinite(count) || count < 0) return undefined;
    return Math.round(count * (UNIT_MS[relativeUnit(step)] ?? 1));
  }
  const match = NATIVE_DATE.exec(value);
  if (!match) return undefined;
  const [, y, mo, d, h, mi, s, ms] = match;
  // The engine's own reading of a wall time, so a gap or an overlap of the
  // zone resolves here as it does in `nextSeriesPosition`.
  try {
    return seriesLocalTime(
      {
        year: Number(y),
        month: Number(mo),
        day: Number(d),
        hour: Number(h ?? 0),
        minute: Number(mi ?? 0),
        second: Number(s ?? 0),
        millisecond: Number((ms ?? '0').padEnd(MS_WIDTH, '0')),
      },
      axis.timeZone
    );
  } catch (error) {
    if (error instanceof SeriesError) return undefined;
    throw error;
  }
}

/** « 8 Dec 2026 », « 8 Dec 2026, 14:00 » or « 250 milliseconds ». */
export function positionText(
  t: Translate,
  locale: string,
  position: number,
  axis: SeriesAxis,
  step: SeriesStep
): string {
  if (axis.kind === 'relative') {
    const unit = relativeUnit(step);
    return amountText(t, position / (UNIT_MS[unit] ?? 1), unit);
  }
  const fixed = isFixed(step.unit);
  return new Intl.DateTimeFormat(locale, {
    timeZone: axis.timeZone,
    dateStyle: 'medium',
    ...(fixed
      ? {
          timeStyle:
            step.unit === 'hour' || step.unit === 'minute' ? 'short' : 'medium',
        }
      : {}),
  }).format(new Date(position));
}

/** A period's name in a list: its label, else its position. */
export function periodText(
  t: Translate,
  locale: string,
  period: { position: number; label?: string } | undefined,
  axis: SeriesAxis,
  step: SeriesStep
): string {
  if (!period) return t(DATABASE_SERIES_UNTITLED_PERIOD);
  const at = positionText(t, locale, period.position, axis, step);
  return period.label ? `${period.label} · ${at}` : at;
}

/** The zone a viewer would expect for a new absolute axis. */
export function localTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
