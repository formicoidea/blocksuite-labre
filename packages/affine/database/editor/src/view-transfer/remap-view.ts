import {
  type ChartQuery,
  parseChartQuery,
} from '@labre/affine-database-engine';
import type { DataSourcePickerProperty } from '@labre/affine-shared/services';

/**
 * What a copied view lost on the way (labre PRD REQ-DB-2: "the dialog says
 * so"): conditions of its filter and keys of its sort that pointed at an
 * ignored property, the grouping by one, the columns of the ignored
 * properties, and its colour rules that read one (ADR 0036; `colorRules`
 * arrived in 0.50, a field a 0.49 reader of this type never reads).
 * Held by `remap-dropped-signature.unit.spec.ts`.
 */
export interface RemapDropped {
  filters: number;
  sorts: number;
  group: boolean;
  properties: number;
  colorRules: number;
  /** A known chart lost a required axis or measure and must be configured again. */
  chart?: boolean;
}

export interface RemappedView {
  /**
   * The view's data for this database, without `id`, `name`, `sourceId` or
   * `databaseId`.
   */
  data: Record<string, unknown>;
  dropped: RemapDropped;
}

type Json = Record<string, unknown>;

/**
 * A plain, JSON-safe copy of a stored view. A host may hand the store's
 * live view (a reactive `Proxy` over the block's props), which
 * `structuredClone` refuses with a `DataCloneError` (labre hit it on
 * import); view data is JSON by construction (ADR 0035 §8), so a JSON
 * round-trip copies every key a view can hold, whatever the input.
 */
function plainCopy(view: Readonly<Json>): Json {
  return JSON.parse(JSON.stringify(view)) as Json;
}

const OPTION_TYPES = new Set(['select', 'multi-select']);

/** The `header` keys of the presets that name a property. */
const HEADER_KEYS = ['titleColumn', 'iconColumn', 'imageColumn', 'coverColumn'];

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

type ChartType = ChartQuery['type'];

/**
 * Every property reference of each v1 chart type, as `ChartQuery` names
 * them; a dotted path reaches into `measure`, `axis` or `mapDisplay`. A
 * trailing `?` marks an optional reference, removed when it has no
 * counterpart. Keyed by every type, so a chart type added to `ChartQuery`
 * does not compile until its references are listed here: one left out would
 * keep the origin's ids and bind to nothing, or to a same-id column of the
 * destination. `mapDisplay.zoneId` names an atlas zone, not a property.
 */
const CHART_REFERENCES = {
  number: ['measure.propertyId'],
  bar: ['measure.propertyId', 'groupBy'],
  donut: ['measure.propertyId', 'groupBy'],
  pie: ['measure.propertyId', 'groupBy'],
  treemap: ['measure.propertyId', 'groupBy', 'subGroupBy?'],
  scatter: ['xId', 'yId'],
  quadrant: ['xId', 'yId'],
  boxplot: ['groupBy', 'propertyId'],
  graph: ['relationId'],
  chord: ['relationId'],
  sankey: ['measure.propertyId', 'fromId', 'toId', 'stageId'],
  line: ['measure.propertyId', 'axis.propertyId'],
  map: [
    'latitudeId',
    'longitudeId',
    'mapDisplay.categoryId?',
    'mapDisplay.weightId?',
  ],
} satisfies Record<ChartType, readonly string[]>;

/** Rebind every property reference of chart v1 on the private copy.
 * A missing reference must not accidentally match a same-id column in
 * the destination. Never turn a broken measure into a row count. */
function remapChart(
  chart: Json,
  target: (id: unknown) => string | null
): boolean {
  if (
    typeof chart.type !== 'string' ||
    !Object.hasOwn(CHART_REFERENCES, chart.type)
  )
    return false;
  const bound = CHART_REFERENCES[chart.type as ChartType].every(reference => {
    const optional = reference.endsWith('?');
    const name = optional ? reference.slice(0, -1) : reference;
    const dot = name.indexOf('.');
    const object = dot < 0 ? chart : chart[name.slice(0, dot)];
    const key = name.slice(dot + 1);
    // An absent reference (a count, a readings axis, the other sankey
    // variant) is judged by the parse below, as the reader would.
    if (!isRecord(object) || object[key] === undefined) return true;
    const mapped = target(object[key]);
    if (mapped) object[key] = mapped;
    else if (optional) delete object[key];
    return !!mapped || optional;
  });
  // Two references landing on one property (latitude and longitude, x and
  // y, the two ends of a flow) or a pie map losing its category leave a
  // query the reader refuses: ask for configuration instead.
  return bound && parseChartQuery({ ...chart, viewId: 'copy' }) !== undefined;
}

/**
 * The copy of a stored view (`props.views[i]` of another database, or a view
 * template) for a source whose properties are `to` (ADR 0035 amendment of
 * 2026-10-14, labre PRD REQ-DB-2). Pure: it reads the view's data as the
 * presets store it (table, kanban, gallery, list, chart, feed: `columns`, `filter`,
 * `sort`, `groupBy`, `groupProperties`, `header`, `openIn`) and rewrites
 * every property id through `mapping`:
 *
 * - a column of an ignored property leaves, two columns landing on one
 *   property keep the first;
 * - the last frozen column (`frozenThrough`, ADR 0070) follows its property,
 *   and nothing is frozen when that one is ignored;
 * - a filter condition or a sort key on an ignored property is removed and
 *   counted; a select condition keeps the options this database has under
 *   the same name, and leaves when none is left;
 * - a grouping by an ignored property is undone; its hidden groups and their
 *   order (keyed by the source's option ids) are kept only when the property
 *   kept its id;
 * - a manual order of rows (`sort.manuallySort`, a group's
 *   `manuallyCardSort`) names rows of the other database: emptied;
 * - a colour rule (`colorRules`, ADR 0036) is rewritten as a filter is,
 *   but a rule that loses any condition is removed whole and counted: a
 *   rule with fewer conditions would colour rows its author never meant;
 *   its colour is the shared palette's and is kept as is;
 * - a v1 chart must resolve every property it names (`CHART_REFERENCES`);
 *   an optional one without a counterpart leaves. Without a complete
 *   binding, or of a type this reader does not know, its configuration is
 *   removed and the new view asks for configuration. Unknown versions stay
 *   opaque;
 * - `id`, `name`, `sourceId` and `databaseId` (the database of a source of
 *   another database, ADR 0035 amendment of 2026-10-30) are left to the
 *   caller: a copy names the source it reads where it lands; any other key
 *   is copied as is.
 *
 * A mapping onto a property that `to` does not have counts as ignored.
 */
export function remapView(
  view: Readonly<Json>,
  from: readonly DataSourcePickerProperty[],
  to: readonly DataSourcePickerProperty[],
  mapping: Readonly<Record<string, string | null>>
): RemappedView {
  const data = plainCopy(view);
  delete data.id;
  delete data.name;
  delete data.sourceId;
  delete data.databaseId;
  const dropped: RemapDropped = {
    filters: 0,
    sorts: 0,
    group: false,
    properties: 0,
    colorRules: 0,
  };
  const fromById = new Map(from.map(p => [p.id, p]));
  const toById = new Map(to.map(p => [p.id, p]));
  const target = (id: unknown): string | null => {
    if (typeof id !== 'string') return null;
    const mapped = mapping[id];
    return typeof mapped === 'string' && toById.has(mapped) ? mapped : null;
  };

  if (
    data.mode === 'chart' &&
    isRecord(data.chart) &&
    data.chart.version === 1
  ) {
    const bound = remapChart(data.chart, id => {
      const source = typeof id === 'string' ? fromById.get(id) : undefined;
      const mapped = target(id);
      return source && mapped && source.type === toById.get(mapped)?.type
        ? mapped
        : null;
    });
    if (!bound) {
      delete data.chart;
      dropped.chart = true;
    }
  }

  if (Array.isArray(data.columns)) {
    const seen = new Set<string>();
    const columns: Json[] = [];
    for (const column of data.columns) {
      if (!isRecord(column)) continue;
      const id = target(column.id);
      if (!id) {
        dropped.properties += 1;
        continue;
      }
      if (seen.has(id)) continue;
      seen.add(id);
      columns.push({ ...column, id });
    }
    data.columns = columns;
  }

  if (typeof data.frozenThrough === 'string') {
    const id = target(data.frozenThrough);
    if (id) data.frozenThrough = id;
    else delete data.frozenThrough;
  }

  if (isRecord(data.header)) {
    const header = data.header;
    for (const key of HEADER_KEYS) {
      const value = header[key];
      // `iconColumn: 'type'` names no property: a pseudo column, kept.
      if (typeof value !== 'string' || !fromById.has(value)) continue;
      const id = target(value);
      if (id) header[key] = id;
      else delete header[key];
    }
  }

  const translateOptions = (
    sourceId: string,
    targetId: string,
    value: unknown
  ): { value: unknown; empty: boolean } => {
    const source = fromById.get(sourceId);
    const dest = toById.get(targetId);
    if (!source?.options || !dest?.options || !OPTION_TYPES.has(source.type))
      return { value, empty: false };
    const nameOf = new Map(source.options.map(o => [o.id, o.value]));
    const idOf = new Map(dest.options.map(o => [o.value, o.id]));
    const one = (id: unknown) => {
      const name = typeof id === 'string' ? nameOf.get(id) : undefined;
      return name === undefined ? undefined : idOf.get(name);
    };
    if (Array.isArray(value)) {
      const ids = value.map(one).filter((id): id is string => !!id);
      return { value: ids, empty: value.length > 0 && ids.length === 0 };
    }
    if (typeof value === 'string') {
      const id = one(value);
      return { value: id ?? value, empty: id === undefined };
    }
    return { value, empty: false };
  };

  const remapFilter = (filter: Json, onDrop: () => void): Json | null => {
    if (filter.type === 'group') {
      const conditions = Array.isArray(filter.conditions)
        ? filter.conditions
        : [];
      const kept: Json[] = [];
      for (const condition of conditions) {
        if (!isRecord(condition)) continue;
        const next = remapFilter(condition, onDrop);
        if (next) kept.push(next);
      }
      return { ...filter, conditions: kept };
    }
    const left = isRecord(filter.left) ? filter.left : undefined;
    const sourceId = typeof left?.name === 'string' ? left.name : undefined;
    const id = target(sourceId);
    if (!sourceId || !id) {
      onDrop();
      return null;
    }
    let empty = false;
    const args = Array.isArray(filter.args)
      ? filter.args.map(arg => {
          if (!isRecord(arg) || arg.type !== 'literal') return arg;
          const translated = translateOptions(sourceId, id, arg.value);
          empty ||= translated.empty;
          return { ...arg, value: translated.value };
        })
      : filter.args;
    if (empty) {
      onDrop();
      return null;
    }
    return { ...filter, left: { ...left, name: id }, args };
  };

  // A nested group left empty is dropped with its conditions; the root
  // stays, an empty group being "no filter".
  const prune = (group: Json): Json => ({
    ...group,
    conditions: (group.conditions as Json[])
      .map(c => (c.type === 'group' ? prune(c) : c))
      .filter(
        c => c.type !== 'group' || (c.conditions as unknown[]).length > 0
      ),
  });

  if (isRecord(data.filter)) {
    const root = remapFilter(data.filter, () => {
      dropped.filters += 1;
    });
    if (root) data.filter = prune(root);
  }

  if (Array.isArray(data.colorRules)) {
    const kept: Json[] = [];
    for (const rule of data.colorRules) {
      if (!isRecord(rule) || !isRecord(rule.filter)) continue;
      let lost = false;
      const filter = remapFilter(rule.filter, () => {
        lost = true;
      });
      if (lost || !filter) {
        dropped.colorRules += 1;
        continue;
      }
      kept.push({ ...rule, filter: prune(filter) });
    }
    data.colorRules = kept;
  }

  if (isRecord(data.sort)) {
    const sortBy = Array.isArray(data.sort.sortBy) ? data.sort.sortBy : [];
    const kept: Json[] = [];
    for (const key of sortBy) {
      if (!isRecord(key)) continue;
      const ref = isRecord(key.ref) ? key.ref : undefined;
      const id = target(ref?.name);
      if (!id) {
        dropped.sorts += 1;
        continue;
      }
      kept.push({ ...key, ref: { ...ref, name: id } });
    }
    data.sort = { ...data.sort, sortBy: kept, manuallySort: [] };
  }

  if (isRecord(data.groupBy)) {
    const sourceId = data.groupBy.columnId;
    const id = target(sourceId);
    if (!id) {
      dropped.group = true;
      delete data.groupBy;
      delete data.groupProperties;
    } else {
      data.groupBy = { ...data.groupBy, columnId: id };
      if (id !== sourceId) delete data.groupProperties;
    }
  }
  if (Array.isArray(data.groupProperties)) {
    data.groupProperties = data.groupProperties
      .filter(isRecord)
      .map(group => ({ ...group, manuallyCardSort: [] }));
  }

  return { data, dropped };
}

/**
 * The correspondence a dialog starts from: the same id, else the same name
 * and type (case and spacing aside), else ignored. Only a property of the
 * same type is ever proposed, and each target once.
 */
export function defaultMapping(
  from: readonly DataSourcePickerProperty[],
  to: readonly DataSourcePickerProperty[]
): Record<string, string | null> {
  const norm = (name: string) => name.trim().toLowerCase();
  const taken = new Set<string>();
  const out: Record<string, string | null> = {};
  for (const property of from) {
    const sameId = to.find(
      p => p.id === property.id && p.type === property.type
    );
    const match =
      (sameId && !taken.has(sameId.id) ? sameId : undefined) ??
      to.find(
        p =>
          !taken.has(p.id) &&
          p.type === property.type &&
          norm(p.name) === norm(property.name)
      );
    out[property.id] = match ? match.id : null;
    if (match) taken.add(match.id);
  }
  return out;
}

/**
 * What a view template keeps of a view (labre PRD REQ-DB-4): everything but
 * its filters, its sorts and its manual orders, which belong to one view.
 * Its colour rules (`colorRules`, ADR 0036) are kept, conditions included:
 * REQ-DB-4 names them part of a template.
 */
export function viewTemplateData(view: Readonly<Json>): Json {
  const data = plainCopy(view);
  delete data.id;
  delete data.sourceId;
  delete data.databaseId;
  delete data.sort;
  if (isRecord(data.filter)) data.filter = { ...data.filter, conditions: [] };
  if (Array.isArray(data.groupProperties)) {
    data.groupProperties = data.groupProperties
      .filter(isRecord)
      .map(group => ({ ...group, manuallyCardSort: [] }));
  }
  return data;
}
