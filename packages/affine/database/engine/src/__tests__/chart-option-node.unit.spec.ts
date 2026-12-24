// @vitest-environment node
/**
 * A server draws a view's charts through `./chart-option`: rows to points,
 * points to an option, the option to an SVG, with no DOM and no Lit.
 */
import { init, registerMap } from 'echarts';
import { expect, test, vi } from 'vitest';

import { calculateChartRows, parseChartQuery } from '../calculations.js';
import {
  CHART_MAP_NAME,
  chartOption,
  chartPalette,
  chartWorldMap,
  fitMap,
  homeExtent,
  thresholdColor,
} from '../chart-option.js';

vi.mock('lit', () => {
  throw new Error('A chart option must not load Lit');
});

const SIZE = { width: 640, height: 360 };
const DATA: Record<string, Record<string, unknown>> = {
  a: { stage: 'todo', phase: 'one', amount: 4, y: 2, lat: 48, lon: 2 },
  b: { stage: 'todo', phase: 'two', amount: 9, y: 5, lat: 40, lon: -3 },
  c: { stage: 'done', phase: 'two', amount: 6, y: 7, lat: 52, lon: 13 },
};
const DAYS: Record<string, string> = {
  a: '2026-01-05',
  b: '2026-02-09',
  c: '2026-03-16',
};
const LINKS: Record<string, string[]> = { a: ['b', 'c'], b: ['c'], c: [] };
const KINDS = { stage: 'tag', phase: 'tag', day: 'date', next: 'relation' };

const rows: Parameters<typeof calculateChartRows>[0] = {
  status: 'ready',
  rowIds: Object.keys(DATA),
  kind: id => (KINDS[id as keyof typeof KINDS] ?? 'number') as 'number',
  cell: (row, id) => (id === 'day' ? DAYS[row] : DATA[row]?.[id]),
  label: (_, tag) => tag,
  title: row => row,
  relations: row => (LINKS[row] ?? []).map(id => ({ id, title: id })),
};

const measure = { operation: 'sum', propertyId: 'amount' };
const grouped = { measure, groupBy: 'stage' };
const day = { kind: 'date', propertyId: 'day', period: 'month' };
const threshold = { value: 5, label: 'Goal', accent: 'red' };
const CHARTS = [
  { type: 'bar', ...grouped, threshold },
  { type: 'donut', ...grouped },
  { type: 'pie', ...grouped },
  { type: 'treemap', ...grouped, subGroupBy: 'phase' },
  { type: 'scatter', xId: 'amount', yId: 'y' },
  { type: 'quadrant', xId: 'amount', yId: 'y' },
  { type: 'boxplot', groupBy: 'stage', propertyId: 'amount' },
  { type: 'graph', relationId: 'next' },
  { type: 'chord', relationId: 'next' },
  { type: 'sankey', measure, fromId: 'stage', toId: 'phase' },
  { type: 'line', measure, axis: { ...day, timeZone: 'UTC' } },
  { type: 'map', latitudeId: 'lat', longitudeId: 'lon' },
];

/** What a host without a stylesheet makes of a token: its fallback. */
const resolve = (css: string) => /#[0-9a-f]+/i.exec(css)?.[0] ?? css;

test.each(CHARTS)('$type is drawn as SVG under Node', chart => {
  expect(typeof document).toBe('undefined');
  const query = parseChartQuery({
    version: 1,
    viewId: 'view',
    sourceId: 'source',
    ...chart,
  });
  if (!query) throw new Error('Expected a valid query');
  const result = calculateChartRows(rows, query);
  if (result.status !== 'ready') throw new Error(JSON.stringify(result));
  const series = chartPalette(resolve);
  const map = result.type === 'map';
  if (map)
    registerMap(
      CHART_MAP_NAME,
      chartWorldMap() as Parameters<typeof registerMap>[1]
    );
  const home = homeExtent(result.points, result.mapBounds, undefined, false);
  const option = chartOption({
    result,
    colors: {
      series,
      threshold: resolve(thresholdColor(threshold.accent)),
      text: '#121212',
      secondaryText: '#8e8d91',
      line: '#e3e2e4',
      area: '#f4f4f5',
    },
    reducedMotion: true,
    labelOf: point => point.label ?? '',
    format: String,
    formatX: x => new Date(x).toISOString().slice(0, 10),
    worldMap: map ? CHART_MAP_NAME : undefined,
    mapViewport: map ? fitMap(SIZE, home.bounds) : undefined,
  });
  if (!option) throw new Error('Expected an option');
  const instance = init(null, null, { renderer: 'svg', ssr: true, ...SIZE });
  instance.setOption(option);
  const svg = instance.renderToSVGString();
  instance.dispose();
  expect(svg).toMatch(/^<svg/);
  expect(svg).not.toContain('NaN');
  // A series colour is a mark drawn from the data, never an axis.
  expect(svg).toContain(series[0]);
  if ('threshold' in chart) expect(svg).toContain('Goal 5');
});
