import { localClock, resolveLocal } from '../time-series/calendar.js';
import { fail } from './errors.js';
import type { FormulaDate, FormulaValue as Value } from './types.js';
import { date, integer, text } from './value.js';

const DAY = 86400000;
const MONTHS = new Map([
  ['months', 1],
  ['quarters', 3],
  ['years', 12],
]);
const ISO =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})?)?$/;
const pad = (n: number) => String(n).padStart(2, '0');
function check(timestamp: number): number {
  if (
    !Number.isSafeInteger(timestamp) ||
    Math.abs(timestamp) > 8640000000000000
  )
    fail('invalid-date');
  return timestamp;
}
function makeDate(start: number, end?: number): FormulaDate {
  if (end === undefined) return { kind: 'date', start: check(start) };
  if (start > end) fail('invalid-date');
  return { kind: 'date', start: check(start), end: check(end) };
}
function week(day: Date): number {
  // The Thursday of the ISO week determines the year.
  const d = new Date(day);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const thursday = d.getTime();
  d.setUTCMonth(0, 1);
  return Math.floor((thursday - d.getTime()) / (7 * DAY)) + 1;
}

/** Epoch milliseconds in storage. Calendar fields use the reader's time zone,
 * never the local zone of the web server or JavaScript process. */
export class Calendar {
  constructor(
    private readonly now: number,
    private readonly zone: string = 'UTC',
    private readonly locale: string = 'en-US'
  ) {}
  private wall(time: number) {
    try {
      return this.zone === 'UTC'
        ? new Date(check(time))
        : localClock(check(time), this.zone);
    } catch {
      return fail('invalid-date');
    }
  }
  private instant(wall: Date): number {
    try {
      return this.zone === 'UTC'
        ? check(wall.getTime())
        : resolveLocal(wall, this.zone);
    } catch {
      return fail('invalid-date');
    }
  }

  private parse(input: string) {
    const match = ISO.exec(input);
    if (!match) fail('invalid-date');
    const [, y, m, d, h = '0', min = '0', s = '0', ms = '0', offset] = match;
    const result = new Date(0);
    result.setUTCFullYear(Number(y), Number(m) - 1, Number(d));
    result.setUTCHours(
      Number(h),
      Number(min),
      Number(s),
      Number(ms.padEnd(3, '0'))
    );
    if (
      result.getUTCFullYear() !== Number(y) ||
      result.getUTCMonth() !== Number(m) - 1 ||
      result.getUTCDate() !== Number(d) ||
      Number(h) > 23 ||
      Number(min) > 59 ||
      Number(s) > 59
    )
      fail('invalid-date');
    return makeDate(offset ? Date.parse(input) : this.instant(result));
  }

  private add(start: number, count: number, unit: string) {
    if (unit === 'minutes' || unit === 'hours')
      return check(start + count * (unit === 'hours' ? 3600000 : 60000));
    const local = this.wall(start);
    const factor = MONTHS.get(unit);
    if (factor) {
      const day = local.getUTCDate();
      local.setUTCMonth(local.getUTCMonth() + count * factor + 1, 0);
      local.setUTCDate(Math.min(day, local.getUTCDate()));
    } else if (unit === 'days' || unit === 'weeks') {
      local.setUTCDate(local.getUTCDate() + count * (unit === 'weeks' ? 7 : 1));
    } else fail('invalid-date');
    return this.instant(local);
  }
  private between(end: number, start: number, unit: string): number {
    if (end < start) return -this.between(start, end, unit);
    if (unit === 'hours' || unit === 'minutes')
      return Math.trunc((end - start) / (unit === 'hours' ? 3600000 : 60000));
    const a = this.wall(start),
      b = this.wall(end);
    if (unit === 'weeks' || unit === 'days')
      return Math.trunc(
        (b.getTime() - a.getTime()) / (unit === 'days' ? DAY : 7 * DAY)
      );
    const factor = MONTHS.get(unit);
    if (!factor) fail('invalid-date');
    const total =
      (b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
      b.getUTCMonth() -
      a.getUTCMonth();
    const amount = Math.trunc(total / factor);
    return amount > 0 && this.add(start, amount, unit) > end
      ? amount - 1
      : amount;
  }
  private print(value: number, pattern: string): string {
    const wall = this.wall(value);
    const h = wall.getUTCHours(),
      m = wall.getUTCMonth() + 1,
      d = wall.getUTCDate(),
      y = wall.getUTCFullYear();
    const tokens = new Map([
      ['YYYY', String(y).padStart(4, '0')],
      ['Y', String(y)],
      ['YY', pad(y % 100)],
      ['MM', pad(m)],
      ['M', String(m)],
      ['DD', pad(d)],
      ['D', String(d)],
      ['HH', pad(h)],
      ['H', String(h)],
      ['h', String(h % 12 || 12)],
      ['hh', pad(h % 12 || 12)],
      ['mm', pad(wall.getUTCMinutes())],
      ['ss', pad(wall.getUTCSeconds())],
      ['A', h < 12 ? 'AM' : 'PM'],
    ]);
    if (pattern.includes('MMM'))
      for (const token of ['MMMM', 'MMM'])
        tokens.set(
          token,
          new Intl.DateTimeFormat(this.locale, {
            month: token === 'MMMM' ? 'long' : 'short',
            timeZone: 'UTC',
          }).format(wall)
        );
    return pattern.replace(
      /\[[^\]]*\]|YYYY|YY|Y|MMMM|MMM|MM|M|DD|D|HH|H|hh|h|mm|ss|A/g,
      key => tokens.get(key) ?? key.slice(1, -1)
    );
  }
  format(value: FormulaDate) {
    const formatter = new Intl.DateTimeFormat(this.locale, {
      timeZone: this.zone,
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    return (
      formatter.format(value.start) +
      (value.end === undefined ? '' : ' → ' + formatter.format(value.end))
    );
  }
  call(name: string, args: Value[]): Value {
    const a = args[0]!,
      b = args[1]!,
      c = args[2]!;
    if (name === 'now') return makeDate(this.now);
    if (name === 'today') {
      const d = this.wall(this.now);
      d.setUTCHours(0, 0, 0, 0);
      return makeDate(this.instant(d));
    }
    if (name === 'parseDate') return this.parse(text(a));
    if (name === 'fromTimestamp') return makeDate(integer(a));
    const { start, end } = date(a);
    switch (name) {
      case 'dateRange':
        return makeDate(start, date(b).start);
      case 'dateStart':
        return makeDate(start);
      case 'dateEnd':
        return makeDate(end ?? start);
      case 'timestamp':
        return start;
      case 'dateAdd':
      case 'dateSubtract':
        return makeDate(
          this.add(start, integer(b) * (name === 'dateAdd' ? 1 : -1), text(c))
        );
      case 'dateBetween':
        return this.between(start, date(b).start, text(c));
      case 'formatDate':
        return this.print(start, text(b));
    }
    const d = this.wall(start);
    switch (name) {
      case 'minute':
        return d.getUTCMinutes();
      case 'hour':
        return d.getUTCHours();
      case 'date':
        return d.getUTCDate();
      case 'day':
        return d.getUTCDay() || 7;
      case 'week':
        return week(d);
      case 'month':
        return d.getUTCMonth() + 1;
      case 'year':
        return d.getUTCFullYear();
      default:
        return fail('unknown-function');
    }
  }
}
