import type { ChartPoint, ChartResult, ChartRows } from './types.js';

export type Rows = Extract<ChartRows, { status: 'ready' }>;
export type Complete = Extract<ChartResult, { points: ChartPoint[] }>;
export type Failure = Exclude<ChartResult, Complete>;
export type Category = string | boolean | null;

export const isCategory = (rows: Rows, id: string) => {
  const kind = rows.kind(id);
  return kind === 'tag' || kind === 'boolean';
};

/** undefined means a malformed cell, null means a blank category. */
export function categoryOf(
  rows: Rows,
  id: string,
  value: unknown
): Category | undefined {
  if (value == null) return null;
  const kind = rows.kind(id);
  if (
    (kind === 'tag' && typeof value === 'string') ||
    (kind === 'boolean' && typeof value === 'boolean')
  )
    return value;
  return;
}

export function categoryLabel(rows: Rows, id: string, value: Category) {
  return typeof value === 'string' ? (rows.label?.(id, value) ?? value) : null;
}

/** A node or parent label is text even on a boolean branch. */
export function nodeLabel(rows: Rows, id: string, value: Category) {
  return (
    categoryLabel(rows, id, value) ??
    (value === null ? '—' : (rows.label?.(id, String(value)) ?? String(value)))
  );
}
