import type {
  ChartQuery,
  ChartThreshold,
  MapDisplay,
} from '../../core/chart/types.js';
import type { ChromeWording } from '@labre/affine-shared/services';

import type { ViewMeasure } from '../../core/statistics/view-calculation.js';
import { DATA_VIEW_TYPE_NUMBER } from '../../translations.js';
import type { ChartSettings } from './define.js';
import { mapZones } from './map-zones.js';
import {
  CHART_TYPE_BAR,
  CHART_TYPE_BOXPLOT,
  CHART_TYPE_CHORD,
  CHART_TYPE_DONUT,
  CHART_TYPE_GRAPH,
  CHART_TYPE_LINE,
  CHART_TYPE_MAP,
  CHART_TYPE_PIE,
  CHART_TYPE_QUADRANT,
  CHART_TYPE_SANKEY,
  CHART_TYPE_SCATTER,
  CHART_TYPE_TREEMAP,
} from './translations.js';

export type ChartType = ChartQuery['type'];
export type ChartFieldKind = 'number' | 'date' | 'boolean' | 'tag' | 'relation';
/** `temporal`: the source keeps this property's successive readings. */
export type ChartField = {
  id: string;
  kind: ChartFieldKind;
  temporal?: boolean;
};

/**
 * The type menu's families, in order, a divider between two: one figure,
 * values on an axis, parts of a whole, positions, flows and links.
 */
export const CHART_TYPE_FAMILIES: readonly (readonly ChartType[])[] = [
  ['number'],
  ['bar', 'line', 'boxplot'],
  ['donut', 'pie', 'treemap'],
  ['scatter', 'quadrant', 'map'],
  ['sankey', 'graph', 'chord'],
];

export const CHART_TYPES: readonly ChartType[] = CHART_TYPE_FAMILIES.flat();

/** Keyed by the stored `type`, so a new type is a compile error here. */
export const CHART_TYPE_WORDINGS: Record<ChartType, ChromeWording> = {
  // The property type's word: a chart of one number reads the same.
  number: DATA_VIEW_TYPE_NUMBER,
  bar: CHART_TYPE_BAR,
  donut: CHART_TYPE_DONUT,
  line: CHART_TYPE_LINE,
  map: CHART_TYPE_MAP,
  pie: CHART_TYPE_PIE,
  treemap: CHART_TYPE_TREEMAP,
  scatter: CHART_TYPE_SCATTER,
  quadrant: CHART_TYPE_QUADRANT,
  boxplot: CHART_TYPE_BOXPLOT,
  graph: CHART_TYPE_GRAPH,
  chord: CHART_TYPE_CHORD,
  sankey: CHART_TYPE_SANKEY,
};

/** A position needs both components (G), a flow between properties both ends. */
const PAIR = 2;

export const isCategory = (field: ChartField) =>
  field.kind === 'boolean' || field.kind === 'tag';
export const numbersOf = <F extends ChartField>(fields: readonly F[]) =>
  fields.filter(field => field.kind === 'number');
export const categoriesOf = <F extends ChartField>(fields: readonly F[]) =>
  fields.filter(isCategory);
/** A stage is a category whose successive readings the source keeps. */
export const stagesOf = <F extends ChartField>(fields: readonly F[]) =>
  fields.filter(field => isCategory(field) && !!field.temporal);
export const relationsOf = <F extends ChartField>(fields: readonly F[]) =>
  fields.filter(field => field.kind === 'relation');

/** The measures a type accepts, all of them when absent. */
export const measureOperations = (
  type: ChartType
): readonly ViewMeasure['operation'][] | undefined =>
  type === 'sankey' ? ['count-all', 'sum'] : undefined;

/** The types whose query carries a `measure`. */
export const measureApplies = (type: ChartType) =>
  type === 'number' ||
  type === 'bar' ||
  type === 'line' ||
  type === 'donut' ||
  type === 'pie' ||
  type === 'treemap' ||
  type === 'sankey';

/**
 * The types this schema can answer (D1, D2): a measure always, categories
 * need an exclusive property (single select or checkbox, never a list), a
 * line a date, positions two numbers the user names (G), links a relation,
 * a flow two categories or one whose readings the source keeps.
 */
const TYPE_AVAILABLE: Record<
  ChartType,
  (fields: readonly ChartField[], readings: boolean) => boolean
> = {
  number: () => true,
  bar: fields => fields.some(isCategory),
  donut: fields => fields.some(isCategory),
  pie: fields => fields.some(isCategory),
  treemap: fields => fields.some(isCategory),
  line: (fields, readings) =>
    readings || fields.some(field => field.kind === 'date'),
  map: fields => numbersOf(fields).length >= PAIR,
  scatter: fields => numbersOf(fields).length >= PAIR,
  quadrant: fields => numbersOf(fields).length >= PAIR,
  boxplot: fields => fields.some(isCategory) && numbersOf(fields).length > 0,
  graph: fields => relationsOf(fields).length > 0,
  chord: fields => relationsOf(fields).length > 0,
  sankey: fields =>
    categoriesOf(fields).length >= PAIR || stagesOf(fields).length > 0,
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

/** A legend names slices, or the rows of a line per row. */
export const legendApplies = (settings: ChartSettings) =>
  settings.type === 'donut' ||
  settings.type === 'pie' ||
  (settings.type === 'map' && settings.mapDisplay?.mode === 'pies') ||
  (settings.type === 'line' && !!settings.splitByRow);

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

/** A flow weighs its rows, or sums a number at arrival; nothing else. */
const flowMeasure = (measure: ViewMeasure): ViewMeasure =>
  measure.operation === 'sum' ? measure : { operation: 'count-all' };

type Base = Pick<
  ChartSettings,
  'version' | 'labels' | 'arrows' | 'legend' | 'accent' | 'numberDisplay'
>;

type Kept = {
  base: Base;
  measure: ViewMeasure;
  threshold: { threshold?: ChartThreshold };
  category: ChartField | undefined;
  sort: { sort?: 'source' | 'ascending' | 'descending' };
  fields: readonly ChartField[];
  timeZone: string;
  readings: boolean;
  /** The property the previous settings named under `key`, if among `candidates`. */
  prior: (key: string, candidates: readonly ChartField[]) => string | undefined;
};

/** The previous choice, else the first candidate (a first fill the user changes next). */
const pick = (kept: Kept, key: string, candidates: readonly ChartField[]) =>
  kept.prior(key, candidates) ?? candidates[0]?.id;

/**
 * Two distinct properties: the first previous pair still valid, else the
 * first two candidates. A map's coordinates become a scatter's axes, longitude
 * across, and back.
 */
function pair(
  kept: Kept,
  keys: readonly (readonly [string, string])[],
  candidates: readonly ChartField[]
): [string, string] | undefined {
  const previous = keys
    .map(([a, b]) => [kept.prior(a, candidates), kept.prior(b, candidates)])
    .find(([first, second]) => first && second && first !== second);
  if (previous) return previous as [string, string];
  const [first, second] = candidates;
  return first && second ? [first.id, second.id] : undefined;
}

const POSITIONS = [
  ['xId', 'yId'],
  ['longitudeId', 'latitudeId'],
] as const;
const COORDINATES = [
  ['latitudeId', 'longitudeId'],
  ['yId', 'xId'],
] as const;

const positions =
  (type: 'scatter' | 'quadrant') =>
  (kept: Kept): ChartSettings | undefined => {
    const axes = pair(kept, POSITIONS, numbersOf(kept.fields));
    return axes && { ...kept.base, type, xId: axes[0], yId: axes[1] };
  };

const links =
  (type: 'graph' | 'chord') =>
  (kept: Kept): ChartSettings | undefined => {
    const relationId = pick(kept, 'relationId', relationsOf(kept.fields));
    if (!relationId) return;
    return { ...kept.base, type, relationId };
  };

function sankeyOf(
  base: Base,
  measure: ViewMeasure,
  stageId: string | undefined,
  ends: [string, string] | undefined
): ChartSettings | undefined {
  if (stageId) return { ...base, type: 'sankey', stageId, measure };
  if (ends) {
    return { ...base, type: 'sankey', fromId: ends[0], toId: ends[1], measure };
  }
  return;
}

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
  pie: ({ base, measure, category, sort }) =>
    category && {
      ...base,
      type: 'pie',
      measure,
      groupBy: category.id,
      ...sort,
    },
  treemap: kept => {
    const { base, measure, category, sort, fields } = kept;
    if (!category) return;
    const subGroupBy = kept.prior(
      'subGroupBy',
      categoriesOf(fields).filter(field => field.id !== category.id)
    );
    return {
      ...base,
      type: 'treemap',
      measure,
      groupBy: category.id,
      ...(subGroupBy ? { subGroupBy } : {}),
      ...sort,
    };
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
  map: kept => {
    const coordinates = pair(kept, COORDINATES, numbersOf(kept.fields));
    return (
      coordinates && {
        ...kept.base,
        type: 'map',
        latitudeId: coordinates[0],
        longitudeId: coordinates[1],
      }
    );
  },
  scatter: positions('scatter'),
  quadrant: positions('quadrant'),
  // The number the previous chart measured is the one whose spread is asked.
  boxplot: kept => {
    const { base, category, measure } = kept;
    const numbers = numbersOf(kept.fields);
    const measured =
      measure.operation === 'count-all'
        ? undefined
        : numbers.find(field => field.id === measure.propertyId)?.id;
    const propertyId = measured ?? pick(kept, 'propertyId', numbers);
    if (!category || !propertyId) return;
    return { ...base, type: 'boxplot', groupBy: category.id, propertyId };
  },
  graph: links('graph'),
  chord: links('chord'),
  // A kept flow first; on a first fill, a tracked stage is the flow only the
  // source can tell, two properties the fallback.
  sankey: kept => {
    const measure = flowMeasure(kept.measure);
    const categories = categoriesOf(kept.fields);
    const stageId = kept.prior('stageId', stagesOf(kept.fields));
    const from = kept.prior('fromId', categories);
    const to = kept.prior('toId', categories);
    if (stageId) return sankeyOf(kept.base, measure, stageId, undefined);
    if (from && to && from !== to) {
      return sankeyOf(kept.base, measure, undefined, [from, to]);
    }
    return sankeyOf(
      kept.base,
      measure,
      stagesOf(kept.fields)[0]?.id,
      pair(kept, [], categories)
    );
  },
};

const baseOf = (settings: ChartSettings | undefined): Base => ({
  version: 1,
  ...(settings?.labels === undefined ? {} : { labels: settings.labels }),
  ...(settings?.arrows === undefined ? {} : { arrows: settings.arrows }),
  ...(settings?.legend === undefined ? {} : { legend: settings.legend }),
  ...(settings?.accent === undefined ? {} : { accent: settings.accent }),
  // Other types ignore it; kept, so coming back to a number finds it (ADR 0064).
  ...(settings?.numberDisplay === undefined
    ? {}
    : { numberDisplay: settings.numberDisplay }),
});

/**
 * Switch type, keeping what still means something: the measure (a flow keeps
 * a count or a sum only), labels, legend, accent, the number's presentation, sort, between bars and line
 * the threshold, and every property the new type reads under the same role
 * (axes, relation, flow ends, a map's coordinates as a scatter's axes). A
 * first compatible property fills a new role; the user changes it next. Two
 * numbers are named in the menu, where the user swaps them (G: an explicit
 * assignment, never a silent guess left unseen).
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
  const stored: Record<string, unknown> = { ...settings };
  const next = BUILD[type]({
    base: baseOf(settings),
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
    prior: (key, candidates) => {
      const id = stored[key];
      return candidates.find(field => field.id === id)?.id;
    },
  });
  const split =
    settings?.type === 'line' && settings.splitByRow
      ? { splitByRow: true }
      : {};
  // A map picked again keeps its display, its coordinates refilled.
  const built =
    next?.type === 'map' && settings?.type === 'map' && settings.mapDisplay
      ? keepMapDisplay({ ...next, mapDisplay: settings.mapDisplay }, fields)
      : next;
  return {
    settings:
      built?.type === 'line'
        ? keepSplit({ ...built, ...split })
        : (built ?? settings),
    thresholdDropped: !!next && !!previousThreshold && !applies,
  };
}

export type MapSettings = Extract<ChartSettings, { type: 'map' }>;
export type MapLevel = NonNullable<MapDisplay['level']>;
/** What the menu reads of the atlas: names only, polygons stay lazy. */
export type MapZone = {
  id: string;
  name: string;
  nameFr?: string;
  level: 'continent' | 'country';
  parentId?: string;
};

/** Checked against the atlas's shape, so a change there fails here. */
export const MAP_ZONES: readonly MapZone[] = mapZones;

export const mapZoneOf = (id: string | undefined): MapZone | undefined =>
  id === undefined ? undefined : MAP_ZONES.find(zone => zone.id === id);

/**
 * The scales a zone splits into, `auto` following the zoom: the world all
 * three, a continent its countries or regions, a country its regions only,
 * so no choice is left to make there.
 */
export const mapLevels = (zone: MapZone | undefined): MapLevel[] => {
  if (!zone) return ['auto', 'continent', 'country', 'region'];
  return zone.level === 'continent' ? ['auto', 'country', 'region'] : [];
};

/**
 * A map's display with only what this schema and atlas still answer: an
 * unknown zone back to the world, a scale the zone lacks back to `auto`, a
 * category no longer exclusive or a sum over a coordinate dropped, pies
 * without a category to groups (the engine refuses them). Choices of another
 * mode stay, so switching back finds them; points alone store nothing.
 */
export function keepMapDisplay(
  settings: MapSettings,
  fields: readonly ChartField[]
): MapSettings {
  const { mapDisplay, ...map } = settings;
  if (!mapDisplay) return settings;
  const zone = mapZoneOf(mapDisplay.zoneId);
  const categories = categoriesOf(fields);
  const categoryId =
    categories.find(field => field.id === mapDisplay.categoryId)?.id ??
    (mapDisplay.mode === 'pies' ? categories[0]?.id : undefined);
  const weightId = numbersOf(fields).find(
    field =>
      field.id === mapDisplay.weightId &&
      field.id !== map.latitudeId &&
      field.id !== map.longitudeId
  )?.id;
  const level = mapDisplay.level;
  const next: MapDisplay = {
    mode:
      mapDisplay.mode === 'pies' && !categoryId ? 'clusters' : mapDisplay.mode,
    ...(level && level !== 'auto' && mapLevels(zone).includes(level)
      ? { level }
      : {}),
    ...(zone ? { zoneId: zone.id } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(weightId ? { weightId } : {}),
  };
  return Object.keys(next).length === 1 && next.mode === 'points'
    ? map
    : { ...map, mapDisplay: next };
}

export type FlowMode = 'between' | 'stages';

export const flowModeOf = (settings: ChartSettings): FlowMode =>
  'stageId' in settings ? 'stages' : 'between';

/**
 * A Sankey read the other way, measure and display kept: `between` the first
 * two distinct categories, `stages` the first tracked one. Undefined when the
 * schema cannot answer it, so the menu keeps the stored flow.
 */
export function switchFlow(
  settings: ChartSettings,
  mode: FlowMode,
  fields: readonly ChartField[]
): ChartSettings | undefined {
  if (settings.type !== 'sankey') return;
  const [from, to] = categoriesOf(fields);
  return mode === 'stages'
    ? sankeyOf(
        baseOf(settings),
        settings.measure,
        stagesOf(fields)[0]?.id,
        undefined
      )
    : sankeyOf(
        baseOf(settings),
        settings.measure,
        undefined,
        from && to ? [from.id, to.id] : undefined
      );
}

/** The zone the reader sees dates in, written once with a date axis. */
export const readerTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;
