/**
 * Importing a view of another database (ADR 0035 amendment of 2026-10-14,
 * labre PRD REQ-DB-2): the copy reads this database's properties, never the
 * other's, and loses what pointed at an ignored property.
 *
 * What it would have caught:
 * - a copied filter, sort, grouping or column still naming the other
 *   database's property id: the view would filter on nothing, or the data
 *   view would draw a column with no property;
 * - a select condition keeping the other database's option ids, which no
 *   option here has (the condition would match nothing, silently);
 * - a manual row order or a group's card order naming the other database's
 *   rows;
 * - the counts the host's dialog shows ("2 filters removed") not matching
 *   what the copy lost;
 * - a template keeping the filters and sorts REQ-DB-4 leaves to one view;
 * - a chart other than number, bar, donut, line and map (pie, treemap,
 *   scatter, quadrant, boxplot, graph, chord, sankey, a map's display)
 *   keeping the other database's property ids.
 */
import type { DataSourcePickerProperty } from '@labre/affine-shared/services';
import { describe, expect, test } from 'vitest';

import {
  defaultMapping,
  remapView,
  viewTemplateData,
} from '../view-transfer/remap-view.js';

const from: DataSourcePickerProperty[] = [
  { id: 'title', name: 'Name', type: 'title' },
  {
    id: 's-status',
    name: 'Status',
    type: 'select',
    options: [
      { id: 'o-todo', value: 'To do' },
      { id: 'o-done', value: 'Done' },
      { id: 'o-lost', value: 'Lost' },
    ],
  },
  { id: 's-cost', name: 'Cost', type: 'number' },
  { id: 's-owner', name: 'Owner', type: 'text' },
];

const to: DataSourcePickerProperty[] = [
  { id: 'title', name: 'Title', type: 'title' },
  {
    id: 't-state',
    name: 'State',
    type: 'select',
    options: [
      { id: 'x-done', value: 'Done' },
      { id: 'x-todo', value: 'To do' },
    ],
  },
  { id: 't-cost', name: 'cost ', type: 'number' },
];

const condition = (name: string, value: unknown) => ({
  type: 'filter',
  left: { type: 'ref', name },
  function: 'is',
  args: [{ type: 'literal', value }],
});

const stored = {
  id: 'v-1',
  name: 'Board',
  mode: 'kanban',
  sourceId: 'their-source',
  openIn: 'center',
  columns: [
    { id: 'title', hide: false },
    { id: 's-status', hide: false },
    { id: 's-owner', hide: true },
    { id: 's-cost', hide: false },
  ],
  filter: {
    type: 'group',
    op: 'and',
    conditions: [
      condition('s-status', ['o-todo', 'o-lost']),
      condition('s-status', 'o-lost'),
      condition('s-owner', 'Ana'),
      {
        type: 'group',
        op: 'or',
        conditions: [condition('s-owner', 'Bo')],
      },
      condition('s-cost', 3),
    ],
  },
  sort: {
    sortBy: [
      { ref: { type: 'ref', name: 's-owner' }, desc: false },
      { ref: { type: 'ref', name: 's-cost' }, desc: true },
    ],
    manuallySort: ['their-row-1'],
  },
  groupBy: { type: 'groupBy', columnId: 's-status', name: 'select' },
  groupProperties: [
    { key: 'o-done', hide: true, manuallyCardSort: ['their-row-2'] },
  ],
  header: { titleColumn: 'title', iconColumn: 'type', coverColumn: 's-owner' },
};

const mapping = {
  title: 'title',
  's-status': 't-state',
  's-cost': 't-cost',
  's-owner': null,
};

describe('remapView chart references', () => {
  const origin = [
    ...from,
    { id: 's-date', name: 'Day', type: 'date' },
    { id: 's-other', name: 'Other', type: 'number' },
  ];
  const destination = [
    ...to,
    { id: 't-date', name: 'Day', type: 'date' },
    { id: 't-other', name: 'Other', type: 'number' },
  ];
  const bindings = { ...mapping, 's-date': 't-date', 's-other': 't-other' };
  const sum = { operation: 'sum', propertyId: 's-cost' };
  const boundSum = { operation: 'sum', propertyId: 't-cost' };
  const copy = (
    chart: Record<string, unknown>,
    map: Record<string, string | null> = bindings
  ) => remapView({ mode: 'chart', chart }, origin, destination, map);

  test.each(['bar', 'donut'])(
    'a copied %s rebinds both the measure and category without mutating the source',
    type => {
      const chart = {
        version: 1,
        type,
        measure: sum,
        groupBy: 's-status',
        legend: true,
      };
      const { data, dropped } = copy(chart);
      expect(data.chart).toEqual({
        ...chart,
        measure: boundSum,
        groupBy: 't-state',
      });
      expect(chart.groupBy).toBe('s-status');
      expect(chart.measure.propertyId).toBe('s-cost');
      expect(dropped.chart).toBeUndefined();
    }
  );

  test('remaps dates and coordinates but leaves a reading axis and a count intact', () => {
    const line = {
      version: 1,
      type: 'line',
      measure: sum,
      axis: {
        kind: 'date',
        propertyId: 's-date',
        timeZone: 'UTC',
        period: 'day',
      },
    };
    expect(copy(line).data.chart).toEqual({
      ...line,
      measure: boundSum,
      axis: { ...line.axis, propertyId: 't-date' },
    });
    const reading = { ...line, axis: { kind: 'readings' } };
    expect(copy(reading).data.chart).toEqual({ ...reading, measure: boundSum });
    const chart = {
      version: 1,
      type: 'map',
      latitudeId: 's-cost',
      longitudeId: 's-other',
    };
    expect(copy(chart).data.chart).toEqual({
      ...chart,
      latitudeId: 't-cost',
      longitudeId: 't-other',
    });
    const count = {
      version: 1,
      type: 'number',
      measure: { operation: 'count-all' },
    };
    expect(copy(count, {}).data.chart).toEqual(count);
  });

  test('an unresolved, mistyped or collapsed axis invalidates the settings and reports it', () => {
    const point = {
      version: 1,
      type: 'map',
      latitudeId: 's-cost',
      longitudeId: 's-other',
    };
    for (const result of [
      copy(point, { ...bindings, 's-other': 't-cost' }),
      copy(point, { ...bindings, 's-other': 'unknown' }),
      copy(
        { version: 1, type: 'number', measure: sum },
        { ...bindings, 's-cost': 't-state' }
      ),
      copy(
        { version: 1, type: 'bar', measure: sum, groupBy: 's-status' },
        { ...bindings, 's-status': null }
      ),
      copy(
        {
          version: 1,
          type: 'line',
          measure: sum,
          axis: { kind: 'date', propertyId: 's-date' },
        },
        { ...bindings, 's-date': null }
      ),
    ]) {
      expect(result.data).toEqual({ mode: 'chart' });
      expect(result.dropped.chart).toBe(true);
    }
  });

  describe('every v1 chart type', () => {
    const extra = (prefix: string): DataSourcePickerProperty[] => [
      { id: prefix + '-kind', name: 'Kind', type: 'select' },
      { id: prefix + '-link', name: 'Link', type: 'relation' },
      { id: prefix + '-size', name: 'Size', type: 'number' },
    ];
    const origins = [...origin, ...extra('s')];
    const destinations = [...destination, ...extra('t')];
    const all = {
      ...bindings,
      's-kind': 't-kind',
      's-link': 't-link',
      's-size': 't-size',
    };
    const remap = (
      chart: Record<string, unknown>,
      map: Record<string, string | null> = all
    ) => remapView({ mode: 'chart', chart }, origins, destinations, map);
    const count = { operation: 'count-all' };
    // [label, stored chart, the same chart rebound, a required reference]
    const cases: [
      string,
      Record<string, unknown>,
      Record<string, unknown>,
      string,
    ][] = [
      [
        'pie',
        { type: 'pie', measure: sum, groupBy: 's-status' },
        { type: 'pie', measure: boundSum, groupBy: 't-state' },
        's-status',
      ],
      [
        'treemap',
        {
          type: 'treemap',
          measure: sum,
          groupBy: 's-status',
          subGroupBy: 's-kind',
        },
        {
          type: 'treemap',
          measure: boundSum,
          groupBy: 't-state',
          subGroupBy: 't-kind',
        },
        's-cost',
      ],
      [
        'scatter',
        { type: 'scatter', xId: 's-cost', yId: 's-other' },
        { type: 'scatter', xId: 't-cost', yId: 't-other' },
        's-other',
      ],
      [
        'quadrant',
        { type: 'quadrant', xId: 's-cost', yId: 's-other' },
        { type: 'quadrant', xId: 't-cost', yId: 't-other' },
        's-cost',
      ],
      [
        'boxplot',
        { type: 'boxplot', groupBy: 's-status', propertyId: 's-cost' },
        { type: 'boxplot', groupBy: 't-state', propertyId: 't-cost' },
        's-cost',
      ],
      [
        'graph',
        { type: 'graph', relationId: 's-link' },
        { type: 'graph', relationId: 't-link' },
        's-link',
      ],
      [
        'chord',
        { type: 'chord', relationId: 's-link' },
        { type: 'chord', relationId: 't-link' },
        's-link',
      ],
      [
        'sankey between two categories',
        { type: 'sankey', measure: sum, fromId: 's-status', toId: 's-kind' },
        {
          type: 'sankey',
          measure: boundSum,
          fromId: 't-state',
          toId: 't-kind',
        },
        's-kind',
      ],
      [
        'sankey over a tracked stage',
        { type: 'sankey', measure: count, stageId: 's-status' },
        { type: 'sankey', measure: count, stageId: 't-state' },
        's-status',
      ],
      [
        'map with a display',
        {
          type: 'map',
          latitudeId: 's-cost',
          longitudeId: 's-other',
          mapDisplay: {
            mode: 'pies',
            zoneId: 'FR',
            categoryId: 's-status',
            weightId: 's-size',
          },
        },
        {
          type: 'map',
          latitudeId: 't-cost',
          longitudeId: 't-other',
          mapDisplay: {
            mode: 'pies',
            zoneId: 'FR',
            categoryId: 't-state',
            weightId: 't-size',
          },
        },
        's-status',
      ],
    ];

    test.each(cases)(
      'a copied %s rebinds every reference',
      (_, chart, bound) => {
        const { data, dropped } = remap({ version: 1, ...chart });
        expect(data.chart).toEqual({ version: 1, ...bound });
        expect(dropped.chart).toBeUndefined();
      }
    );

    // The old reader kept these ids as they were: the copy bound to nothing,
    // or to a destination column that happened to share the id.
    test.each(cases)(
      'a copied %s without a required reference asks for configuration',
      (_, chart, __, required) => {
        const result = remap(
          { version: 1, ...chart },
          { ...all, [required]: null }
        );
        expect(result.data).toEqual({ mode: 'chart' });
        expect(result.dropped.chart).toBe(true);
      }
    );

    test('an optional reference without a counterpart leaves, the chart stays', () => {
      expect(
        remap(
          {
            version: 1,
            type: 'treemap',
            measure: sum,
            groupBy: 's-status',
            subGroupBy: 's-kind',
          },
          { ...all, 's-kind': null }
        ).data.chart
      ).toEqual({
        version: 1,
        type: 'treemap',
        measure: boundSum,
        groupBy: 't-state',
      });
      expect(
        remap(
          {
            version: 1,
            type: 'map',
            latitudeId: 's-cost',
            longitudeId: 's-other',
            mapDisplay: {
              mode: 'clusters',
              zoneId: 'FR',
              categoryId: 's-status',
              weightId: 's-size',
            },
          },
          { ...all, 's-status': null, 's-size': null }
        ).data.chart
      ).toEqual({
        version: 1,
        type: 'map',
        latitudeId: 't-cost',
        longitudeId: 't-other',
        mapDisplay: { mode: 'clusters', zoneId: 'FR' },
      });
    });

    test('two references landing on one property, or a type this reader does not know, ask for configuration', () => {
      [
        remap(
          { version: 1, type: 'scatter', xId: 's-cost', yId: 's-other' },
          { ...all, 's-other': 't-cost' }
        ),
        remap(
          {
            version: 1,
            type: 'sankey',
            measure: count,
            fromId: 's-status',
            toId: 's-kind',
          },
          { ...all, 's-kind': 't-state' }
        ),
        remap({ version: 1, type: 'radar', groupBy: 's-status' }),
      ].forEach(result => {
        expect(result.data).toEqual({ mode: 'chart' });
        expect(result.dropped.chart).toBe(true);
      });
    });
  });

  test('unrecognized chart versions remain intact', () => {
    const future = {
      version: 2,
      type: 'bar',
      groupBy: 's-status',
      future: true,
    };
    expect(copy(future, {}).data.chart).toEqual(future);
  });
});

describe('remapView', () => {
  const { data, dropped } = remapView(stored, from, to, mapping);

  test('leaves id, name, sourceId and databaseId to the caller and keeps the rest', () => {
    // A view of another database (ADR 0035 amendment of 2026-10-30): the
    // copy names the source it reads where it lands, never the original's.
    const foreign = remapView(
      { ...stored, databaseId: 'host:people' },
      from,
      to,
      mapping
    ).data;
    expect('databaseId' in foreign).toBe(false);
    expect(data.id).toBeUndefined();
    expect(data.name).toBeUndefined();
    expect(data.sourceId).toBeUndefined();
    expect(data.mode).toBe('kanban');
    expect(data.openIn).toBe('center');
  });

  test('renames the columns and drops the ignored ones', () => {
    expect(data.columns).toEqual([
      { id: 'title', hide: false },
      { id: 't-state', hide: false },
      { id: 't-cost', hide: false },
    ]);
    expect(dropped.properties).toBe(1);
  });

  test('keeps select conditions by option name, drops the rest', () => {
    const filter = data.filter as { conditions: unknown[] };
    expect(filter.conditions).toEqual([
      condition('t-state', ['x-todo']),
      condition('t-cost', 3),
    ]);
    // `o-lost` alone, Ana, and Bo (its group then left empty).
    expect(dropped.filters).toBe(3);
  });

  test('renames the sort, drops ignored keys and the manual order', () => {
    expect(data.sort).toEqual({
      sortBy: [{ ref: { type: 'ref', name: 't-cost' }, desc: true }],
      manuallySort: [],
    });
    expect(dropped.sorts).toBe(1);
  });

  test('regroups by the mapped property, its group settings reset', () => {
    expect(data.groupBy).toEqual({
      type: 'groupBy',
      columnId: 't-state',
      name: 'select',
    });
    expect(data.groupProperties).toBeUndefined();
    expect(dropped.group).toBe(false);
  });

  test('renames header properties, drops ignored ones, keeps pseudo columns', () => {
    expect(data.header).toEqual({ titleColumn: 'title', iconColumn: 'type' });
  });

  test('the last frozen column follows its property, or nothing is frozen', () => {
    const frozenThrough = (id: unknown) =>
      remapView({ ...stored, frozenThrough: id }, from, to, mapping).data
        .frozenThrough;
    expect(frozenThrough('s-status')).toBe('t-state');
    expect(frozenThrough('s-owner')).toBeUndefined();
    expect(frozenThrough(null)).toBeNull();
    expect(data).not.toHaveProperty('frozenThrough');
  });

  test('a grouping by an ignored property is undone and counted', () => {
    const result = remapView(stored, from, to, {
      ...mapping,
      's-status': null,
    });
    expect(result.data.groupBy).toBeUndefined();
    expect(result.data.groupProperties).toBeUndefined();
    expect(result.dropped.group).toBe(true);
  });

  test('a property that keeps its id keeps its groups, never their row order', () => {
    const same = remapView(stored, from, [...to, from[1]!], {
      ...mapping,
      's-status': 's-status',
    });
    expect(same.data.groupProperties).toEqual([
      { key: 'o-done', hide: true, manuallyCardSort: [] },
    ]);
  });

  test('a mapping onto a property this database lacks counts as ignored', () => {
    const result = remapView(stored, from, to, {
      ...mapping,
      's-cost': 'gone',
    });
    expect(result.dropped.sorts).toBe(2);
    expect(
      (result.data.columns as { id: string }[]).map(column => column.id)
    ).toEqual(['title', 't-state']);
  });

  test('never touches the stored view it reads', () => {
    expect(stored.columns).toHaveLength(4);
    expect(stored.sort.manuallySort).toEqual(['their-row-1']);
  });
});

describe('defaultMapping', () => {
  test('same id, else same name and type, else ignored', () => {
    expect(defaultMapping(from, to)).toEqual({
      title: 'title',
      's-status': null,
      's-cost': 't-cost',
      's-owner': null,
    });
  });

  test('never proposes one property twice', () => {
    const twice = defaultMapping(
      [
        { id: 'a', name: 'Cost', type: 'number' },
        { id: 'b', name: 'cost', type: 'number' },
      ],
      [{ id: 'c', name: 'Cost', type: 'number' }]
    );
    expect(twice).toEqual({ a: 'c', b: null });
  });
});

describe('viewTemplateData', () => {
  test('keeps layout, open in, columns and grouping, never filters or sorts', () => {
    const template = viewTemplateData(stored);
    expect(template.id).toBeUndefined();
    expect(template.sourceId).toBeUndefined();
    expect(
      'databaseId' in viewTemplateData({ ...stored, databaseId: 'host:x' })
    ).toBe(false);
    expect(template.sort).toBeUndefined();
    expect(template.filter).toEqual({
      type: 'group',
      op: 'and',
      conditions: [],
    });
    expect(template.groupBy).toEqual(stored.groupBy);
    expect(template.groupProperties).toEqual([
      { key: 'o-done', hide: true, manuallyCardSort: [] },
    ]);
    expect(template.openIn).toBe('center');
    expect(template.columns).toEqual(stored.columns);
  });
});

/**
 * Conditional colours (ADR 0036): a template carries them (REQ-DB-4), an
 * import rewrites them through the mapping, and a rule that loses any
 * condition is removed whole and counted apart from the filter's losses,
 * so the host's dialog can say "1 colour rule removed".
 */
describe('colour rules', () => {
  const red = 'var(--affine-v2-chip-label-red)';
  const coloured = {
    ...stored,
    filter: { type: 'group', op: 'and', conditions: [] },
    colorRules: [
      {
        id: 'r-done',
        color: red,
        filter: {
          type: 'group',
          op: 'and',
          conditions: [condition('s-status', ['o-done'])],
        },
      },
      {
        id: 'r-owner',
        color: red,
        filter: {
          type: 'group',
          op: 'and',
          conditions: [condition('s-cost', 3), condition('s-owner', 'Ana')],
        },
      },
      {
        id: 'r-lost',
        color: red,
        filter: {
          type: 'group',
          op: 'or',
          conditions: [condition('s-status', 'o-lost')],
        },
      },
    ],
  };

  test('are rewritten through the mapping, options by name', () => {
    const { data, dropped } = remapView(coloured, from, to, mapping);
    expect(data.colorRules).toEqual([
      {
        id: 'r-done',
        color: red,
        filter: {
          type: 'group',
          op: 'and',
          conditions: [condition('t-state', ['x-done'])],
        },
      },
    ]);
    // A rule on an ignored property, a rule on an option this database
    // lacks: both removed whole, neither counted as a filter.
    expect(dropped.colorRules).toBe(2);
    expect(dropped.filters).toBe(0);
  });

  test('a view without rules gains none, and counts none', () => {
    const { data, dropped } = remapView(stored, from, to, mapping);
    expect('colorRules' in data).toBe(false);
    expect(dropped.colorRules).toBe(0);
  });

  test('a template keeps them, conditions included', () => {
    const template = viewTemplateData(coloured);
    expect(template.colorRules).toEqual(coloured.colorRules);
    expect(template.filter).toEqual({
      type: 'group',
      op: 'and',
      conditions: [],
    });
  });
});

/**
 * A host may hand the store's live view, a reactive `Proxy` over the
 * block's props: `structuredClone` refused it with a `DataCloneError` and
 * the import crashed in labre. Any JSON-shaped input must work.
 */
describe('a live (proxied) view', () => {
  // The structured clone algorithm refuses every `Proxy`, as it refuses
  // the store's; a `get` trap stands for its reactive reads.
  const live = <T extends object>(data: T): T =>
    new Proxy(data, { get: (target, key) => Reflect.get(target, key) });
  const proxied = live({
    ...stored,
    columns: stored.columns.map(column => live(column)),
  });

  test('the stand-in is refused by structuredClone, as the store proxy is', () => {
    expect(() => structuredClone(proxied)).toThrow();
  });

  test('remapView copies it and remaps as the plain view', () => {
    const fromPlain = remapView(stored, from, to, mapping);
    const fromLive = remapView(proxied, from, to, mapping);
    expect(fromLive).toEqual(fromPlain);
    expect(fromLive.data.columns).not.toBe(proxied.columns);
  });

  test('viewTemplateData copies it as the plain view', () => {
    expect(viewTemplateData(proxied)).toEqual(viewTemplateData(stored));
  });
});
