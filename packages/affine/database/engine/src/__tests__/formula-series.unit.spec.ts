import { describe, expect, it } from 'vitest';
import {
  compileFormula,
  evaluateFormula,
  formulaSeriesProperty,
  formulaUsesSeries,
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

describe('reading functions in a regular formula column', () => {
  const properties = [{ id: 'quantity', name: 'Stock', temporal: true }];
  function compute(
    expression: string,
    values: (number | null | undefined)[],
    length = values.length
  ) {
    const compiled = compileFormula(expression, properties);
    if (compiled.status === 'error') return compiled;
    expect(compiled.definition.dependencies).toEqual(['quantity']);
    expect(formulaUsesSeries(compiled.definition)).toBe(true);
    return evaluateFormula(compiled.definition, {
      properties: [{ ...properties[0]!, name: 'Renamed' }],
      rowId: 'item',
      read: () => values[length - 1],
      history: (property, rowId) =>
        property === 'quantity' && rowId === 'item'
          ? { length, valueAt: index => values[index] }
          : undefined,
    });
  }

  it.each([
    ['previous', [40, 35], 40],
    ['previous', [40], null],
    ['change', [40, 35], -5],
    ['change', [40, 35, null], null],
    ['relativeChange', [40, 35], -0.125],
    ['relativeChange', [0, 35], null],
    ['cumulativeFlow', [2], 2],
    ['cumulativeFlow', [2, 0], 2],
    ['cumulativeFlow', [2, 0, 3], 5],
    ['cumulativeFlow', [2, null], null],
  ] as const)('%s follows the selected period in %j', (fn, values, value) => {
    expect(compute(fn + '(prop("Stock"))', [...values])).toEqual({
      status: 'ready',
      value,
    });
  });

  it('keeps the window in readings and reports gaps next to the numeric result', () => {
    const values = [40, 35, null];
    const mean = 'movingAverage(prop("Stock"), 2)';
    expect(compute(mean, values, 2)).toEqual({
      status: 'ready',
      value: 37.5,
      coverage: { measured: 2, expected: 2 },
    });
    expect(compute(mean, values)).toEqual({
      status: 'ready',
      value: 35,
      coverage: { measured: 1, expected: 2 },
    });
    expect(compute(mean, [null, null])).toEqual({
      status: 'ready',
      value: null,
      coverage: { measured: 0, expected: 2 },
    });
    expect(compute('prop("Stock").movingAverage(3) * 2', [0, 5])).toEqual({
      status: 'ready',
      value: 5,
      coverage: { measured: 2, expected: 2 },
    });
    expect(compute('measuredCount(prop("Stock"),3)', [0, null, 5])).toEqual({
      status: 'ready',
      value: 2,
    });
    expect(compute('periodCount(prop("Stock"),8)', [0, null, 5])).toEqual({
      status: 'ready',
      value: 3,
    });
    expect(
      compute(
        'movingAverage(prop("Stock"),3) - movingAverage(prop("Stock"),1)',
        [0, null, 5]
      )
    ).toEqual({ status: 'ready', value: -2.5 });
  });

  it('does not use a later value, an unrelated row or a partial read', () => {
    expect(compute('change(prop("Stock"))', [42, 35, 99], 2)).toEqual({
      status: 'ready',
      value: -7,
    });
    expect(
      compute('movingAverage(prop("Stock"), 2)', [undefined, 35])
    ).toMatchObject({
      status: 'error',
      error: { code: 'unavailable' },
    });
    const compiled = compileFormula('previous(prop("Stock"))', properties);
    if (compiled.status !== 'ready')
      throw new Error('Expected compiled formula');
    expect(
      evaluateFormula(compiled.definition, {
        properties,
        rowId: 'item',
        read: () => 0,
      })
    ).toMatchObject({
      status: 'error',
      error: { code: 'unavailable' },
    });
    const ordinary = compileFormula('"previous(prop)"');
    expect(
      ordinary.status === 'ready' && formulaUsesSeries(ordinary.definition)
    ).toBe(false);
  });

  it.each([
    'previous(4)',
    'change(prop("Stock") * 2)',
    'change(prop("Stock").prop("Stock"))',
    'movingAverage(prop("Stock"), 0)',
    'movingAverage(prop("Stock"),1.5)',
    'periodCount(prop("Stock"),prop("Stock"))',
    'measuredCount(prop("Stock"))',
    'cumulativeFlow(prop("Stock"),2)',
  ])('refuses invalid history syntax %s', expression => {
    expect(compileFormula(expression, properties).status).toBe('error');
  });

  it('rejects a known common property even if a stored formula claims it is tracked', () => {
    const common = [{ ...properties[0]!, temporal: false }];
    expect(compileFormula('change(prop("Stock"))', common)).toMatchObject({
      status: 'error',
      error: { code: 'type' },
    });
    expect(
      evaluateFormula(
        {
          version: 1,
          expression: 'previous(propId("quantity"))',
          dependencies: [],
        },
        {
          properties: common,
          rowId: 'item',
          read: () => 5,
          history: () => ({ length: 2, valueAt: () => 42 }),
        }
      )
    ).toMatchObject({ status: 'error', error: { code: 'type' } });
  });
});
