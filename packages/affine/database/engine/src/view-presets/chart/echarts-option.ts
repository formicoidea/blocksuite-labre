import type { ChartPoint, ChartResult } from '../../core/chart/types.js';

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
  labelOf: (point: ChartPoint) => string;
  format: (value: number) => string;
  formatX: (x: number) => string;
  /** The registered world outline; absent, points sit on a bare graticule. */
  worldMap?: string;
};

type Option = Record<string, unknown>;

/** Equirectangular bounds of WGS 84 (PRD §G). */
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
      formatter: `${threshold.label} ${input.format(threshold.value)}`,
    },
    data: [{ [axis]: threshold.value }],
  };
};

const valueLabel = (input: ChartOptionInput, position: string) => ({
  show: !!input.labels,
  position,
  color: input.colors.text,
  formatter: (params: { value: unknown }) => {
    const value = Array.isArray(params.value) ? params.value[1] : params.value;
    return typeof value === 'number' ? input.format(value) : '';
  },
});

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
      type: 'value',
      ...axisStyle(input.colors),
      axisLabel: { color: input.colors.secondaryText, formatter: input.format },
    },
    series: [
      {
        type: 'line',
        // Real gaps between instants, a break where a measure is missing, no
        // smoothing: §6 contract 3.
        smooth: false,
        connectNulls: false,
        showSymbol: true,
        symbolSize: POINT_SIZE,
        data: input.result.points.map(point => [point.x, point.value ?? '-']),
        itemStyle: { color: input.colors.series[0] },
        lineStyle: { color: input.colors.series[0] },
        label: valueLabel(input, 'top'),
        markLine: markThreshold(input, 'yAxis'),
      },
    ],
  }),
  map: input =>
    input.worldMap ? onWorldMap(input, input.worldMap) : onGraticule(input),
};

/** Points on the offline outline (P4): no roaming, the outline itself inert. */
const onWorldMap = (input: ChartOptionInput, map: string): Option => ({
  geo: {
    map,
    boundingCoords: WORLD,
    silent: true,
    roam: false,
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
