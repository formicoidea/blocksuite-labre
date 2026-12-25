import {
  type CalculationStatus,
  type DataSource,
  evaluateFormula,
  type FormulaDefinition,
  type FormulaProperty,
  type FormulaResult,
  type FormulaValue,
  t,
  type TypeInstance,
} from '@labre/affine-database-engine';
import { DOC_UNTITLED, translateKey } from '@labre/affine-shared/services';
import { createIdentifier } from '@labre/global/di';
import type { BlockStdScope } from '@labre/std';

import { DATABASE_RELATION_NO_ACCESS } from '../../translations.js';
import {
  readRelationLinks,
  relationHostOf,
  type RelationPropertyData,
  relationTargetOf,
} from '../relation/host.js';
import { readRollupValue } from '../rollup/calculations.js';

export const FORMULA_TYPE = 'formula';

/**
 * The reader a block's source evaluates its formulas for (`serviceSet`,
 * once, where the block builds the source): the host's locale
 * (`formatLocale`) for `formatNumber` and the date texts, and the
 * reader's time zone for `date()`, `day()` and the like, so a date picked
 * on the 17th in Paris (stored 16th 23:00 UTC) reads 17 as its cell shows.
 * Absent (a host's own source, a server), the engine's UTC and `en-US`.
 * A host that builds its own source for `evaluateFormulaCell` gives it
 * `serviceGet(key)` answering this key, so its values read as the
 * block's cells do. Its `pageName` names a page in a text, as
 * `join(prop("Relation"), ", ")` writes it ({@link formulaPageName}); a
 * reader without it writes the page's id.
 */
export const FormulaReaderKey = createIdentifier<{
  locale: string;
  timeZone: string;
  pageName?: (pageId: string) => string | undefined;
}>('database-formula-reader');

/**
 * Names a linked page in a formula's text with the words of its chip in a
 * relation cell: its title, "Untitled", or "No access" for a page this reader
 * may not open. Undefined without a relation host.
 */
export function formulaPageName(
  source: unknown,
  std: BlockStdScope
): (pageId: string) => string | undefined {
  return pageId => {
    // Read at each call: a hosted source sets its host after its services.
    const host = relationHostOf(source);
    if (!host) return undefined;
    const title = host.title$(pageId).value;
    if (title === undefined) {
      return translateKey(std, ...DATABASE_RELATION_NO_ACCESS);
    }
    return title || translateKey(std, ...DOC_UNTITLED);
  };
}

/** `formula` column data: absent `definition`, a formula not written yet. */
export type FormulaPropertyData = { definition?: FormulaDefinition };

/** What a view's filters, sorts, statistics and exports read. */
export type FormulaJson = number | string | boolean | null | string[];

export type FormulaValueKind =
  | 'empty'
  | 'boolean'
  | 'number'
  | 'text'
  | 'date'
  | 'person'
  | 'page'
  | 'list';

/**
 * The stored definition, or `undefined`. A version this build does not know
 * still passes: the engine answers it with a `version` error the cell shows,
 * never a silent empty cell.
 */
export function readFormulaDefinition(
  data: unknown
): FormulaDefinition | undefined {
  if (typeof data !== 'object' || data === null) return undefined;
  const definition = (data as { definition?: unknown }).definition;
  if (typeof definition !== 'object' || definition === null) return undefined;
  const { version, expression, dependencies } = definition as Record<
    string,
    unknown
  >;
  if (typeof version !== 'number' || typeof expression !== 'string') {
    return undefined;
  }
  return {
    ...(definition as FormulaDefinition),
    dependencies: Array.isArray(dependencies)
      ? dependencies.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

/** Only offer the readings family on sources with an active numeric measure. */
export function formulaSeriesAvailable(source: DataSource): boolean {
  return source.properties$.value.some(id =>
    source.isFormulaSeriesProperty?.(id)
  );
}

/** The source's columns as the engine names them, formulas with their definition. */
export function formulaPropertiesOf(source: DataSource): FormulaProperty[] {
  return source.properties$.value.map(id => {
    const definition =
      source.propertyTypeGet(id) === FORMULA_TYPE
        ? readFormulaDefinition(source.propertyDataGet(id))
        : undefined;
    return {
      id,
      name: source.propertyNameGet(id),
      ...(definition ? { definition } : {}),
      ...(source.isFormulaSeriesProperty
        ? { temporal: source.isFormulaSeriesProperty(id) }
        : {}),
    };
  });
}

const optionNames = (data: Record<string, unknown>) =>
  new Map(
    (Array.isArray(data.options) ? data.options : []).map(
      (option: { id?: unknown; value?: unknown }) => [
        option.id,
        typeof option.value === 'string' ? option.value : '',
      ]
    )
  );

type CellReader = (
  raw: unknown,
  data: Record<string, unknown>,
  source: DataSource
) => FormulaValue | undefined;

/**
 * The rows a relation column may name, as its host lists them to this
 * reader: `'loading'` until the host has answered, `'unavailable'` with no
 * host or no target. A link to a row outside the list (no right, deleted)
 * never reaches a formula, not even as a count.
 */
export function relationRowsOf(
  source: DataSource,
  data: Record<string, unknown>
): ReadonlySet<string> | 'loading' | 'unavailable' {
  const host = relationHostOf(source);
  const target = relationTargetOf(data as RelationPropertyData);
  if (!host || !target) return 'unavailable';
  const rows = host.rows$(target).value;
  return rows ? new Set(rows.map(row => row.id)) : 'loading';
}

const readNumber: CellReader = raw =>
  typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
const readDate: CellReader = raw =>
  typeof raw === 'number' ? { kind: 'date', start: raw } : null;

/** The types read by value; any other type reads as its text. */
const CELL_READERS: Record<string, CellReader> = {
  number: readNumber,
  progress: readNumber,
  // A host can report an unmeasured checkbox as null. An ordinary
  // checkbox with no stored value (undefined) is still unchecked.
  checkbox: raw => (raw === null ? null : raw === true),
  date: readDate,
  'created-time': readDate,
  select: (raw, data) =>
    typeof raw === 'string' ? (optionNames(data).get(raw) ?? null) : null,
  'multi-select': (raw, data) => {
    if (!Array.isArray(raw)) return [];
    const names = optionNames(data);
    return raw.flatMap(id => {
      const name = names.get(id);
      return name === undefined ? [] : [name];
    });
  },
  // Unreadable while the host loads or has no rows to give: never the raw
  // ids, which would count rows this reader may not see.
  relation: (raw, data, source) => {
    const readable = relationRowsOf(source, data);
    if (typeof readable === 'string') return undefined;
    return readRelationLinks(raw)
      .filter(link => readable.has(link.docId))
      .map(link => ({ kind: 'page' as const, id: link.docId }));
  },
  rollup: raw => {
    const value = readRollupValue(raw);
    if (!value) return null;
    if (value.kind === 'list') return value.items.map(item => item.text);
    if (value.value === null) return null;
    return value.kind === 'date'
      ? { kind: 'date', start: value.value }
      : value.value;
  },
};

/**
 * One cell as a formula reads it: `null` an empty cell, `undefined` a cell
 * it cannot read (no such column, a value it does not know). A select reads
 * as its option's name, the word the reader typed in the formula.
 */
export function cellAsFormulaValue(
  source: DataSource,
  propertyId: string,
  rowId: string,
  visiting = new Set<string>()
): FormulaValue | undefined {
  const type = source.propertyTypeGet(propertyId);
  if (type === undefined) return undefined;
  if (type === FORMULA_TYPE) {
    // A cycle a concurrent edit stored: unreadable, never a recursion.
    if (visiting.has(propertyId)) return undefined;
    const result = evaluateFormulaCell(source, propertyId, rowId, visiting);
    if (!result) return null;
    return result.status === 'ready' ? result.value : undefined;
  }
  const raw = source.cellValueGet(rowId, propertyId);
  const data = source.propertyDataGet(propertyId);
  const read = CELL_READERS[type];
  if (read) return read(raw, data, source);
  const meta = source.propertyMetaGet(type);
  if (!meta) return undefined;
  const text = meta.config.rawValue.toString({
    value: raw,
    data,
    dataSource: source,
  });
  return text === '' ? null : text;
}

/**
 * A formula cell, computed at read from the row's other cells and never
 * stored: `undefined` while the column has no definition. `visiting` holds
 * the formulas being computed for this row, so a stored cycle reads as
 * unavailable instead of recursing.
 */
export function evaluateFormulaCell(
  source: DataSource,
  propertyId: string,
  rowId: string,
  visiting = new Set<string>()
): FormulaResult | undefined {
  const definition = readFormulaDefinition(source.propertyDataGet(propertyId));
  if (!definition) return undefined;
  return evaluateDefinition(source, definition, rowId, visiting, propertyId);
}

/** A definition (the editor's draft, or a column's) over one row of `source`. */
export function evaluateDefinition(
  source: DataSource,
  definition: FormulaDefinition,
  rowId: string,
  visiting = new Set<string>(),
  propertyId?: string
): FormulaResult {
  if (propertyId) visiting.add(propertyId);
  try {
    return evaluateFormula(definition, {
      rowId,
      read: (id, row) => cellAsFormulaValue(source, id, row, visiting),
      history: (id, row) => source.formulaHistory?.(id, row),
      properties: formulaPropertiesOf(source),
      now: Date.now(),
      // A source a host builds by hand may have no service map.
      ...source.serviceGet?.(FormulaReaderKey),
    });
  } finally {
    if (propertyId) visiting.delete(propertyId);
  }
}

export function formulaValueKind(value: FormulaValue): FormulaValueKind {
  if (value === null) return 'empty';
  if (Array.isArray(value)) return 'list';
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'string') return 'text';
  if (value.kind === 'text') return 'text';
  return value.kind;
}

/** Two digits for a month or a day. */
const DAY_DIGITS = 2;

const pad = (n: number) => String(n).padStart(DAY_DIGITS, '0');

/** `YYYY-MM-DD` in the reader's zone, the day the cell shows. */
const localDay = (ms: number) => {
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** Numeric results look the same in their cell and their preview. This
 * formats only the text. Calculations and the export keep full precision. */
export function formatFormulaNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
    value
  );
}

/**
 * A value as plain text (copy, export, the string filters): no locale here,
 * the cell formats with the host's. A page reads as its id: its title is
 * the host's (the cell asks the relation host).
 */
export function formulaValueText(value: FormulaValue): string {
  if (value === null) return '';
  if (Array.isArray(value)) return value.map(formulaValueText).join(', ');
  if (typeof value !== 'object') return String(value);
  if (value.kind === 'text') return value.text;
  if (value.kind === 'person') return value.name;
  if (value.kind === 'page') return value.id;
  return value.end === undefined
    ? localDay(value.start)
    : `${localDay(value.start)} → ${localDay(value.end)}`;
}

/**
 * The cell's json: scalars as the other types store them (a date in ms), a
 * list as its items' text. An error is `null`: a filter never matches it
 * as a value. ponytail: a statistic counts an error as empty, not as an
 * error; carry the result itself into the stats when they report errors.
 */
export function formulaResultJson(
  result: FormulaResult | undefined
): FormulaJson {
  if (result?.status !== 'ready') return null;
  const value = result.value;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(formulaValueText);
  if (value.kind === 'date') return value.start;
  return formulaValueText(value);
}

export function formulaResultText(result: FormulaResult | undefined): string {
  return result?.status === 'ready' ? formulaValueText(result.value) : '';
}

/** Rows read to type a column; the first non-empty value decides. */
const TYPE_SAMPLE = 20;

const KIND_TYPES: Partial<Record<FormulaValueKind, () => TypeInstance>> = {
  number: () => t.number.instance(),
  boolean: () => t.boolean.instance(),
  date: () => t.date.instance(),
  list: () => t.array.instance(t.string.instance()),
};

/**
 * The column's json type, read from its values: no static type comes with a
 * definition. ponytail: sampled on the first rows, so a formula whose type
 * changes per row offers the first one's filters; type statically when the
 * engine reports a result type.
 */
export function formulaJsonType(
  source: DataSource | undefined,
  data: FormulaPropertyData
): TypeInstance {
  const definition = readFormulaDefinition(data);
  if (!definition || !source) return t.string.instance();
  const kind = source.rows$.value
    .slice(0, TYPE_SAMPLE)
    .map(rowId => evaluateDefinition(source, definition, rowId))
    .map(result =>
      result.status === 'ready' ? formulaValueKind(result.value) : 'empty'
    )
    .find(kind => kind !== 'empty');
  return (kind && KIND_TYPES[kind]?.()) ?? t.string.instance();
}

/** The columns `propertyIds` read, each formula expanded to its inputs, transitively. */
export function formulaInputsOf(
  source: DataSource,
  propertyIds: readonly string[]
): string[] {
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    if (source.propertyTypeGet(id) !== FORMULA_TYPE) return;
    readFormulaDefinition(source.propertyDataGet(id))?.dependencies.forEach(
      visit
    );
  };
  propertyIds.forEach(visit);
  return [...seen];
}

/**
 * Whether a measure over `propertyIds` may be definitive as far as their
 * formulas go: `'loading'` or `'unavailable'` while a relation they read
 * cannot list its readable rows, `'error'` while any row of a formula they
 * read fails, so a sum or a chart never reads an error as an empty cell.
 * ponytail: every row of the source counts, a failing row a filter hides
 * included; pass the view's rows when a status per view is needed.
 */
export function formulaCalculationStatus(
  source: DataSource,
  propertyIds: readonly string[]
): CalculationStatus {
  const inputs = formulaInputsOf(source, propertyIds);
  const formulas = inputs.filter(
    id => source.propertyTypeGet(id) === FORMULA_TYPE
  );
  if (!formulas.length) return 'ready';
  const relations = inputs
    .filter(id => source.propertyTypeGet(id) === 'relation')
    .map(id => relationRowsOf(source, source.propertyDataGet(id)));
  if (relations.includes('unavailable')) return 'unavailable';
  if (relations.includes('loading')) return 'loading';
  const rows = source.rows$.value;
  const failing = formulas.some(id =>
    rows.some(
      rowId => evaluateFormulaCell(source, id, rowId)?.status === 'error'
    )
  );
  return failing ? 'error' : 'ready';
}
