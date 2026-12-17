import {
  effects as menuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { englishWording } from '../core/utils/wording.js';
import { popChartConfig } from '../view-presets/chart/chart-config.js';
import type { ChartViewUILogic } from '../view-presets/chart/chart-view.js';
import {
  type ChartSettings,
  chartRenderLimit,
} from '../view-presets/chart/define.js';
import {
  type ChartField,
  CHART_TYPE_WORDINGS,
  CHART_TYPES,
  compatibleTypes,
  retarget,
  switchFlow,
} from '../view-presets/chart/settings.js';
import { CHART_VIEW_WORDINGS } from '../view-presets/chart/translations.js';

/**
 * The eight types added to the chart preset (pie, treemap, scatter,
 * quadrant, box plot, network, chord, Sankey): which schema offers them, how
 * a type change refills their roles, and the menu that names each role.
 *
 * What it would have caught:
 * - a type offered on a schema that cannot answer it, or hidden on one that can;
 * - a role lost on a round trip between two types that share it (axes,
 *   relation, flow ends, a map's coordinates as a scatter's axes);
 * - a Sankey measured by an average, which a flow cannot weigh;
 * - a flow mode that merges its ends with a stage instead of replacing them;
 * - a treemap's second level equal to its first;
 * - a type or a selector without a translatable wording.
 */

beforeAll(() => {
  if (!customElements.get('affine-menu')) menuEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

const status: ChartField = { id: 'status', kind: 'tag' };
const team: ChartField = { id: 'team', kind: 'boolean' };
const stage: ChartField = { id: 'stage', kind: 'tag', temporal: true };
const qty: ChartField = { id: 'qty', kind: 'number' };
const cost: ChartField = { id: 'cost', kind: 'number' };
const links: ChartField = { id: 'links', kind: 'relation' };

const NEW_TYPES = [
  'pie',
  'treemap',
  'scatter',
  'quadrant',
  'boxplot',
  'graph',
  'chord',
  'sankey',
] as const;

describe('chart types: compatibility', () => {
  it('lists every type once, each with a wording in the catalogue', () => {
    expect(new Set(CHART_TYPES).size).toBe(CHART_TYPES.length);
    expect(CHART_TYPES).toEqual(expect.arrayContaining([...NEW_TYPES]));
    // `number` borrows the property type's word, listed by the engine.
    expect(
      NEW_TYPES.filter(
        type => !CHART_VIEW_WORDINGS.includes(CHART_TYPE_WORDINGS[type])
      )
    ).toEqual([]);
  });

  it.each([
    [[qty], ['number']],
    [[status], ['number', 'bar', 'donut', 'pie', 'treemap']],
    [
      [status, qty],
      ['number', 'bar', 'boxplot', 'donut', 'pie', 'treemap'],
    ],
    [
      [qty, cost],
      ['number', 'scatter', 'quadrant', 'map'],
    ],
    [[links], ['number', 'graph', 'chord']],
    [
      [status, team],
      ['number', 'bar', 'donut', 'pie', 'treemap', 'sankey'],
    ],
    [[stage], ['number', 'bar', 'donut', 'pie', 'treemap', 'sankey']],
  ])('%j offers %j', (fields, types) => {
    expect(compatibleTypes(fields)).toEqual(types);
  });

  it('caps what each new type draws', () => {
    expect(NEW_TYPES.filter(type => !chartRenderLimit(type))).toEqual([]);
  });
});

describe('chart types: retarget', () => {
  const fields = [status, team, stage, qty, cost, links];
  const retype = (
    settings: ChartSettings | undefined,
    type: ChartSettings['type']
  ) => retarget(settings, type, fields, 'UTC').settings;
  const floor = { value: 1, label: '', accent: 'red' };
  const bars = {
    version: 1,
    type: 'bar',
    measure: { operation: 'sum', propertyId: 'cost' },
    groupBy: 'team',
    sort: 'descending',
    labels: true,
    threshold: floor,
  } as ChartSettings;

  it('keeps grouping, measure and sort from bars to pie and treemap', () => {
    const kept = (type: 'pie' | 'treemap') => ({
      version: 1,
      type,
      labels: true,
      measure: { operation: 'sum', propertyId: 'cost' },
      groupBy: 'team',
      sort: 'descending',
    });
    expect(retype(bars, 'pie')).toEqual(kept('pie'));
    expect(retype(bars, 'treemap')).toEqual(kept('treemap'));
    expect(retarget(bars, 'pie', fields, 'UTC').thresholdDropped).toBe(true);
  });

  it('keeps a treemap second level only when it differs from the first', () => {
    const treemap = {
      version: 1,
      type: 'treemap',
      measure: { operation: 'count-all' },
      groupBy: 'status',
      subGroupBy: 'team',
    } as ChartSettings;
    expect(retype(retype(treemap, 'pie'), 'treemap')).not.toHaveProperty(
      'subGroupBy'
    );
    expect(retype(treemap, 'treemap')).toMatchObject({ subGroupBy: 'team' });
  });

  it('carries axes between scatter, quadrant and map', () => {
    const scatter = retype(undefined, 'scatter');
    expect(scatter).toMatchObject({ type: 'scatter', xId: 'qty', yId: 'cost' });
    const swapped = { ...scatter, xId: 'cost', yId: 'qty' } as ChartSettings;
    expect(retype(swapped, 'quadrant')).toMatchObject({
      type: 'quadrant',
      xId: 'cost',
      yId: 'qty',
    });
    // Longitude across, latitude up: the map's own reading of the plane.
    const map = retype(swapped, 'map');
    expect(map).toMatchObject({ longitudeId: 'cost', latitudeId: 'qty' });
    expect(retype(map, 'scatter')).toMatchObject({ xId: 'cost', yId: 'qty' });
  });

  it('asks a box plot for the spread of the number the bars measured', () => {
    expect(retype(bars, 'boxplot')).toEqual({
      version: 1,
      type: 'boxplot',
      labels: true,
      groupBy: 'team',
      propertyId: 'cost',
    });
    expect(retype(undefined, 'boxplot')).toMatchObject({ propertyId: 'qty' });
  });

  it("keeps a chord's arrows through a round trip to another type", () => {
    const chord = {
      version: 1,
      type: 'chord',
      relationId: 'links',
      arrows: true,
    };
    expect(retype(retype(chord as ChartSettings, 'graph'), 'chord')).toEqual(
      chord
    );
  });

  it('keeps the relation between network and chord', () => {
    const graph = retype(undefined, 'graph');
    expect(graph).toEqual({ version: 1, type: 'graph', relationId: 'links' });
    expect(retype(graph, 'chord')).toEqual({
      version: 1,
      type: 'chord',
      relationId: 'links',
    });
  });

  it('weighs a flow by a count or a sum, never another measure', () => {
    expect(retype(bars, 'sankey')).toMatchObject({
      measure: { operation: 'sum', propertyId: 'cost' },
    });
    const average = {
      ...bars,
      measure: { operation: 'average', propertyId: 'cost' },
    } as ChartSettings;
    expect(retype(average, 'sankey')).toMatchObject({
      measure: { operation: 'count-all' },
    });
  });

  it('reads a tracked stage first, two properties without one', () => {
    expect(retype(undefined, 'sankey')).toEqual({
      version: 1,
      type: 'sankey',
      stageId: 'stage',
      measure: { operation: 'count-all' },
    });
    const between = retarget(undefined, 'sankey', [status, team], 'UTC');
    expect(between.settings).toEqual({
      version: 1,
      type: 'sankey',
      fromId: 'status',
      toId: 'team',
      measure: { operation: 'count-all' },
    });
    // A kept flow wins over the first fill.
    const kept = { ...between.settings, fromId: 'team', toId: 'status' };
    expect(retype(kept as ChartSettings, 'sankey')).toMatchObject({
      fromId: 'team',
      toId: 'status',
    });
  });

  it('switches a flow mode by replacing its properties, never merging', () => {
    const stages = retype(undefined, 'sankey') as ChartSettings;
    const between = switchFlow(stages, 'between', fields);
    expect(between).toEqual({
      version: 1,
      type: 'sankey',
      fromId: 'status',
      toId: 'team',
      measure: { operation: 'count-all' },
    });
    expect(switchFlow(between as ChartSettings, 'stages', fields)).toEqual(
      stages
    );
    expect(switchFlow(stages, 'between', [stage])).toBeUndefined();
  });

  it('leaves the stored chart when the schema cannot answer the type', () => {
    expect(retarget(bars, 'graph', [status], 'UTC').settings).toBe(bars);
  });
});

/** A chart logic over plain signals: the menu reads and writes nothing else. */
function fakeLogic(initial: ChartSettings, fields: ChartField[]) {
  const settings$ = signal<ChartSettings | undefined>(initial);
  const named = fields.map(field => ({ ...field, name: field.id }));
  const logic = {
    view: {
      settings$,
      readonly$: signal(false),
      hasReadings$: signal(false),
    },
    fields$: signal(named),
    apply: (next: ChartSettings) => {
      settings$.value = next;
    },
    retype: (type: ChartSettings['type']) => {
      settings$.value = retarget(settings$.value, type, fields, 'UTC').settings;
    },
  };
  return { logic: logic as unknown as ChartViewUILogic, settings$ };
}

const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
const entry = (testId: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
const lastMenuButton = (text: string) => {
  const menus = document.querySelectorAll('affine-menu');
  return [
    ...(menus[menus.length - 1]?.querySelectorAll<HTMLElement>(
      'affine-menu-button'
    ) ?? []),
  ].find(button => button.textContent?.trim() === text);
};

async function open(logic: ChartViewUILogic) {
  document.body.innerHTML = '';
  const anchor = document.createElement('div');
  document.body.append(anchor);
  popChartConfig(popupTargetFromElement(anchor), logic, englishWording);
  await frame();
}

describe('chart types: menus', () => {
  it('lists the compatible types by family and switches on a pick', async () => {
    const { logic, settings$ } = fakeLogic(
      { version: 1, type: 'number', measure: { operation: 'count-all' } },
      [status, qty, cost, links]
    );
    await open(logic);
    entry('dv-chart-type')?.click();
    await frame();
    expect(entry('dv-chart-type-sankey')).toBeNull();
    expect(entry('dv-chart-type-chord')?.textContent).toContain(
      'Chord diagram'
    );
    entry('dv-chart-type-scatter')?.click();
    expect(settings$.value).toMatchObject({ type: 'scatter', xId: 'qty' });
  });

  it('names the two axes of a scatter and swaps them in one action', async () => {
    const { logic, settings$ } = fakeLogic(
      { version: 1, type: 'scatter', xId: 'qty', yId: 'cost' } as ChartSettings,
      [qty, cost]
    );
    await open(logic);
    expect(entry('dv-chart-measure')).toBeNull();
    expect(entry('dv-chart-x')?.textContent).toContain('Horizontal axis');
    expect(entry('dv-chart-y')?.textContent).toContain('cost');
    entry('dv-chart-swap-axes')?.click();
    expect(settings$.value).toMatchObject({ xId: 'cost', yId: 'qty' });
  });

  it('asks a box plot for its groups and its distributed number', async () => {
    const { logic } = fakeLogic(
      {
        version: 1,
        type: 'boxplot',
        groupBy: 'status',
        propertyId: 'qty',
      } as ChartSettings,
      [status, qty]
    );
    await open(logic);
    expect(entry('dv-chart-group-by')?.textContent).toContain('status');
    expect(entry('dv-chart-distribution')?.textContent).toContain('qty');
    expect(entry('dv-chart-measure')).toBeNull();
  });

  it('asks a network for its relation', async () => {
    const { logic } = fakeLogic(
      { version: 1, type: 'graph', relationId: 'links' } as ChartSettings,
      [links]
    );
    await open(logic);
    expect(entry('dv-chart-relation')?.textContent).toContain('links');
  });

  it('drops a treemap second level that the first takes over', async () => {
    const { logic, settings$ } = fakeLogic(
      {
        version: 1,
        type: 'treemap',
        measure: { operation: 'count-all' },
        groupBy: 'status',
        subGroupBy: 'team',
      } as ChartSettings,
      [status, team]
    );
    await open(logic);
    expect(entry('dv-chart-sub-group-by')?.textContent).toContain('team');
    entry('dv-chart-group-by')?.click();
    await frame();
    lastMenuButton('team')?.click();
    expect(settings$.value).toMatchObject({ groupBy: 'team' });
    expect(settings$.value).not.toHaveProperty('subGroupBy', 'team');
  });

  it('offers a flow its count or sum only, and both readings when the schema has them', async () => {
    const { logic, settings$ } = fakeLogic(
      {
        version: 1,
        type: 'sankey',
        stageId: 'stage',
        measure: { operation: 'count-all' },
      } as ChartSettings,
      [stage, status, team, qty]
    );
    await open(logic);
    expect(entry('dv-chart-stage')?.textContent).toContain('stage');
    entry('dv-chart-measure')?.click();
    await frame();
    const measures = [...document.querySelectorAll('affine-menu')].at(
      -1
    )?.textContent;
    expect(measures).toContain('Sum');
    expect(measures).not.toContain('Average');
    await open(logic);
    entry('dv-chart-flow')?.click();
    await frame();
    entry('dv-chart-flow-between')?.click();
    expect(settings$.value).toEqual({
      version: 1,
      type: 'sankey',
      fromId: 'stage',
      toId: 'status',
      measure: { operation: 'count-all' },
    });
    await open(logic);
    expect(entry('dv-chart-flow-from')?.textContent).toContain('From');
    entry('dv-chart-swap-flow')?.click();
    expect(settings$.value).toMatchObject({ fromId: 'status', toId: 'stage' });
  });
});
