/**
 * Zoom and scope can change the geographic partition but must never invent
 * a contributor, a subdivision or a weight. Drill-down must recheck the
 * filtered view, even when the previous map is still visible (ADR 0064).
 */
import { signal } from '@preact/signals-core';
import { describe, expect, it, vi } from 'vitest';

import {
  calculateChart,
  calculateChartRows,
  parseChartQuery,
  resolveChartPoint,
  type ChartQuery,
  type ChartRows,
  type MapDisplay,
  type MapGeography,
  type MapZone,
} from '../core/chart/index.js';
import { fixture } from './view-calculation-fixture.js';

const map = {
  version: 1,
  viewId: 'v',
  sourceId: 'stock',
  type: 'map',
  latitudeId: 'lat',
  longitudeId: 'lon',
} as const satisfies ChartQuery;
const clusters = { mode: 'clusters' } as const;
const pies = { mode: 'pies', categoryId: 'team' } as const;
const query = (mapDisplay: MapDisplay): ChartQuery => ({ ...map, mapDisplay });

// Exact fixtures keep the test independent of the lazy polygon data.
const zones = {
  EU: { id: 'EU', name: 'Europe', level: 'continent', center: [15, 50] },
  NA: {
    id: 'NA',
    name: 'North America',
    level: 'continent',
    center: [-100, 50],
  },
  SA: {
    id: 'SA',
    name: 'South America',
    level: 'continent',
    center: [-60, -18],
  },
  ARG: {
    id: 'ARG',
    name: 'Argentina',
    parentId: 'SA',
    level: 'country',
    center: [-64, -35],
  },
  ISL: {
    id: 'ISL',
    name: 'Iceland',
    nameFr: 'Islande',
    parentId: 'EU',
    level: 'country',
    center: [-19, 65],
  },
  FRA: {
    id: 'FRA',
    name: 'France',
    parentId: 'EU',
    level: 'country',
    center: [2, 46],
  },
  CAN: {
    id: 'CAN',
    name: 'Canada',
    parentId: 'NA',
    level: 'country',
    center: [-101, 57],
  },
  west: {
    id: 'west',
    name: 'West',
    parentId: 'ISL',
    level: 'region',
    center: [-22, 65],
  },
  east: {
    id: 'east',
    name: 'East',
    parentId: 'ISL',
    level: 'region',
    center: [-15, 65],
  },
} satisfies Record<string, MapZone>;
const paths = new Map<number, MapZone[]>([
  [-22, [zones.EU, zones.ISL, zones.west]],
  [-16, [zones.EU, zones.ISL, zones.east]],
  [2, [zones.EU, zones.FRA]],
  [-74, [zones.NA, zones.CAN]],
  [-68, [zones.SA, zones.ARG]],
]);
const atlas: MapGeography = {
  level: 'continent',
  zones: Object.values(zones),
  locateZone: ([lon], level) =>
    paths.get(lon)?.find(zone => zone.level === level),
};

function rows(
  ...values: Record<string, unknown>[]
): Extract<ChartRows, { status: 'ready' }> {
  return {
    status: 'ready',
    rowIds: values.map((_, i) => String(i)),
    cell: (rowId, id) => values[Number(rowId)]?.[id],
    kind: id => {
      if (id === 'team') return 'tag';
      if (id === 'open') return 'boolean';
      if (id === 'links') return 'relation';
      if (id === 'lat' || id === 'lon' || id === 'qty') return 'number';
      return;
    },
    label: (_, id) => (id === '__proto__' ? 'Team A' : undefined),
  };
}

const west = { lon: -22, lat: 64, team: '__proto__', open: false, qty: 0 };
const east = { lon: -16, lat: 66, team: '__proto__', open: true, qty: 4 };
const paris = { lon: 2, lat: 48, team: 'B', open: false, qty: 2 };
const canada = { lon: -74, lat: 45, team: '__proto__', open: false, qty: 7 };
const source = rows(west, east, paris, canada, { lon: 0, lat: 0 });
const project = (display: MapDisplay, data = source, geography = atlas) =>
  calculateChartRows(data, query(display), undefined, geography);

describe('geographic intent and scope', () => {
  it('round-trips just the intent and rejects ambiguous or invalid displays', () => {
    const config = query({
      ...pies,
      level: 'auto',
      zoneId: 'EU',
      weightId: 'qty',
    });
    expect(
      parseChartQuery({
        ...config,
        points: ['private'],
        mapBounds: [1, 2, 3, 4],
      })
    ).toEqual(config);
    for (const mapDisplay of [
      {},
      { mode: 'hexagons' },
      { mode: 'pies' },
      { ...pies, categoryId: '' },
      { ...clusters, weightId: '' },
      { ...clusters, zoneId: 2 },
      { ...clusters, level: 'street' },
      { ...clusters, zone: zones.EU },
    ])
      expect(parseChartQuery({ ...map, mapDisplay })).toBeUndefined();
  });

  it.each(['lat', 'lon'])('rejects %s as an active weight only', weightId => {
    for (const display of [clusters, pies]) {
      const weighted = { ...display, weightId };
      expect(parseChartQuery(query(weighted))).toBeUndefined();
      expect(project(weighted)).toEqual({
        status: 'invalid',
        reason: 'configuration',
      });
    }
    expect(project({ mode: 'points', weightId })).toEqual(
      calculateChartRows(source, map)
    );
  });

  it.each([{ mode: 'points' } as const, clusters, pies])(
    'refuses a regional parent for $mode before looking up any row',
    display => {
      const locateZone = vi.fn(atlas.locateZone);
      expect(
        project({ ...display, zoneId: 'west' }, source, {
          ...atlas,
          locateZone,
        })
      ).toEqual({
        status: 'invalid',
        reason: 'configuration',
      });
      expect(locateZone).not.toHaveBeenCalled();
    }
  );

  it('preserves ordinary points without a lookup and filters scoped points without moving them', () => {
    const plain = calculateChartRows(source, map);
    const locateZone = vi.fn(atlas.locateZone);
    expect(
      project(
        { mode: 'points', categoryId: 'removed', weightId: 'links' },
        source,
        {
          ...atlas,
          locateZone,
        }
      )
    ).toEqual(plain);
    expect(locateZone).not.toHaveBeenCalled();
    expect(plain).toMatchObject({
      status: 'ready',
      excluded: [],
      points: expect.arrayContaining([
        {
          key: 'row:4',
          coordinates: [0, 0],
          rowIds: ['4'],
          label: null,
          value: null,
          missing: 0,
        },
      ]),
    });
    const scoped = project({ mode: 'points', zoneId: 'ISL' });
    expect(scoped).toMatchObject({
      points: [
        { key: 'row:0', coordinates: [-22, 64], rowIds: ['0'] },
        { key: 'row:1', coordinates: [-16, 66], rowIds: ['1'] },
      ],
      excluded: [
        { rowId: '2', reason: 'outside-zone' },
        { rowId: '3', reason: 'outside-zone' },
        { rowId: '4', reason: 'unmapped-zone' },
      ],
    });
    expect(scoped).not.toHaveProperty('mapBounds');
  });

  it('never widens an unavailable map to all points', () => {
    for (const display of [
      clusters,
      pies,
      { mode: 'points', zoneId: 'EU' },
    ] as const)
      expect(calculateChartRows(source, query(display))).toEqual({
        status: 'unavailable',
      });
    expect(project({ ...clusters, zoneId: 'gone' })).toEqual({
      status: 'unavailable',
    });
    expect(
      project(clusters, source, {
        ...atlas,
        locateZone() {
          throw Error('offline');
        },
      })
    ).toEqual({ status: 'error' });
  });

  it('uses the live level unless fixed and fits only the original contributing coordinates', () => {
    const world = project({ ...clusters, level: 'auto' });
    expect(world).toMatchObject({
      status: 'ready',
      mapLevel: 'continent',
      mapBounds: [-74, 45, 2, 66],
      points: [
        {
          category: 'EU',
          label: 'Europe',
          coordinates: [15, 50],
          value: 3,
          rowIds: ['0', '1', '2'],
        },
        { category: 'NA', label: 'North America', value: 1, rowIds: ['3'] },
      ],
      excluded: [{ rowId: '4', reason: 'unmapped-zone' }],
    });
    const zoomed: MapGeography = { ...atlas, level: 'country' };
    expect(project(clusters, source, zoomed)).toMatchObject({
      mapLevel: 'country',
      points: [
        {
          category: 'ISL',
          label: 'Iceland',
          coordinates: [-19, 65],
          zone: { id: 'ISL', nameFr: 'Islande', level: 'country' },
          value: 2,
          rowIds: ['0', '1'],
        },
        { category: 'FRA', value: 1 },
        { category: 'CAN', value: 1 },
      ],
    });
    expect(
      project({ ...clusters, level: 'continent' }, source, zoomed)
    ).toEqual(world);
    expect(
      calculateChartRows(
        source,
        { ...query(clusters), maxGroups: 1 },
        undefined,
        atlas
      )
    ).toEqual({ status: 'invalid', reason: 'too-many-groups' });
  });

  it('fits only admitted rows once before choosing a first level, then follows explicit zoom', () => {
    const automatic: MapGeography = { ...atlas, level: 'auto' };
    const data = rows(
      west,
      east,
      canada,
      { ...west, lon: 170, lat: -60 },
      { ...paris, lat: 43, qty: -1 },
      { ...paris, lat: 43, team: ['A', 'B'] },
      { ...paris, lat: 43, qty: null },
      { ...paris, lat: 91 }
    );
    const cell = vi.fn(data.cell);
    const display = {
      ...pies,
      level: 'auto',
      zoneId: 'EU',
      weightId: 'qty',
    } as const;
    expect(project(display, { ...data, cell }, automatic)).toMatchObject({
      mapBounds: [-16, 66, -16, 66],
      mapLevel: 'country',
      points: [{ zone: { id: 'ISL' }, value: 4, rowIds: ['0', '1'] }],
      excluded: [
        { rowId: '2', reason: 'outside-zone' },
        { rowId: '3', reason: 'unmapped-zone' },
        { rowId: '4', reason: 'invalid-value' },
        { rowId: '5', reason: 'invalid-value' },
        { rowId: '6', reason: 'missing-value' },
        { rowId: '7', reason: 'invalid-latitude' },
      ],
    });
    expect(
      project(display, data, { ...automatic, level: 'region' })
    ).toMatchObject({
      mapLevel: 'region',
      mapBounds: [-16, 66, -16, 66],
      points: [
        { zone: { id: 'west' }, value: 0, rowIds: ['0'] },
        { zone: { id: 'east' }, value: 4, rowIds: ['1'] },
      ],
    });
    const reads = cell.mock.calls.map(args => JSON.stringify(args));
    expect(new Set(reads).size).toBe(reads.length);
    expect(project(display, data, atlas)).toMatchObject({
      mapLevel: 'country',
      points: [{ zone: { id: 'ISL' }, value: 4, rowIds: ['0', '1'] }],
    });
    expect(project({ ...display, level: 'country' }, data, automatic)).toEqual(
      project(display, data, atlas)
    );
  });

  it('picks the initial scale without an explicit level, including empty and scoped maps', () => {
    const automatic: MapGeography = { ...atlas, level: 'auto' };
    const europe = rows(west, east, { ...paris, lat: 43 });
    expect(project(clusters, europe, automatic)).toMatchObject({
      mapLevel: 'country',
      points: [
        { category: 'ISL', value: 2 },
        { category: 'FRA', value: 1 },
      ],
    });
    expect(
      project({ ...clusters, zoneId: 'FRA' }, europe, automatic)
    ).toMatchObject({
      mapLevel: 'region',
      points: [{ zone: { id: 'FRA', level: 'country' } }],
    });
    expect(
      project(clusters, rows(west, { lon: -68, lat: -54 }), automatic)
    ).toMatchObject({
      mapLevel: 'continent',
      points: [{ category: 'EU' }, { category: 'SA' }],
    });
    expect(project(clusters, rows(), automatic)).toMatchObject({
      status: 'empty',
      mapLevel: 'continent',
      points: [],
    });
    expect(project({ mode: 'points' }, source, automatic)).not.toHaveProperty(
      'mapLevel'
    );
  });

  it('breaks down the selected area at least one level, with explicit country fallback', () => {
    expect(
      project({
        ...clusters,
        zoneId: 'EU',
        level: 'continent',
        weightId: 'qty',
      })
    ).toMatchObject({
      mapBounds: [-16, 48, 2, 66],
      points: [
        { category: 'ISL', value: 4, rowIds: ['0', '1'] },
        { category: 'FRA', value: 2 },
      ],
      excluded: [
        { rowId: '3', reason: 'outside-zone' },
        { rowId: '4', reason: 'unmapped-zone' },
      ],
    });
    expect(project({ ...clusters, zoneId: 'ISL' })).toMatchObject({
      points: [
        { category: 'west', zone: { level: 'region' }, rowIds: ['0'] },
        { category: 'east', rowIds: ['1'] },
      ],
    });
    expect(
      project({ ...clusters, zoneId: 'EU', level: 'region' })
    ).toMatchObject({
      points: [
        { category: 'west' },
        { category: 'east' },
        { category: 'FRA', zone: { level: 'country' } },
      ],
    });
    const coarser: MapGeography = {
      ...atlas,
      locateZone: (position, level) =>
        atlas.locateZone(position, level === 'region' ? 'country' : level),
    };
    expect(
      project({ ...clusters, zoneId: 'FRA' }, source, coarser)
    ).toMatchObject({
      points: [{ category: 'FRA', zone: { level: 'country' }, rowIds: ['2'] }],
    });
  });
});

describe('geographic contributors', () => {
  it('keeps exclusive categories distinct across zones, reordering and label changes', () => {
    const config = { ...pies, weightId: 'qty' };
    const data = rows(
      west,
      east,
      paris,
      canada,
      { ...west, team: null },
      { ...west, team: 'null' }
    );
    const first = project(config, data);
    expect(first).toMatchObject({
      status: 'ready',
      mapBounds: [-74, 45, 2, 66],
      points: [
        {
          zone: { id: 'EU' },
          category: '__proto__',
          label: 'Team A',
          coordinates: [15, 50],
          value: 4,
          rowIds: ['0', '1'],
        },
        { zone: { id: 'EU' }, category: 'B', value: 2, rowIds: ['2'] },
        { zone: { id: 'NA' }, category: '__proto__', value: 7, rowIds: ['3'] },
        {
          zone: { id: 'EU' },
          category: null,
          label: null,
          value: 0,
          rowIds: ['4'],
        },
        { zone: { id: 'EU' }, category: 'null', value: 0, rowIds: ['5'] },
      ],
    });
    const reversed = project(config, {
      ...data,
      rowIds: [...data.rowIds].reverse(),
      label: () => 'Renamed',
    });
    if (first.status !== 'ready' || reversed.status !== 'ready')
      throw Error('Expected groups');
    const keys = new Set(first.points.map(p => p.key));
    expect(keys.size).toBe(5);
    expect(new Set(reversed.points.map(p => p.key))).toEqual(keys);
    expect(
      project(
        { ...pies, categoryId: 'open' },
        rows(west, east, paris, { ...west, open: null })
      )
    ).toMatchObject({
      points: [
        { category: false, label: null, value: 2, rowIds: ['0', '2'] },
        { category: true, label: null, value: 1 },
        { category: null, value: 1 },
      ],
    });
  });

  it.each([clusters, pies])(
    'excludes each invalid $mode input once and keeps real zero',
    display => {
      const config = { ...display, weightId: 'qty', zoneId: 'EU' };
      const bad = rows(
        { ...west, lat: null, qty: -1 },
        { ...west, lon: 181, qty: -1 },
        { ...canada, qty: -1 },
        { ...west, qty: null },
        { ...west, qty: NaN },
        { ...east, qty: -4 },
        { ...paris, qty: '1' },
        west
      );
      const onlyZero = project(config, bad);
      expect(onlyZero).not.toHaveProperty('mapBounds');
      expect(onlyZero).toMatchObject({
        status: 'ready',
        points: [{ value: 0, missing: 0, rowIds: ['7'] }],
        excluded: [
          { rowId: '0', reason: 'missing-latitude' },
          { rowId: '1', reason: 'invalid-longitude' },
          { rowId: '2', reason: 'outside-zone' },
          { rowId: '3', reason: 'missing-value' },
          { rowId: '4', reason: 'invalid-value' },
          { rowId: '5', reason: 'invalid-value' },
          { rowId: '6', reason: 'invalid-value' },
        ],
      });
      const empty = project(config, rows({ ...west, qty: -1 }));
      expect(empty).toMatchObject({
        status: 'empty',
        points: [],
        excluded: [{ rowId: '0', reason: 'invalid-value' }],
      });
      expect(empty).not.toHaveProperty('mapBounds');
      const huge = { ...east, qty: Number.MAX_VALUE };
      expect(project(config, rows(huge, { ...huge, team: 'B' }))).toEqual({
        status: 'error',
      });
    }
  );

  it('admits only scalar numeric weights and exclusive categories, never relation values', () => {
    const cell = vi.fn(source.cell);
    for (const display of [
      { ...pies, categoryId: 'links' },
      { ...pies, categoryId: 'unknown' },
      { ...pies, categoryId: 'qty' },
      { ...clusters, weightId: 'team' },
      { ...clusters, weightId: 'links' },
    ])
      expect(project(display, { ...source, cell })).toEqual({
        status: 'invalid',
        reason: 'incompatible-property',
      });
    expect(cell).not.toHaveBeenCalled();
    expect(project(pies, rows({ ...west, team: ['A', 'B'] }))).toMatchObject({
      status: 'empty',
      points: [],
      excluded: [{ rowId: '0', reason: 'invalid-value' }],
    });
    expect(project(clusters, { ...source, rowIds: ['0', '0'] })).toEqual({
      status: 'incomplete',
    });
  });
});

function mapView() {
  const context = fixture(11);
  const { columns, dataSource } = context;
  columns.value = [...columns.value, 'lat', 'lon'];
  const { propertyTypeGet, cellValueGet } = dataSource;
  const read = vi.fn((rowId: string, id: string) => {
    if (id === 'lat') return west.lat;
    if (id === 'lon') return west.lon;
    return cellValueGet(rowId, id);
  });
  Object.assign(dataSource, {
    propertyTypeGet: (id: string) =>
      id === 'lon' || id === 'lat' ? 'number' : propertyTypeGet(id),
    cellValueGet: read,
  });
  return { ...context, read };
}

describe('live map access', () => {
  it('checks active properties and the hidden filter before reading any cells', () => {
    const { view, status, dataSource, read } = mapView();
    status.value = 'unavailable';
    const config = query({ ...pies, weightId: 'qty' });
    expect(calculateChart(view, config, undefined, atlas)).toEqual({
      status: 'unavailable',
    });
    expect(dataSource.calculationStatus).toHaveBeenLastCalledWith([
      'lat',
      'lon',
      'team',
      'qty',
      'open',
    ]);
    expect(read).not.toHaveBeenCalled();
    status.value = 'ready';
    const points = query({
      mode: 'points',
      categoryId: 'removed',
      weightId: 'removed',
    });
    expect(calculateChart(view, points).status).toBe('ready');
    expect(dataSource.calculationStatus).toHaveBeenLastCalledWith([
      'lat',
      'lon',
      'open',
    ]);
    const counts = query({ ...clusters, categoryId: 'removed' });
    expect(calculateChart(view, counts, undefined, atlas).status).toBe('ready');
    expect(dataSource.calculationStatus).toHaveBeenLastCalledWith([
      'lat',
      'lon',
      'open',
    ]);
    expect(read.mock.calls.some(([, id]) => id === 'removed')).toBe(false);
  });

  it.each(['team', 'qty'])(
    'drops the entire calculation before an unreadable %s cell is read',
    propertyId => {
      const { view, dataSource, read } = mapView();
      const state = signal('pending');
      Object.assign(dataSource, {
        cellStatus: (rowId: string, id: string) =>
          rowId === '10' && id === propertyId ? state.value : 'ready',
      });
      const calculate = () =>
        calculateChart(
          view,
          query({ ...pies, weightId: 'qty' }),
          undefined,
          atlas
        );
      expect(calculate()).toEqual({ status: 'loading' });
      state.value = 'error';
      expect(calculate()).toEqual({ status: 'error' });
      expect(read).not.toHaveBeenCalled();
      state.value = 'ready';
      expect(calculate()).toMatchObject({
        status: 'ready',
        points: [
          { value: 0, rowIds: ['0'] },
          { value: 10, rowIds: ['10'] },
        ],
        excluded: [{ rowId: '5', reason: 'missing-value' }],
      });
    }
  );

  it('resolves a slice again after filtering, reordering, zoom and loss of access', () => {
    const { view, closed, rows$, status, read } = mapView();
    const config = query({ ...pies, categoryId: 'open' });
    const result = calculateChart(view, config, undefined, atlas);
    if (result.status !== 'ready' || !result.points[0])
      throw Error('Missing slice');
    expect(result.points).toMatchObject([
      { category: true, value: 3, rowIds: ['0', '5', '10'] },
    ]);
    const { key } = result.points[0];
    const resolve = (geography = atlas) =>
      resolveChartPoint(view, config, key, undefined, geography);
    rows$.value = [...rows$.value].reverse();
    closed.value = true;
    expect(resolve()).toMatchObject({ rowIds: ['10', '5'], value: 2 });
    expect(resolve({ ...atlas, level: 'country' })).toBeUndefined();
    read.mockClear();
    status.value = 'unavailable';
    expect(resolve()).toBeUndefined();
    expect(read).not.toHaveBeenCalled();
  });
});
