import {
  categoryLabel,
  categoryOf,
  isCategory,
  type Category,
  type Complete,
  type Failure,
  type Rows,
} from './groups.js';
import type { ChartPoint, ChartQuery } from './types.js';

type Pair = Extract<ChartQuery, { type: 'scatter' | 'quadrant' }>;
type Box = Extract<ChartQuery, { type: 'boxplot' }>;
type Sample = { value: number; rowId: string };

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function pairs(
  rows: Rows,
  query: Pair,
  result: Complete
): Failure | undefined {
  if (rows.kind(query.xId) !== 'number' || rows.kind(query.yId) !== 'number')
    return { status: 'invalid', reason: 'incompatible-property' };
  for (const rowId of rows.rowIds) {
    const x = rows.cell(rowId, query.xId);
    const y = rows.cell(rowId, query.yId);
    if (!finite(x) || !finite(y)) {
      result.excluded.push({
        rowId,
        reason: x == null || y == null ? 'missing-value' : 'invalid-value',
      });
      continue;
    }
    result.points.push({
      key: 'row:' + rowId,
      rowIds: [rowId],
      label: rows.title?.(rowId) || null,
      xy: [x, y],
      value: y,
      missing: 0,
    });
  }
  return;
}

// Linear interpolation at (n - 1)p. A singleton has five equal statistics.
function quantile(sorted: readonly Sample[], p: number): number {
  const index = (sorted.length - 1) * p;
  const left = Math.floor(index);
  const fraction = index - left;
  const lower = sorted[left];
  const upper = sorted[Math.ceil(index)];
  if (!lower || !upper) throw new RangeError('empty sample');
  return lower.value * (1 - fraction) + upper.value * fraction;
}

const FENCE_MULTIPLIER = 1.5;

function summarize(
  samples: Sample[]
): Pick<ChartPoint, 'box' | 'outliers' | 'value'> {
  samples.sort((a, b) => a.value - b.value);
  const q1 = quantile(samples, 0.25);
  const median = quantile(samples, 0.5);
  const q3 = quantile(samples, 0.75);
  const fence = FENCE_MULTIPLIER * (q3 - q1);
  // Whiskers end at observed points inside the fences, not at the fences.
  const inside = (s: Sample) => s.value >= q1 - fence && s.value <= q3 + fence;
  const low = samples.find(inside);
  const high = samples.findLast(inside);
  if (!low || !high) throw new RangeError('invalid quartiles');
  return {
    value: median,
    box: [low.value, q1, median, q3, high.value],
    outliers: samples.filter(s => !inside(s)),
  };
}

export function boxes(
  rows: Rows,
  query: Box,
  result: Complete
): Failure | undefined {
  if (
    !isCategory(rows, query.groupBy) ||
    rows.kind(query.propertyId) !== 'number'
  )
    return { status: 'invalid', reason: 'incompatible-property' };
  const groups = new Map<Category, Sample[]>();
  for (const rowId of rows.rowIds) {
    const value = rows.cell(rowId, query.propertyId);
    if (!finite(value)) {
      result.excluded.push({
        rowId,
        reason: value == null ? 'missing-value' : 'invalid-value',
      });
      continue;
    }
    const category = categoryOf(
      rows,
      query.groupBy,
      rows.cell(rowId, query.groupBy)
    );
    if (category === undefined) return { status: 'error' };
    const group = groups.get(category) ?? [];
    group.push({ rowId, value });
    groups.set(category, group);
  }
  for (const [category, samples] of groups) {
    result.points.push({
      key: 'category:' + JSON.stringify(category),
      label: categoryLabel(rows, query.groupBy, category),
      category,
      rowIds: samples.map(s => s.rowId),
      missing: 0,
      ...summarize(samples),
    });
  }
  return;
}
