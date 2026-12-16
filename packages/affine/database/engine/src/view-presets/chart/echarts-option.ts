import type { ChartPoint, ChartResult } from '../../core/chart/types.js';

import { equalEarth } from './equal-earth.js';
import { MAP_ID, ZOOM_LIMITS } from './map-navigation.js';
export { navigateMap } from './map-navigation.js';

type ReadyResult = Extract<ChartResult, { status: 'ready' | 'empty' }>;

/** Resolved colours: a canvas reads no CSS variable. */
export type ChartColors = {
  /** The series colours, the stored accent first (Labre icon palette). */
  series: readonly string[];
  threshold: string;
  text: string;
  secondaryText: string;
  line: string;
  /** The land of the world outline, a neutral surface. */
  area: string;
};

export type ChartOptionInput = {
  result: ReadyResult;
  orientation?: 'horizontal' | 'vertical';
  labels?: boolean;
  legend?: boolean;
  colors: ChartColors;
  reducedMotion: boolean;
  seriesLabelOf?: (rowId: string) => string;
  labelOf: (point: ChartPoint) => string;
  format: (value: number) => string;
  formatX: (x: number) => string;
  /** The registered world outline; absent, points sit on a bare graticule. */
  worldMap?: string;
};

type Option = Record<string, unknown>;

/** Geodetic bounds of the input before projection. */
const LONGITUDE = 180;
const LATITUDE = 90;
const DONUT_RADIUS = ['48%', '72%'];
const POINT_SIZE = 8;
/** The whole WGS 84 extent, north-west then south-east corner. */
const WORLD: [[number, number], [number, number]] = [
  [-LONGITUDE, LATITUDE],
  [LONGITUDE, -LATITUDE],
];
const GRATICULE = { longitude: 60, latitude: 30 };
const GRID_OPACITY = 0.5;
const THRESHOLD_WIDTH = 2;
/** The 4px spacing base (DESIGN.md): 8 around, 16 right for the last label, 24 above for value labels. */
const GRID = { left: 8, right: 16, top: 24, bottom: 8 };

const axisStyle = (colors: ChartColors) => ({
  axisLine: { lineStyle: { color: colors.line } },
  axisLabel: { color: colors.secondaryText },
  splitLine: { lineStyle: { color: colors.line, opacity: GRID_OPACITY } },
});

const markThreshold = (
  input: ChartOptionInput,
  axis: 'xAxis' | 'yAxis'
): Option | undefined => {
  const threshold = input.result.threshold;
  if (!threshold) return;
  return {
    silent: true,
    symbol: 'none',
    lineStyle: {
      color: input.colors.threshold,
      type: 'dashed',
      width: THRESHOLD_WIDTH,
    },
    label: {
      color: input.colors.text,
      // Outside-end labels are clipped by the chart's canvas.
      position: axis === 'yAxis' ? 'insideEndTop' : 'insideStartTop',
      formatter: () =>
        [threshold.label, input.format(threshold.value)]
          .filter(Boolean)
          .join(' '),
    },
    data: [{ [axis]: threshold.value }],
  };
};

/** Include targets outside the observed range in the numeric axis. */
function thresholdExtent({ result }: ChartOptionInput) {
  const target = result.threshold?.value;
  if (target === undefined) return {};
  const measured = result.points.map(point => point.value ?? 0);
  return {
    ...(measured.every(value => value < target) && target > 0
      ? { max: target }
      : {}),
    ...(measured.every(value => value > target) && target < 0
      ? { min: target }
      : {}),
  };
}

const valueLabel = (input: ChartOptionInput, position: string) => ({
  show: !!input.labels,
  position,
  color: input.colors.text,
  formatter: (params: { value: unknown }) => {
    const value = Array.isArray(params.value) ? params.value[1] : params.value;
    return typeof value === 'number' ? input.format(value) : '';
  },
});

/** The engine emits a rectangular series-major matrix with explicit gaps. */
function seriesLength(result: ReadyResult): number {
  const id = result.points[0]?.seriesId;
  if (id === undefined) return result.points.length;
  const boundary = result.points.findIndex(point => point.seriesId !== id);
  return boundary < 0 ? result.points.length : boundary;
}

export function chartPointIndex(
  result: ReadyResult,
  seriesIndex: number,
  dataIndex: number
): number {
  const size = seriesLength(result);
  const index = seriesIndex * size + dataIndex;
  return Number.isInteger(seriesIndex) &&
    Number.isInteger(dataIndex) &&
    seriesIndex >= 0 &&
    dataIndex >= 0 &&
    dataIndex < size &&
    index < result.points.length
    ? index
    : -1;
}

export function chartPointPosition(result: ReadyResult, index: number) {
  const size = seriesLength(result) || 1;
  return { seriesIndex: Math.floor(index / size), dataIndex: index % size };
}

const LEGEND_SPACE = 40;
const LINE_SYMBOLS = ['circle', 'rect', 'triangle', 'diamond', 'roundRect'];
function lineSeries(input: ChartOptionInput) {
  const { result, colors } = input;
  const split = result.points[0]?.seriesId !== undefined;
  const size = seriesLength(result) || 1;
  const series: Option[] = [];
  const names = new Set<string>();
  for (let start = 0; start < result.points.length; start += size) {
    const rowId = result.points[start]?.seriesId;
    const index = series.length;
    const color = colors.series[index % colors.series.length];
    const label =
      rowId === undefined
        ? undefined
        : input.seriesLabelOf?.(rowId)?.trim() || String(index + 1);
    // ECharts toggles series by name. Two records can have the same title.
    let name = label;
    let suffix = 2;
    while (name && names.has(name)) name = `${label} (${suffix++})`;
    if (name) names.add(name);
    series.push({
      type: 'line',
      ...(split
        ? { name, symbol: LINE_SYMBOLS[index % LINE_SYMBOLS.length] }
        : {}),
      smooth: false,
      connectNulls: false,
      showSymbol: true,
      symbolSize: POINT_SIZE,
      data: result.points
        .slice(start, start + size)
        .map(point => [point.x, point.value ?? '-']),
      itemStyle: { color },
      lineStyle: { color },
      label: valueLabel(input, 'top'),
      markLine: index === 0 ? markThreshold(input, 'yAxis') : undefined,
    });
  }
  if (!split || input.legend === false) return { series };
  return {
    series,
    grid: { ...GRID, bottom: LEGEND_SPACE },
    legend: {
      type: 'scroll',
      bottom: 0,
      selectedMode: false,
      textStyle: { color: colors.text, width: 160, overflow: 'truncate' },
      pageTextStyle: { color: colors.secondaryText },
      pageIconColor: colors.text,
      pageIconInactiveColor: colors.line,
    },
  };
}

const BUILD: Record<
  Exclude<ReadyResult['type'], 'number'>,
  (input: ChartOptionInput) => Option
> = {
  bar: input => {
    const horizontal = input.orientation === 'horizontal';
    const category = {
      type: 'category',
      data: input.result.points.map(input.labelOf),
      ...axisStyle(input.colors),
    };
    const value = {
      ...thresholdExtent(input),
      type: 'value',
      ...axisStyle(input.colors),
      axisLabel: {
        color: input.colors.secondaryText,
        formatter: input.format,
      },
    };
    return {
      xAxis: horizontal ? value : category,
      yAxis: horizontal ? { ...category, inverse: true } : value,
      series: [
        {
          type: 'bar',
          // A null measure (an average over no values) is a hole, not a zero.
          data: input.result.points.map(point => point.value ?? '-'),
          itemStyle: { color: input.colors.series[0] },
          label: valueLabel(input, horizontal ? 'right' : 'top'),
          markLine: markThreshold(input, horizontal ? 'xAxis' : 'yAxis'),
        },
      ],
    };
  },
  donut: input => ({
    legend: {
      show: input.legend ?? true,
      bottom: 0,
      textStyle: { color: input.colors.text },
    },
    series: [
      {
        type: 'pie',
        radius: DONUT_RADIUS,
        avoidLabelOverlap: true,
        data: input.result.points.map((point, index) => ({
          name: input.labelOf(point),
          value: point.value ?? 0,
          itemStyle: {
            color: input.colors.series[index % input.colors.series.length],
          },
        })),
        label: {
          show: !!input.labels,
          color: input.colors.text,
          formatter: (params: { name: string; value: number }) =>
            `${params.name}: ${input.format(params.value)}`,
        },
      },
    ],
  }),
  line: input => ({
    xAxis: {
      type: input.result.axisKind === 'relative' ? 'value' : 'time',
      ...axisStyle(input.colors),
      axisLabel: {
        color: input.colors.secondaryText,
        formatter: input.formatX,
      },
    },
    yAxis: {
      ...thresholdExtent(input),
      type: 'value',
      ...axisStyle(input.colors),
      axisLabel: { color: input.colors.secondaryText, formatter: input.format },
    },
    ...lineSeries(input),
  }),
  map: input =>
    input.worldMap ? onWorldMap(input, input.worldMap) : onGraticule(input),
};

/** Points on the offline outline (P4): drag to pan, click points only. */
const onWorldMap = (input: ChartOptionInput, map: string): Option => ({
  animation: false,
  geo: {
    id: MAP_ID,
    map,
    boundingCoords: WORLD,
    center: [0, 0],
    projection: equalEarth,
    silent: true,
    roam: 'move',
    scaleLimit: ZOOM_LIMITS,
    selectedMode: false,
    emphasis: { disabled: true },
    itemStyle: { areaColor: input.colors.area, borderColor: input.colors.line },
  },
  series: [
    {
      type: 'scatter',
      coordinateSystem: 'geo',
      symbolSize: POINT_SIZE,
      itemStyle: { color: input.colors.series[0] },
      data: input.result.points.map(point => point.coordinates ?? '-'),
    },
  ],
});

/** When the outline cannot load: the same points on a bare graticule. */
const onGraticule = (input: ChartOptionInput): Option => ({
  xAxis: {
    type: 'value',
    min: -LONGITUDE,
    max: LONGITUDE,
    interval: GRATICULE.longitude,
    ...axisStyle(input.colors),
  },
  yAxis: {
    type: 'value',
    min: -LATITUDE,
    max: LATITUDE,
    interval: GRATICULE.latitude,
    ...axisStyle(input.colors),
  },
  series: [
    {
      type: 'scatter',
      symbolSize: POINT_SIZE,
      itemStyle: { color: input.colors.series[0] },
      data: input.result.points.map(point => point.coordinates ?? '-'),
    },
  ],
});

/**
 * The ECharts option for a computed result: drawing only, every number
 * already decided by the engine. Patterns (decals) back colour, so series
 * never rely on hue alone (D3); animation follows `prefers-reduced-motion`.
 */
export function chartOption(input: ChartOptionInput): Option | undefined {
  if (input.result.type === 'number') return;
  return {
    animation: !input.reducedMotion,
    // Our own label and table describe the chart: ECharts' generated
    // description would be English and say less.
    aria: { enabled: true, label: { enabled: false }, decal: { show: true } },
    textStyle: { fontFamily: 'inherit' },
    grid: GRID,
    ...BUILD[input.result.type](input),
  };
}
