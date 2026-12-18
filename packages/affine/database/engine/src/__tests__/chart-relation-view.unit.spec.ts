import { computed, signal } from '@preact/signals-core';
import { describe, expect, it, vi } from 'vitest';

import {
  calculateChart,
  resolveChartPoint,
  type ChartQuery,
} from '../core/chart/index.js';
import { fixture } from './view-calculation-fixture.js';

const base = { version: 1, viewId: 'v', sourceId: 'stock' } as const;
const sum = { operation: 'sum', propertyId: 'qty' } as const;
const graph = { ...base, type: 'graph', relationId: 'links' } as const;
const chord = { ...graph, type: 'chord' } as const;
const inputs: [ChartQuery, string[]][] = [
  [{ ...base, type: 'pie', groupBy: 'team', measure: sum }, ['qty', 'team']],
  [
    {
      ...base,
      type: 'treemap',
      groupBy: 'team',
      subGroupBy: 'district',
      measure: sum,
    },
    ['qty', 'team', 'district'],
  ],
  [{ ...base, type: 'scatter', xId: 'qty', yId: 'cost' }, ['qty', 'cost']],
  [{ ...base, type: 'quadrant', xId: 'qty', yId: 'cost' }, ['qty', 'cost']],
  [
    { ...base, type: 'boxplot', groupBy: 'team', propertyId: 'qty' },
    ['team', 'qty'],
  ],
  [graph, ['links']],
  [chord, ['links']],
  [
    { ...base, type: 'sankey', fromId: 'team', toId: 'district', measure: sum },
    ['qty', 'team', 'district'],
  ],
  [{ ...base, type: 'sankey', stageId: 'team', measure: sum }, ['qty', 'team']],
];

type Item = { id: string; title: string };

function linkedFixture(self = true) {
  // The actual hidden-column filter admits 0 and 5, never 1.
  const context = fixture(6);
  const { columns, dataSource } = context;
  const targetId = self ? 'stock' : 'other';
  const sources$ = signal([{ id: targetId, title: 'Projects' }]);
  const targets = signal<Item[] | undefined>([
    { id: '0', title: 'Paris' },
    { id: '1', title: 'Hidden by filter' },
  ]);
  const rows$ = vi.fn((_sourceId: string) => targets);
  const relationHost = { currentSourceId: 'stock', sources$, rows$ };
  const sourceTitle = signal('Montréal');
  const links = signal(['0', '1', 'secret']);
  const { propertyTypeGet, propertyMetaGet, propertyDataGet, cellValueGet } =
    dataSource;
  // Inject the JSON facades of the hosted relation and title columns.
  // The engine cannot depend on the block package for their definitions.
  columns.value = [...columns.value, 'links', 'name'];
  Object.assign(dataSource, {
    relationHost,
    propertyTypeGet: (id: string) => {
      if (id === 'name') return 'title';
      if (id === 'links') return 'relation';
      return propertyTypeGet(id);
    },
    propertyDataGet: (id: string) =>
      id !== 'links'
        ? propertyDataGet()
        : self
          ? { sourceId: targetId }
          : { reverseOf: { sourceId: targetId, propertyId: 'forward' } },
    propertyMetaGet: (type: string) => {
      if (type !== 'title' && type !== 'relation') return propertyMetaGet(type);
      return {
        config: {
          rawValue: { toJson: ({ value }: { value: unknown }) => value },
        },
      };
    },
    cellValueGet: (rowId: string, id: string) => {
      if (id === 'name') return rowId === '5' ? sourceTitle.value : 'Paris';
      if (id === 'links') return rowId === '5' ? links.value : [];
      return cellValueGet(rowId, id);
    },
  });
  return { ...context, targets, sources$, sourceTitle, links, relationHost };
}

describe('advanced chart view projection', () => {
  it.each(inputs)(
    'checks dependencies for $type before reading cells',
    (query, ids) => {
      const { view, status, dataSource } = fixture();
      status.value = 'incomplete';
      expect(calculateChart(view, query)).toEqual({ status: 'incomplete' });
      expect(dataSource.calculationStatus).toHaveBeenCalledWith([
        ...ids,
        'open',
      ]);
      expect(dataSource.cellValueGet).not.toHaveBeenCalled();
    }
  );

  it.each([graph, chord])(
    'intersects $type targets with live self-relation membership',
    query => {
      const { view, closed, targets } = linkedFixture();
      const result = computed(() => calculateChart(view, query));
      const first = result.value;
      if (first.status !== 'ready') throw Error('Expected a readable link');
      expect(first.points).toMatchObject([
        {
          rowIds: ['5'],
          link: { sourceLabel: 'Montréal', targetLabel: 'Paris' },
        },
      ]);
      expect(JSON.stringify(first)).not.toContain('secret');
      expect(JSON.stringify(first)).not.toContain('Hidden by filter');
      const key = first.points[0]?.key;
      if (!key) throw Error('Missing link');
      closed.value = true;
      expect(result.value).toMatchObject({ status: 'empty', points: [] });
      expect(resolveChartPoint(view, query, key)).toBeUndefined();
      closed.value = false;
      targets.value = [];
      expect(result.value).toMatchObject({ status: 'empty', points: [] });
      expect(resolveChartPoint(view, query, key)).toBeUndefined();
    }
  );

  it('uses the foreign mirror target and drops the diagram while access is pending or revoked', () => {
    const { view, targets, sources$, relationHost } = linkedFixture(false);
    const result = computed(() => calculateChart(view, chord));
    targets.value = undefined;
    expect(result.value).toEqual({ status: 'loading' });
    expect(relationHost.rows$).toHaveBeenCalledWith('other');
    targets.value = [{ id: 'secret', title: 'Tokyo' }];
    expect(result.value).toMatchObject({
      status: 'ready',
      points: [{ link: { sourceLabel: 'Montréal', targetLabel: 'Tokyo' } }],
    });
    sources$.value = [];
    expect(result.value).toEqual({ status: 'unavailable' });
  });

  it('discards all edges if one relation is pending, fails or loses its host', () => {
    const { view, dataSource, relationHost } = linkedFixture();
    const cell = signal('ready');
    Object.assign(dataSource, {
      cellStatus: (rowId: string, id: string) =>
        rowId === '5' && id === 'links' ? cell.value : 'ready',
    });
    const result = computed(() => calculateChart(view, chord));
    expect(result.value.status).toBe('ready');
    cell.value = 'pending';
    expect(result.value).toEqual({ status: 'loading' });
    cell.value = 'error';
    expect(result.value).toEqual({ status: 'error' });
    relationHost.rows$.mockImplementation(() => {
      throw Error('offline');
    });
    cell.value = 'ready';
    expect(result.value).toEqual({ status: 'unavailable' });
  });

  it('never promotes an id to a label', () => {
    const { view, targets, sourceTitle } = linkedFixture(false);
    targets.value = [{ id: 'secret', title: 'secret' }];
    sourceTitle.value = '5';
    expect(calculateChart(view, graph)).toMatchObject({
      status: 'ready',
      points: [{ link: { sourceLabel: '', targetLabel: '' } }],
    });
  });

  it('requires a relation column, a target and a responding host', () => {
    const { view, dataSource, relationHost } = linkedFixture();
    expect(calculateChart(view, { ...chord, relationId: 'team' })).toEqual({
      status: 'invalid',
      reason: 'incompatible-property',
    });
    Object.assign(dataSource, { relationHost: undefined });
    expect(calculateChart(view, graph)).toEqual({ status: 'unavailable' });
    Object.assign(dataSource, { relationHost, propertyDataGet: () => ({}) });
    expect(calculateChart(view, graph)).toEqual({ status: 'unavailable' });
  });
});
