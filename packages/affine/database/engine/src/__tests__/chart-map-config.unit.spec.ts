import {
  effects as menuEffects,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { englishWording } from '../core/utils/wording.js';
import { chartConfigItems } from '../view-presets/chart/chart-config.js';
import type { ChartViewUILogic } from '../view-presets/chart/chart-view.js';
import type { ChartSettings } from '../view-presets/chart/define.js';
import {
  type ChartField,
  keepMapDisplay,
  type MapSettings,
  retarget,
} from '../view-presets/chart/settings.js';

// A fixed atlas: the menu's rules, not the atlas's contents, are under test.
vi.mock('../view-presets/chart/map-zones.js', () => ({
  mapZones: [
    { id: 'EU', name: 'Europe', level: 'continent' },
    {
      id: 'NA',
      name: 'North America',
      nameFr: 'Amérique du Nord',
      level: 'continent',
    },
    {
      id: 'DEU',
      name: 'Germany',
      nameFr: 'Allemagne',
      level: 'country',
      parentId: 'EU',
    },
    {
      id: 'ISL',
      name: 'Iceland',
      nameFr: 'Islande',
      level: 'country',
      parentId: 'EU',
    },
  ],
}));

/**
 * The map's display menu (points, groups by zone, pies per zone): each
 * question shown only where it changes the drawing, every pick settled so
 * the engine never receives a pie without category, a scale the zone lacks
 * or a sum over a coordinate.
 *
 * What it would have caught: picking the map type again wiped its display
 * (`retarget` rebuilt it from coordinates only); a coordinate moved onto the
 * summed number kept summing latitude; a zone search in English for a
 * French reader.
 */

const lat: ChartField = { id: 'lat', kind: 'number' };
const lng: ChartField = { id: 'lng', kind: 'number' };
const revenue: ChartField = { id: 'revenue', kind: 'number' };
const status: ChartField = { id: 'status', kind: 'tag' };
const fields = [lat, lng, revenue, status];

const map = (mapDisplay?: MapSettings['mapDisplay']): MapSettings => ({
  version: 1,
  type: 'map',
  latitudeId: 'lat',
  longitudeId: 'lng',
  ...(mapDisplay ? { mapDisplay } : {}),
});

beforeAll(() => menuEffects());
afterEach(() => {
  document.body.innerHTML = '';
});

describe('map display: settled settings', () => {
  it('drops what the schema or the atlas no longer answers', () => {
    expect(
      keepMapDisplay(
        map({
          mode: 'clusters',
          zoneId: 'XXX',
          level: 'region',
          categoryId: 'revenue',
          weightId: 'lat',
        }),
        fields
      )
    ).toEqual(map({ mode: 'clusters', level: 'region' }));
  });

  it('keeps no scale under a country, and only its own under a continent', () => {
    expect(
      keepMapDisplay(
        map({ mode: 'clusters', zoneId: 'DEU', level: 'region' }),
        fields
      )
    ).toEqual(map({ mode: 'clusters', zoneId: 'DEU' }));
    expect(
      keepMapDisplay(
        map({ mode: 'clusters', zoneId: 'EU', level: 'continent' }),
        fields
      )
    ).toEqual(map({ mode: 'clusters', zoneId: 'EU' }));
    expect(
      keepMapDisplay(
        map({ mode: 'clusters', zoneId: 'EU', level: 'country' }),
        fields
      )
    ).toEqual(map({ mode: 'clusters', zoneId: 'EU', level: 'country' }));
  });

  it('gives pies a category, or falls back to groups without one', () => {
    expect(keepMapDisplay(map({ mode: 'pies' }), fields)).toEqual(
      map({ mode: 'pies', categoryId: 'status' })
    );
    expect(keepMapDisplay(map({ mode: 'pies' }), [lat, lng])).toEqual(
      map({ mode: 'clusters' })
    );
  });

  it('stores nothing for plain points', () => {
    expect(
      keepMapDisplay(map({ mode: 'points', level: 'auto' }), fields)
    ).toEqual(map());
  });

  it('keeps the display when the map type is picked again', () => {
    const shown = map({ mode: 'pies', zoneId: 'EU', categoryId: 'status' });
    expect(retarget(shown, 'map', fields, 'UTC').settings).toEqual(shown);
  });
});

function fakeLogic(initial: ChartSettings, readonly = false, schema = fields) {
  const settings$ = signal<ChartSettings | undefined>(initial);
  const logic = {
    view: {
      settings$,
      readonly$: signal(readonly),
      hasReadings$: signal(false),
    },
    fields$: signal(schema.map(field => ({ ...field, name: field.id }))),
    apply: (next: ChartSettings) => {
      settings$.value = next;
    },
  };
  return { logic: logic as unknown as ChartViewUILogic, settings$ };
}

const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
const entry = (testId: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
const lastMenuButton = (text: string) =>
  [
    ...([...document.querySelectorAll('affine-menu')]
      .at(-1)
      ?.querySelectorAll<HTMLElement>('affine-menu-button') ?? []),
  ].find(button => button.textContent?.trim() === text);

async function open(logic: ChartViewUILogic, locale = 'en-US') {
  document.body.innerHTML = '';
  const anchor = document.createElement('div');
  document.body.append(anchor);
  popMenu(popupTargetFromElement(anchor), {
    options: { items: chartConfigItems(logic, englishWording, locale) },
  });
  await frame();
}

async function pick(menuId: string, choiceId: string) {
  entry(menuId)?.click();
  await frame();
  entry(choiceId)?.click();
}

describe('map display: menu', () => {
  it('keeps the zone filter visible on individual points without asking for weights', async () => {
    const { logic } = fakeLogic(map());
    await open(logic);
    expect(entry('dv-chart-latitude')).not.toBeNull();
    expect(entry('dv-chart-swap-coordinates')).not.toBeNull();
    expect(entry('dv-chart-map-display')?.textContent).toContain('Points');
    expect(entry('dv-chart-map-zone')?.textContent).toContain('World');
    expect(entry('dv-chart-map-level')).toBeNull();
    await pick('dv-chart-map-zone', 'dv-chart-map-zone-ISL');
    expect(logic.view.settings$.peek()).toEqual(
      map({ mode: 'points', zoneId: 'ISL' })
    );
    expect(entry('dv-chart-map-weight')).toBeNull();
  });

  it('groups by zone: a scale, a weight, the world to leave a zone', async () => {
    const { logic, settings$ } = fakeLogic(map());
    await open(logic);
    await pick('dv-chart-map-display', 'dv-chart-map-display-clusters');
    expect(settings$.value).toEqual(map({ mode: 'clusters' }));
    await open(logic);
    expect(entry('dv-chart-map-zone')?.textContent).toContain('World');
    expect(entry('dv-chart-map-level')?.textContent).toContain(
      'Follow the zoom'
    );
    expect(entry('dv-chart-map-category')).toBeNull();
    await pick('dv-chart-map-zone', 'dv-chart-map-zone-ISL');
    expect(settings$.value).toEqual(map({ mode: 'clusters', zoneId: 'ISL' }));
    await open(logic);
    expect(entry('dv-chart-map-level')).toBeNull();
    await pick('dv-chart-map-zone', 'dv-chart-map-zone-world');
    expect(settings$.value).toEqual(map({ mode: 'clusters' }));
  });

  it('searches zones in the reader language', async () => {
    const { logic } = fakeLogic(map({ mode: 'clusters' }));
    await open(logic, 'fr-FR');
    entry('dv-chart-map-zone')?.click();
    await frame();
    const zones = [...document.querySelectorAll('affine-menu')].at(-1);
    expect(zones?.querySelector('input')?.placeholder).toBe('Find a zone');
    expect(entry('dv-chart-map-zone-DEU')?.textContent).toContain('Allemagne');
    expect(entry('dv-chart-map-zone-EU')?.textContent).toContain('Europe');
  });

  it('weighs groups by a number other than the coordinates', async () => {
    const { logic, settings$ } = fakeLogic(
      map({ mode: 'clusters', weightId: 'revenue' })
    );
    await open(logic);
    expect(entry('dv-chart-map-weight')?.textContent).toContain(
      'Sum of revenue'
    );
    await pick('dv-chart-map-weight', 'dv-chart-map-weight-count');
    expect(settings$.value).toEqual(map({ mode: 'clusters' }));
    settings$.value = map({ mode: 'clusters', weightId: 'revenue' });
    await open(logic);
    entry('dv-chart-latitude')?.click();
    await frame();
    lastMenuButton('revenue')?.click();
    expect(settings$.value).toEqual({
      ...map({ mode: 'clusters' }),
      latitudeId: 'revenue',
    });
  });

  it('gives pies their slices, and offers no pie without a category', async () => {
    const { logic, settings$ } = fakeLogic(map({ mode: 'clusters' }));
    await open(logic);
    await pick('dv-chart-map-display', 'dv-chart-map-display-pies');
    expect(settings$.value).toEqual(
      map({ mode: 'pies', categoryId: 'status' })
    );
    await open(logic);
    expect(entry('dv-chart-map-category')?.textContent).toContain('status');
    const numbersOnly = fakeLogic(map({ mode: 'clusters' }), false, [lat, lng]);
    await open(numbersOnly.logic);
    entry('dv-chart-map-display')?.click();
    await frame();
    expect(entry('dv-chart-map-display-pies')).toBeNull();
  });

  it('lets a pie map restore a legend hidden on the previous pie chart', async () => {
    const pie = {
      version: 1,
      type: 'pie',
      groupBy: 'status',
      measure: { operation: 'count-all' },
      legend: false,
    } as const;
    const { logic, settings$ } = fakeLogic(pie);
    await open(logic);
    entry('dv-chart-options')?.click();
    await frame();
    expect(lastMenuButton('Value labels')).toBeDefined();
    settings$.value = retarget(pie, 'map', fields, 'UTC').settings;
    await open(logic);
    await pick('dv-chart-map-display', 'dv-chart-map-display-pies');
    const shown = settings$.value;
    expect(shown).toMatchObject({
      type: 'map',
      mapDisplay: { mode: 'pies' },
      legend: false,
    });
    await open(logic);
    entry('dv-chart-options')?.click();
    await frame();
    expect(lastMenuButton('Value labels')).toBeUndefined();
    lastMenuButton('Show legend')?.click();
    expect(settings$.value).toEqual({ ...shown, legend: true });
  });

  it.each(['points', 'clusters'] as const)(
    'omits label and legend switches for %s while retaining the accent',
    async mode => {
      const { logic } = fakeLogic(map({ mode }));
      await open(logic);
      entry('dv-chart-options')?.click();
      await frame();
      const options = [...document.querySelectorAll('affine-menu')].at(-1);
      expect(options?.textContent).toContain('Accent');
      expect(lastMenuButton('Value labels')).toBeUndefined();
      expect(lastMenuButton('Show legend')).toBeUndefined();
    }
  );

  it('shows nothing to a reader of a read-only view', () => {
    const { logic } = fakeLogic(
      map({ mode: 'pies', categoryId: 'status' }),
      true
    );
    expect(chartConfigItems(logic, englishWording)).toEqual([]);
  });
});

/**
 * The PO (recette 2026-12-17): a chord shows which way each relation goes on
 * demand. A switch beside value labels, on a chord only; absent, no arrow,
 * as before the switch existed.
 */
describe('chord display: direction arrows', () => {
  const chord = {
    version: 1,
    type: 'chord',
    relationId: 'status',
  } as const;

  it('offers the switch on a chord, off until turned on', async () => {
    const { logic, settings$ } = fakeLogic(chord);
    await open(logic);
    entry('dv-chart-options')?.click();
    await frame();
    lastMenuButton('Direction arrows')?.click();
    expect(settings$.value).toEqual({ ...chord, arrows: true });
  });

  it('leaves the switch out of other charts', async () => {
    const { logic } = fakeLogic(map({ mode: 'pies', categoryId: 'status' }));
    await open(logic);
    entry('dv-chart-options')?.click();
    await frame();
    expect(lastMenuButton('Direction arrows')).toBeUndefined();
  });
});
