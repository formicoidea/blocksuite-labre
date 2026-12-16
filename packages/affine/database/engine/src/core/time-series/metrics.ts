import { SeriesError } from './errors.js';
import type { SeriesMetrics } from './types.js';

/** Null breaks a variation. A window counts periods, then averages the
 * measured subset and reports both counts. Only a flow can accumulate. */
export function seriesMetrics(
  values: readonly (number | null)[],
  windowSize: number,
  kind: 'stock' | 'flow' = 'stock'
): readonly SeriesMetrics[] {
  if (!Number.isSafeInteger(windowSize) || windowSize < 1)
    throw new SeriesError('invalid-window');
  let total = 0;
  let windowTotal = 0;
  let measured = 0;
  return values.map((value, index) => {
    const previous = values[index - 1] ?? null;
    const outgoing = values[index - windowSize];
    if (outgoing != null) {
      measured--;
      windowTotal = measured ? windowTotal - outgoing : 0;
    }
    if (value != null) {
      if (!Number.isFinite(value)) throw new SeriesError('invalid-value');
      measured++;
      windowTotal += value;
      if (kind === 'flow') total += value;
    }
    const change = value == null || previous == null ? null : value - previous;
    const relativeChange =
      change == null || previous == null || previous === 0
        ? null
        : change / previous;
    if (
      !Number.isFinite(windowTotal) ||
      !Number.isFinite(total) ||
      (change != null && !Number.isFinite(change)) ||
      (relativeChange != null && !Number.isFinite(relativeChange))
    ) {
      throw new SeriesError('invalid-value');
    }
    return {
      value,
      previous,
      change,
      relativeChange,
      movingAverage: measured ? windowTotal / measured : null,
      measured,
      expected: Math.min(index + 1, windowSize),
      cumulative: kind === 'flow' && value != null ? total : null,
    };
  });
}
