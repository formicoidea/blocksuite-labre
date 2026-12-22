/**
 * The days a picker offers carry no time. Santiago skips the midnight of 6
 * September 2026: the matrix stepped from its 1 a.m. and offered every later
 * day at 1 a.m. too, which reads as a date with a time.
 */
import { afterEach, expect, test } from 'vitest';

import { getMonthMatrix } from '../date-picker/utils.js';

const zone = process.env.TZ;
afterEach(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

test('every day starts at its own midnight after a skipped one', () => {
  process.env.TZ = 'America/Santiago';
  const days = getMonthMatrix(new Date(2026, 8, 15)).flat();
  expect(days.map(day => day.getTime())).toEqual(
    days.map((_, i) => new Date(2026, 7, 30 + i).getTime())
  );
});
