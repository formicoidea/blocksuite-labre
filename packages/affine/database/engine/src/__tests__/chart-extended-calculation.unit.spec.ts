/** Dashboard P3: every renderer and its data table consume these same points.
 * No partial query may leak contributors from a prior authorized result. */
import { describe, expect, it, vi } from 'vitest';

import {
  calculateChartRows,
  chartReadingsFor,
  parseChartQuery,
  type ChartQuery,
  type ChartReadings,
  type ChartRows,
} from '../core/chart/index.js';
import type { TimeSeries } from '../core/time-series/types.js';

const scope = { version: 1, viewId: 'v', sourceId: 's' } as const;
const count = { operation: 'count-all' } as const;
const sum = { operation: 'sum', propertyId: 'amount' } as const;
const flow = {
  ...scope,
  type: 'sankey',
  measure: sum,
  fromId: 'stage',
  toId: 'phase',
} as const;
const history = {
  ...scope,
  type: 'sankey',
  measure: sum,
  stageId: 'stage',
} as const;
const relation = { ...scope, type: 'graph', relationId: 'next' } as const;
const tree = {
  ...scope,
  type: 'treemap',
  measure: sum,
  groupBy: 'stage',
  subGroupBy: 'phase',
} as const;
const pie = { ...scope, type: 'pie', groupBy: 'stage', measure: sum } as const;
const scatter = { ...scope, type: 'scatter', xId: 'amount', yId: 'y' } as const;
const box = {
  ...scope,
  type: 'boxplot',
  propertyId: 'amount',
  groupBy: 'stage',
} as const;
type Rows = Extract<ChartRows, { status: 'ready' }>;
const kind: Rows['kind'] = id => {
  if (id === 'stage' || id === 'phase') return 'tag';
  if (id === 'done') return 'boolean';
  if (id === 'amount' || id === 'y') return 'number';
  if (id === 'next') return 'relation';
  return;
};
function source(data: Record<string, Record<string, unknown>>): Rows {
  return {
    status: 'ready',
    rowIds: Object.keys(data),
    kind,
    label: (_, category) => category.toUpperCase(),
    cell: (row, id) => data[row]?.[id],
    title: row => 'Item ' + row,
  };
}
const rows = source({
  r: { stage: 'a', phase: 'a', amount: 3, done: false },
  s: { stage: 'a', phase: 'a', amount: 0, done: false },
  t: { stage: 'b', phase: 'a', amount: 4, done: true },
  u: { stage: 'a', phase: 'b', amount: 1, done: true },
});

describe('extended chart intent', () => {
  it('removes empty opposite-mode keys so a current flow never requests readings', () => {
    const current = parseChartQuery({ ...flow, stageId: undefined });
    expect(current).toStrictEqual(flow);
    expect(
      parseChartQuery({ ...history, fromId: undefined, toId: undefined })
    ).toStrictEqual(history);
    if (!current) throw Error('missing configuration');
    expect(calculateChartRows(rows, current)).toMatchObject({
      status: 'ready',
    });
  });
  it('refuses stale data even if the host loses access while resolving the measure type', () => {
    expect(
      calculateChartRows(
        {
          ...rows,
          kind: () => {
            throw Error('expired');
          },
        },
        pie
      )
    ).toEqual({ status: 'error' });
  });
  it.each([
    pie,
    tree,
    scatter,
    { ...scatter, type: 'quadrant' },
    box,
    relation,
    { ...relation, type: 'chord' },
    flow,
    history,
  ])('keeps only the configuration for $type', query => {
    expect(
      parseChartQuery({
        ...query,
        points: [{ value: 1 }],
        title: 'stale',
        rowIds: ['secret'],
      })
    ).toEqual(query);
  });

  it.each([
    { ...flow, stageId: 'stage' },
    { ...flow, toId: flow.fromId },
    { ...history, measure: { ...sum, operation: 'average' } },
    { ...history, stageId: '' },
    { ...scatter, yId: scatter.xId },
    { ...box, threshold: { value: 1, label: 'x', accent: 'blue' } },
    { ...tree, subGroupBy: tree.groupBy },
    { ...relation, relationId: '' },
  ])('rejects ambiguous or unsupported $type', query => {
    expect(parseChartQuery(query)).toBeUndefined();
  });

  it.each([pie, tree, scatter, box, relation, flow, history])(
    'drops all points and ids on an incomplete $type source',
    query => {
      expect(calculateChartRows({ status: 'incomplete' }, query)).toEqual({
        status: 'incomplete',
      });
      expect(
        calculateChartRows({ ...rows, rowIds: ['r', 'r'] }, query)
      ).toEqual({ status: 'incomplete' });
    }
  );
});

describe('slices and nested groups', () => {
  it('shares a single measure per pie slice, with explicit zeros and missing counts', () => {
    expect(calculateChartRows(rows, pie)).toMatchObject({
      status: 'ready',
      points: [
        { label: 'A', value: 4, missing: 0, rowIds: ['r', 's', 'u'] },
        { label: 'B', value: 4, missing: 0, rowIds: ['t'] },
      ],
    });
    expect(
      calculateChartRows(
        source({ a: { stage: 'a', amount: 3 }, b: { stage: 'a' } }),
        pie
      )
    ).toMatchObject({ points: [{ value: 3, missing: 1 }] });
  });
  it('retains the parent identity even with identical labels and repeated leaves', () => {
    const result = calculateChartRows({ ...rows, label: () => 'Same' }, tree);
    if (result.status !== 'ready') throw Error('missing tree');
    expect(result.points).toMatchObject([
      { parentLabel: 'Same', label: 'Same', value: 3, rowIds: ['r', 's'] },
      { parentLabel: 'Same', label: 'Same', value: 4, rowIds: ['t'] },
      { parentLabel: 'Same', label: 'Same', value: 1, rowIds: ['u'] },
    ]);
    expect(new Set(result.points.map(p => p.parentKey)).size).toBe(2);
    expect(new Set(result.points.map(p => p.key)).size).toBe(3);
  });
  it.each([pie, tree, flow])(
    'refuses negative and all-zero $type areas and over-budget grouping',
    query => {
      for (const amount of [0, -5])
        expect(
          calculateChartRows(
            source({ a: { stage: 'a', phase: 'b', amount } }),
            query
          )
        ).toEqual({ status: 'invalid', reason: 'positive-total' });
      expect(calculateChartRows(rows, { ...query, maxGroups: 1 })).toEqual({
        status: 'invalid',
        reason: 'too-many-groups',
      });
    }
  );
});

describe('numeric views', () => {
  it('lets the renderer localize an untitled point without revealing an identifier', () => {
    const data = source({ row: { amount: 4, y: 3 } });
    expect(
      calculateChartRows({ ...data, title: () => '' }, scatter)
    ).toMatchObject({ points: [{ label: null }] });
  });
  it.each(['scatter', 'quadrant'] as const)(
    'keeps negative coordinates and both zeros on %s',
    type => {
      const data = source({
        a: { amount: -4, y: 0 },
        b: { amount: 0, y: -1 },
        c: { amount: 3 },
        d: { amount: Infinity, y: 2 },
      });
      expect(calculateChartRows(data, { ...scatter, type })).toMatchObject({
        status: 'ready',
        points: [
          { label: 'Item a', xy: [-4, 0], rowIds: ['a'] },
          { label: 'Item b', xy: [0, -1], rowIds: ['b'] },
        ],
        excluded: [
          { rowId: 'c', reason: 'missing-value' },
          { rowId: 'd', reason: 'invalid-value' },
        ],
      });
    }
  );
  it('interpolates quartiles, reports observed whiskers, and retains outlier contributors', () => {
    const data = source({
      a: { stage: 'small', amount: 1 },
      b: { stage: 'small', amount: 4 },
      c: { stage: 'small', amount: 3 },
      d: { stage: 'small', amount: 100 },
      e: { stage: 'small', amount: 2 },
      f: { stage: 'small', amount: -100 },
      g: { stage: 'one', amount: 0 },
      h: { stage: 'one' },
    });
    expect(calculateChartRows(data, box)).toMatchObject({
      status: 'ready',
      points: [
        {
          label: 'SMALL',
          value: 2.5,
          box: [1, 1.25, 2.5, 3.75, 4],
          outliers: [
            { value: -100, rowId: 'f' },
            { value: 100, rowId: 'd' },
          ],
          rowIds: ['a', 'b', 'c', 'd', 'e', 'f'],
        },
        { label: 'ONE', box: [0, 0, 0, 0, 0], outliers: [], rowIds: ['g'] },
      ],
      excluded: [{ rowId: 'h', reason: 'missing-value' }],
    });
  });
  it.each([box, pie, scatter, tree, relation, flow])(
    'rejects an incompatible $type field before reading rows',
    query => {
      const cell = vi.fn();
      expect(
        calculateChartRows({ ...rows, kind: () => undefined, cell }, query)
      ).toEqual({ status: 'invalid', reason: 'incompatible-property' });
      expect(cell).not.toHaveBeenCalled();
    }
  );
});

describe('relations and static transitions', () => {
  it.each(['graph', 'chord'] as const)(
    'draws one directed link per authorized %s relation, with homonyms kept distinct',
    type => {
      const data: Rows = {
        ...rows,
        rowIds: ['r'],
        cell: () => ['hidden'],
        title: () => 'Same',
        relations: () => [
          { id: 's', title: 'Same' },
          { id: 's', title: 'Same' },
          { id: 't', title: 'Same' },
        ],
      };
      const query: ChartQuery = { ...relation, type };
      const result = calculateChartRows(data, query);
      if (result.status !== 'ready') throw Error('missing links');
      expect(result.points).toMatchObject([
        {
          value: 1,
          rowIds: ['r'],
          link: { sourceLabel: 'Same', targetLabel: 'Same' },
        },
        {
          value: 1,
          rowIds: ['r'],
          link: { sourceLabel: 'Same', targetLabel: 'Same' },
        },
      ]);
      expect(result.points[0]?.link?.target).not.toBe(
        result.points[1]?.link?.target
      );
      expect(JSON.stringify(result)).not.toContain('hidden');
      expect(calculateChartRows(rows, query)).toEqual({
        status: 'unavailable',
      });
      expect(calculateChartRows(data, { ...query, maxGroups: 1 })).toEqual({
        status: 'invalid',
        reason: 'too-many-groups',
      });
    }
  );
  it('groups transitions, keeps zero contributors, and separates equal names on opposite sides', () => {
    const result = calculateChartRows(rows, flow);
    if (result.status !== 'ready') throw Error('missing flows');
    expect(result.points).toMatchObject([
      {
        value: 3,
        rowIds: ['r', 's'],
        link: { sourceLabel: 'A', targetLabel: 'A' },
      },
      { value: 4, rowIds: ['t'], link: { sourceLabel: 'B', targetLabel: 'A' } },
      { value: 1, rowIds: ['u'], link: { sourceLabel: 'A', targetLabel: 'B' } },
    ]);
    expect(result.points[0]?.link?.source).not.toBe(
      result.points[0]?.link?.target
    );
    expect(
      calculateChartRows(rows, { ...flow, measure: count, toId: 'done' })
    ).toMatchObject({ points: [{ value: 2 }, { value: 1 }, { value: 1 }] });
  });
});

const snapshots: TimeSeries = {
  sourceId: 's',
  enabled: true,
  version: 1,
  revision: 7,
  axis: { kind: 'relative' },
  step: { unit: 'day', amount: 1 },
  properties: [
    { id: 'stage', type: 'select' },
    { id: 'amount', type: 'number' },
  ],
  periods: [
    {
      id: 'p0',
      position: 0,
      label: 'First',
      rowIds: ['r', 's', 't'],
      observations: [
        { rowId: 'r', values: { stage: 'start', amount: 33 } },
        { rowId: 's', values: { stage: 'start', amount: 4 } },
        { rowId: 't', values: { stage: 'private' } },
      ],
    },
    {
      id: 'p1',
      position: 2,
      label: 'Next',
      rowIds: ['r', 's', 't'],
      observations: [
        { rowId: 'r', values: { stage: 'step', amount: 5 } },
        { rowId: 't', values: { stage: 'private' } },
      ],
    },
    {
      id: 'p2',
      position: 6,
      label: 'Last',
      rowIds: ['r', 's', 't'],
      observations: [
        { rowId: 'r', values: { stage: 'start', amount: 2 } },
        { rowId: 's', values: { stage: 'end', amount: 10 } },
        { rowId: 't', values: { stage: 'private' } },
      ],
    },
  ],
  receipts: [],
};
const authorized: Rows = {
  ...rows,
  rowIds: ['r', 's'],
  cell: () => {
    throw Error('no present-day fallback');
  },
};
const read = () => {
  const projection = chartReadingsFor(snapshots, { canRead: () => true });
  if (projection.status !== 'ready') throw Error('missing readings');
  return projection;
};
describe('time-ordered Sankey', () => {
  it('drops incomplete transitions across absences and preserves an unchanged category on re-entry', () => {
    const readings = read();
    const category = (id: string, row: string) =>
      id === 'p1' && row === 'r' ? undefined : 'a';
    const result = calculateChartRows(
      authorized,
      { ...history, measure: count },
      { ...readings, category }
    );
    if (result.status !== 'ready') throw Error('missing transitions');
    expect(result.points).toMatchObject([
      { value: 1, rowIds: ['s'] },
      { value: 1, rowIds: ['s'] },
    ]);
    expect(result.points[0]?.link?.source).not.toBe(
      result.points[0]?.link?.target
    );
    expect(result.excluded).toEqual([{ rowId: 'r', reason: 'missing-value' }]);
  });
  it('rejects a partial grouping and oversized products before accessing observations', () => {
    const projection = read();
    expect(
      calculateChartRows(authorized, { ...history, maxGroups: 1 }, projection)
    ).toEqual({ status: 'invalid', reason: 'too-many-groups' });
    const category = vi.fn(projection.category);
    const rowIds = Array.from({ length: 5_001 }, (_, i) => String(i));
    expect(
      calculateChartRows({ ...authorized, rowIds }, history, {
        ...projection,
        category,
      })
    ).toEqual({ status: 'invalid', reason: 'too-many-groups' });
    expect(category).not.toHaveBeenCalled();
  });
  it('weights the arrival, preserves real gaps, and reads only the filtered rows in chronological order', () => {
    const readings = read();
    expect(readings.temporalPropertyIds).toEqual(['stage', 'amount']);
    const category = vi.fn(readings.category);
    const result = calculateChartRows(authorized, history, {
      ...readings,
      periods: [...readings.periods].reverse(),
      category,
    });
    if (result.status !== 'ready') throw Error('missing flow');
    expect(result).toMatchObject({
      revision: 7,
      axisKind: 'relative',
      points: [
        {
          value: 5,
          readingId: 'p1',
          rowIds: ['r'],
          link: {
            arrivalIndex: 1,
            sourceLabel: 'First · START',
            targetLabel: 'Next · STEP',
          },
        },
        {
          value: 2,
          readingId: 'p2',
          rowIds: ['r'],
          link: {
            arrivalIndex: 2,
            sourceLabel: 'Next · STEP',
            targetLabel: 'Last · START',
          },
        },
      ],
      excluded: [{ rowId: 's', reason: 'missing-value' }],
    });
    expect(result.points[0]?.link?.target).toBe(result.points[1]?.link?.source);
    expect(result.points[0]?.link?.source).not.toBe(
      result.points[1]?.link?.target
    );
    expect(JSON.stringify(result)).not.toContain('private');
    expect(category.mock.calls.map(([id, row]) => [id, row])).toEqual([
      ['p0', 'r'],
      ['p0', 's'],
      ['p1', 'r'],
      ['p1', 's'],
      ['p2', 'r'],
      ['p2', 's'],
    ]);
  });
  it('counts valid transitions even without a weight, and never bridges a missing observation', () => {
    const readings = { ...read(), value: vi.fn(() => null) };
    expect(
      calculateChartRows(authorized, { ...history, measure: count }, readings)
    ).toMatchObject({ points: [{ value: 1 }, { value: 1 }] });
    expect(readings.value).not.toHaveBeenCalled();
    expect(calculateChartRows(authorized, history, readings)).toMatchObject({
      status: 'empty',
      points: [],
    });
  });
  it('clears every point on a stale source, denied category or failed measurement', () => {
    const denied = chartReadingsFor(snapshots, {
      canRead: (row, id) => row !== 's' || id !== 'stage',
    });
    const calculate = (readings: ChartReadings) =>
      calculateChartRows(authorized, history, readings);
    expect(calculate(denied)).toEqual({ status: 'unavailable' });
    expect(calculate({ ...read(), sourceId: 'other' })).toEqual({
      status: 'unavailable',
    });
    expect(calculate({ ...read(), category: undefined })).toEqual({
      status: 'invalid',
      reason: 'incompatible-property',
    });
    expect(
      calculate({
        ...read(),
        value: () => {
          throw Error('failed');
        },
      })
    ).toEqual({ status: 'error' });
    expect(calculate({ ...read(), value: () => undefined })).toEqual({
      status: 'incomplete',
    });
    expect(
      calculate({
        ...read(),
        periods: [snapshots.periods[0], snapshots.periods[0]].filter(
          p => p !== undefined
        ),
      })
    ).toEqual({ status: 'incomplete' });
  });
});
