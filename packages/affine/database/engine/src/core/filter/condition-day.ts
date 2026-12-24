import { localDateOfDay, timelessDay } from '@labre/affine-shared/headless';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/**
 * The day a condition was given, as the reader's own midnight. It is stored as
 * its author's: shown raw, the 22nd reads as the 21st west of the author, and
 * compared raw, "before the 22nd" keeps the 22nd east of them. Every zone is a
 * whole number of quarters of an hour from UTC; any other value is the
 * picker's "Today", a real instant, returned as it is.
 * ponytail: midnights span 26 hours around the globe, so one window of 24
 * holds the authors from UTC-10:45 to UTC+13, but for a reader exactly 24
 * hours away, whose midnight it is too. American Samoa, the Chatham
 * summer and UTC+14 are right only at home: storing the day would settle it.
 */
export const conditionDay = (value: number) =>
  value % (HOUR / 4) !== 0 || timelessDay(value) !== undefined
    ? value
    : localDateOfDay(Math.floor((value + 13 * HOUR) / DAY) * DAY);
