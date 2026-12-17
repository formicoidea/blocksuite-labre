/** Chart and table use the same live filtered view, including its hidden inputs. */
import { computed } from '@preact/signals-core';
import { describe, expect, it } from 'vitest';

import { calculateView } from '../core/statistics/view-calculation.js';
import { viewValuesStatus } from '../core/statistics/view-status.js';
import { propertyModelPresets } from '../property-presets/pure-index.js';
import { fixture, query } from './view-calculation-fixture.js';

describe('complete view calculations', () => {
  it('uses the entire authorized source, and never reports the visible page as a total', () => {
    for (const [size, expected] of [
      [1200, 240],
      [900, 180],
    ] as const) {
      const { count, closed, rows$, status } = fixture(size);
      expect(count.value).toMatchObject({ status: 'ready', value: expected });
      closed.value = true;
      expect(count.value).toMatchObject({
        status: 'ready',
        value: expected - 1,
      });
      status.value = 'incomplete';
      rows$.value = rows$.value.slice(0, 50);
      expect(count.value).toEqual({ status: 'incomplete' });
    }
  }, 10000);

  it('drops all old results on loss of access, including contributors and groups', () => {
    const { count, status, dataSource } = fixture();
    expect(count.value).toMatchObject({ value: 4 });
    dataSource.cellValueGet.mockClear();
    dataSource.valuesState$.value = { status: 'loading', since: 0 };
    expect(count.value).toEqual({ status: 'loading' });
    status.value = 'unavailable';
    expect(count.value).toEqual({ status: 'unavailable' });
    status.value = 'error';
    expect(count.value).toEqual({ status: 'error' });
    expect(dataSource.cellValueGet).not.toHaveBeenCalled();
  });

  it('retains zero, skips blanks and uses the hidden filter and the grouping property as dependencies', () => {
    const { view, dataSource, first } = fixture();
    const average = computed(() =>
      calculateView(view, {
        ...query,
        measure: { operation: 'average', propertyId: 'qty' },
        groupBy: 'team',
      })
    );
    expect(average.value).toEqual({
      status: 'ready',
      value: 25 / 3,
      rowIds: ['0', '5', '10', '15'],
      groups: [
        { key: null, value: 0, rowIds: ['0'] },
        { key: '__proto__', value: 12.5, rowIds: ['5', '10', '15'] },
      ],
    });
    expect(dataSource.calculationStatus).toHaveBeenCalledWith([
      'qty',
      'team',
      'open',
    ]);
    first.value = 5;
    expect(average.value).toMatchObject({ value: 10 });
    first.value = Infinity;
    expect(average.value).toEqual({ status: 'error' });
  });

  it.each([
    ['sum', 25],
    ['max', 15],
    ['min', 0],
  ] as const)(
    'calculates %s and rejects changed or missing inputs',
    (operation, expected) => {
      const { view, qtyType, columns } = fixture();
      const result = computed(() =>
        calculateView(view, {
          ...query,
          measure: { operation, propertyId: 'qty' },
        })
      );
      expect(result.value).toMatchObject({ value: expected });
      qtyType.value = 'date';
      expect(result.value).toEqual({ status: 'invalid' });
      qtyType.value = 'number';
      columns.value = ['qty', 'team'];
      expect(result.value).toEqual({ status: 'invalid' });
    }
  );

  it('does not group by a list or use a stale source, view or frozen membership', () => {
    const { view, count, sourceId, currentViewId$, qtyType } = fixture();
    qtyType.value = propertyModelPresets.multiSelectPropertyModelConfig.type;
    expect(calculateView(view, { ...query, groupBy: 'qty' })).toEqual({
      status: 'invalid',
    });
    view.lockRows(true);
    expect(count.value).toEqual({ status: 'incomplete' });
    view.lockRows(false);
    sourceId.value = 'another';
    expect(count.value).toEqual({ status: 'unavailable' });
    sourceId.value = 'stock';
    currentViewId$.value = 'other';
    expect(count.value).toEqual({ status: 'unavailable' });
  });

  it('withholds the count when a hidden filter no longer fits the schema', () => {
    const { openType, count, currentFilter } = fixture();
    expect(count.value).toMatchObject({ value: 4 });
    openType.value = 'text';
    expect(count.value).toEqual({ status: 'invalid' });
    openType.value = 'checkbox';
    expect(count.value).toMatchObject({ value: 4 });
    // Switching from equal to isEmpty leaves the old operand in saved filters.
    currentFilter.value = {
      type: 'group',
      op: 'and',
      conditions: [
        {
          type: 'filter',
          left: { type: 'ref', name: 'qty' },
          function: 'isEmpty',
          args: [{ type: 'literal', value: 5 }],
        },
      ],
    };
    expect(count.value).toMatchObject({ status: 'ready', value: 1 });
    for (const name of ['unknown', 'equal']) {
      currentFilter.value = {
        type: 'group',
        op: 'and',
        conditions: [
          {
            type: 'filter',
            left: { type: 'ref', name: 'qty' },
            function: name,
            args: [],
          },
        ],
      };
      expect(count.value).toEqual({ status: 'invalid' });
    }
  });

  it('handles implicit readiness, filter changes, empty sets and duplicate rows', () => {
    const { view, count, dataSource, currentFilter, rows$ } = fixture(4);
    Reflect.deleteProperty(dataSource, 'calculationStatus');
    expect(count.value).toMatchObject({ value: 1 });
    currentFilter.value = { type: 'group', op: 'and', conditions: [] };
    expect(count.value).toMatchObject({ value: 4 });
    rows$.value = ['0', '0'];
    expect(count.value).toEqual({ status: 'incomplete' });
    rows$.value = [];
    expect(count.value).toEqual({
      status: 'empty',
      value: 0,
      rowIds: [],
      groups: [],
    });
    expect(
      calculateView(view, {
        ...query,
        measure: { operation: 'average', propertyId: 'qty' },
      })
    ).toEqual({
      status: 'empty',
      value: null,
      rowIds: [],
      groups: [],
    });
  });
});

// A group's count and a column's footer describe the rows on screen. They
// once read the definitive status and showed the pending mark during every
// cell edit (`lockRows`), and forever under a stored unfinished filter,
// which `evalFilter` lets rows through.
describe('the counts of the rows on screen', () => {
  it('keep their numbers while a cell is edited; the definitive count waits', () => {
    const { view, count } = fixture();
    view.lockRows(true);
    expect(viewValuesStatus(view, ['qty'])).toBe('ready');
    expect(count.value).toEqual({ status: 'incomplete' });
  });

  it('keep their numbers under a text filter without operand; the definitive count refuses it', () => {
    const { view, count, currentFilter, qtyType } = fixture();
    qtyType.value = 'text';
    currentFilter.value = {
      type: 'group',
      op: 'and',
      conditions: [
        {
          type: 'filter',
          left: { type: 'ref', name: 'qty' },
          function: 'contains',
          args: [],
        },
      ],
    };
    expect(viewValuesStatus(view, ['team'])).toBe('ready');
    expect(count.value).toEqual({ status: 'invalid' });
  });

  it('still wait for the data and refuse a property gone from the schema', () => {
    const { view, status, columns } = fixture();
    status.value = 'loading';
    expect(viewValuesStatus(view, ['qty'])).toBe('loading');
    status.value = 'ready';
    columns.value = ['open', 'team'];
    expect(viewValuesStatus(view, ['qty'])).toBe('invalid');
  });
});
