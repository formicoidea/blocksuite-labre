import type { ChartQuery, ChartThreshold } from '../../core/chart/types.js';
import type { ChromeWording } from '@labre/affine-shared/services';

import type { ViewMeasure } from '../../core/statistics/view-calculation.js';
import { DATA_VIEW_TYPE_NUMBER } from '../../translations.js';
import type { ChartSettings } from './define.js';
import {
  CHART_TYPE_BAR,
  CHART_TYPE_DONUT,
  CHART_TYPE_LINE,
  CHART_TYPE_MAP,
} from './translations.js';

export type ChartType = ChartQuery['type'];
export type ChartFieldKind = 'number' | 'date' | 'boolean' | 'tag';
export type ChartField = { id: string; kind: ChartFieldKind };

export const CHART_TYPES: readonly ChartType[] = [
  'number',
  'bar',
  'donut',
  'line',
  'map',
];

/** Keyed by the stored `type`, so a new type is a compile error here. */
export const CHART_TYPE_WORDINGS: Record<ChartType, ChromeWording> = {
  // The property type's word: a chart of one number reads the same.
  number: DATA_VIEW_TYPE_NUMBER,
  bar: CHART_TYPE_BAR,
  donut: CHART_TYPE_DONUT,
  line: CHART_TYPE_LINE,
  map: CHART_TYPE_MAP,
};

/** A position needs both components (G). */
const COORDINATES = 2;

const isCategory = (field: ChartField) =>
  field.kind === 'boolean' || field.kind === 'tag';
const numbersOf = (fields: readonly ChartField[]) =>
  fields.filter(field => field.kind === 'number');

/**
 * The types this schema can answer (D1, D2): a measure always, categories
 * need an exclusive property (single select or checkbox, never a list), a
 * line a date, a map two numbers the user names as coordinates (G).
 */
const TYPE_AVAILABLE: Record<
  ChartType,
  (fields: readonly ChartField[], readings: boolean) => boolean
> = {
  number: () => true,
  bar: fields => fields.some(isCategory),
  donut: fields => fields.some(isCategory),
  line: (fields, readings) =>
    readings || fields.some(field => field.kind === 'date'),
  map: fields => numbersOf(fields).length >= COORDINATES,
};

/** `readings`: the source keeps successive readings (P2, D5). */
export function compatibleTypes(
  fields: readonly ChartField[],
  readings = false
): ChartType[] {
  return CHART_TYPES.filter(type => TYPE_AVAILABLE[type](fields, readings));
}

export const thresholdApplies = (type: ChartType) =>
  type === 'bar' || type === 'line';

/**
 * One line per row (P3): a readings line of a numeric measure only, a row
 * having no count of its own. The engine refuses `splitByRow` elsewhere.
 */
export const splitApplies = (settings: ChartSettings | undefined) =>
  settings?.type === 'line' &&
  settings.axis.kind === 'readings' &&
  settings.measure.operation !== 'count-all';

/**
 * `splitByRow` kept across a compatible change (another numeric property,
 * another operation) and dropped by count, a date axis or another type, so a
 * stored query never turns invalid behind the reader's back.
 */
export function keepSplit(settings: ChartSettings): ChartSettings {
  if (settings.type !== 'line' || !('splitByRow' in settings)) return settings;
  const { splitByRow, ...rest } = settings;
  return splitByRow && splitApplies(settings) ? settings : rest;
}

export function measureOf(settings: ChartSettings | undefined): ViewMeasure {
  return settings && 'measure' in settings
    ? settings.measure
    : { operation: 'count-all' };
}

type Kept = {
  base: Pick<ChartSettings, 'version' | 'labels' | 'legend' | 'accent'>;
  measure: ViewMeasure;
  threshold: { threshold?: ChartThreshold };
  category: ChartField | undefined;
  sort: { sort?: 'source' | 'ascending' | 'descending' };
  fields: readonly ChartField[];
  timeZone: string;
  readings: boolean;
};

const BUILD: Record<ChartType, (kept: Kept) => ChartSettings | undefined> = {
  number: ({ base, measure }) => ({ ...base, type: 'number', measure }),
  bar: ({ base, measure, category, sort, threshold }) =>
    category && {
      ...base,
      type: 'bar',
      measure,
      groupBy: category.id,
      ...sort,
      ...threshold,
    },
  donut: ({ base, measure, category, sort }) =>
    category && {
      ...base,
      type: 'donut',
      measure,
      groupBy: category.id,
      ...sort,
    },
  // The readings first where the source keeps them: they are the series D5
  // asks for; a date property is the fallback.
  line: ({ base, measure, fields, timeZone, threshold, readings }) => {
    const date = fields.find(field => field.kind === 'date');
    if (!readings && !date) return;
    return {
      ...base,
      type: 'line',
      measure,
      axis:
        readings || !date
          ? { kind: 'readings' }
          : { kind: 'date', propertyId: date.id, period: 'month', timeZone },
      ...threshold,
    };
  },
  map: ({ base, fields }) => {
    const [latitude, longitude] = numbersOf(fields);
    return (
      latitude &&
      longitude && {
        ...base,
        type: 'map',
        latitudeId: latitude.id,
        longitudeId: longitude.id,
      }
    );
  },
};

/**
 * Switch type, keeping what still means something: the measure, labels,
 * legend, accent, sort and, between bars and line, the threshold. A first
 * compatible property fills a new axis; the user changes it next. A map takes
 * the first two numbers and names them in the bar, where the user swaps them
 * (G: an explicit assignment, never a silent guess left unseen).
 */
export function retarget(
  settings: ChartSettings | undefined,
  type: ChartType,
  fields: readonly ChartField[],
  timeZone: string,
  readings = false
): { settings: ChartSettings | undefined; thresholdDropped: boolean } {
  const previousThreshold =
    settings && 'threshold' in settings ? settings.threshold : undefined;
  const applies = thresholdApplies(type);
  const groupBy = settings && 'groupBy' in settings ? settings.groupBy : '';
  const next = BUILD[type]({
    base: {
      version: 1,
      ...(settings?.labels === undefined ? {} : { labels: settings.labels }),
      ...(settings?.legend === undefined ? {} : { legend: settings.legend }),
      ...(settings?.accent === undefined ? {} : { accent: settings.accent }),
    },
    measure: measureOf(settings),
    threshold:
      previousThreshold && applies ? { threshold: previousThreshold } : {},
    category:
      fields.find(field => field.id === groupBy && isCategory(field)) ??
      fields.find(isCategory),
    sort:
      settings && 'sort' in settings && settings.sort
        ? { sort: settings.sort }
        : {},
    fields,
    timeZone,
    readings,
  });
  const split =
    settings?.type === 'line' && settings.splitByRow
      ? { splitByRow: true }
      : {};
  return {
    settings:
      next?.type === 'line'
        ? keepSplit({ ...next, ...split })
        : (next ?? settings),
    thresholdDropped: !!next && !!previousThreshold && !applies,
  };
}

/** The zone the reader sees dates in, written once with a date axis. */
export const readerTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;
