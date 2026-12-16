import { describe, expect, it } from 'vitest';
import {
  compileFormula,
  evaluateFormula,
  formulaSeriesProperty,
  readFormulaSeriesMetric,
  type FormulaSeriesBinding,
  type FormulaSeriesMetric,
} from '../core/formula/index.js';
import type { TimeSeries } from '../core/time-series/types.js';

const makeState = (values: readonly (number | null)[]): TimeSeries => ({
  version: 1,
  sourceId: 'inventory',
  enabled: true,
  revision: 1,
  axis: { kind: 'relative' },
  step: { unit: 'millisecond', amount: 250 },
  receipts: [],
  properties: [{ id: 'count', type: 'number' }],
  periods: values.map((v, i) => ({
    id: 'p' + i,
    position: i * 250,
    rowIds: ['r1'],
    observations: v === null ? [] : [{ rowId: 'r1', values: { count: v } }],
  })),
});
const binding = (
  metric: FormulaSeriesMetric,
  kind: 'stock' | 'flow' = 'stock'
): FormulaSeriesBinding => ({
  sourceId: 'inventory',
  propertyId: 'count',
  kind,
  windowSize: 2,
  metric,
});
const reader = { canRead: () => true };
describe('time series properties in formulas', () => {
  it('computes a selected period again after a correction, rename or revocation', () => {
    const delta = binding('change');
    const property = formulaSeriesProperty(delta, 'Variation');
    const compiled = compileFormula('prop("Variation") * 12', [property]);
    if (compiled.status !== 'ready') throw new Error(compiled.error.code);
    let state = makeState([40, 35, null]);
    let permitted = true;
    const read = (id: string, row: string) =>
      id === property.id
        ? readFormulaSeriesMetric(
            state,
            { canRead: () => permitted },
            delta,
            row,
            'p1'
          )
        : undefined;
    const evaluate = () =>
      evaluateFormula(compiled.definition, {
        rowId: 'r1',
        properties: [formulaSeriesProperty(delta, 'Delta')],
        read,
      });
    expect(evaluate()).toEqual({ status: 'ready', value: -60 });
    state = makeState([42, 35, null]);
    expect(evaluate()).toEqual({ status: 'ready', value: -84 });
    permitted = false;
    expect(evaluate()).toMatchObject({
      status: 'error',
      error: { code: 'unavailable' },
    });
  });
  it('keeps gaps, zero denominators and window coverage distinct', () => {
    const state = makeState([0, 5, null, 7]);
    const read = (
      i: number,
      metric: FormulaSeriesMetric,
      kind: 'stock' | 'flow' = 'stock'
    ) =>
      readFormulaSeriesMetric(
        state,
        reader,
        binding(metric, kind),
        'r1',
        'p' + i
      );
    expect(read(1, 'previous')).toBe(0);
    expect(read(1, 'change')).toBe(5);
    expect(read(1, 'relativeChange')).toBeNull();
    expect(read(2, 'measured')).toBe(1);
    expect(read(2, 'expected')).toBe(2);
    expect(read(2, 'movingAverage')).toBe(5);
    expect(read(3, 'change')).toBeNull();
    expect(read(3, 'previous')).toBeNull();
    expect(read(3, 'cumulative')).toBeNull();
    expect(read(3, 'cumulative', 'flow')).toBe(12);
  });
  it('does not disclose removed members, unreadable properties or another source', () => {
    const state = makeState([40, 35]);
    const metric = binding('change');
    expect(
      readFormulaSeriesMetric(state, reader, metric, 'no-row', 'p1')
    ).toBeUndefined();
    expect(
      readFormulaSeriesMetric(
        state,
        { canRead: (_, id) => !id },
        metric,
        'r1',
        'p1'
      )
    ).toBeUndefined();
    expect(
      readFormulaSeriesMetric(
        state,
        reader,
        { ...metric, sourceId: 'other' },
        'r1',
        'p1'
      )
    ).toBeUndefined();
  });
});
