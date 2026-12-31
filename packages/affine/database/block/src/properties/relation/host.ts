import type { OpenDocMode } from '@labre/affine-shared/services';
import type { ReadonlySignal } from '@preact/signals-core';

/**
 * One link of a relation cell (ADR 0062): the linked page's id, and whatever
 * else the host stores beside it (`elementId`, `blockId`, a key a newer host
 * adds). The library adds and removes `{ docId }` entries and copies every
 * other entry, unknown keys included, as it found it.
 */
export type RelationLink = {
  docId: string;
  [key: string]: unknown;
};

/** The raw value of a relation cell: the host's relation shape. */
export type RelationValue = {
  links: RelationLink[];
  [key: string]: unknown;
};

/** `relation` column data; every key optional, none written on load. */
export type RelationPropertyData = {
  /**
   * The target source, as the host names sources; unset: not configured.
   * A mirror (`reverseOf`) targets the forward column's source: a host
   * that does not write `sourceId` on it is read through
   * `reverseOf.sourceId` ({@link relationTargetOf}).
   */
  sourceId?: string;
  /** `'one'`: Notion's "Limit: 1 page"; absent: no limit. */
  limit?: 'one';
  /**
   * A two-way mirror: its values are the rows of `reverseOf.sourceId` whose
   * relation `reverseOf.propertyId` links this row, derived by the host,
   * never stored. An edit of a mirror cell is the host's to turn into
   * writes of the forward cells.
   */
  reverseOf?: { sourceId: string; propertyId: string };
};

/** A source, a row or a column as the relation host lists it. */
export type RelationHostItem = { id: string; title: string };

export type RelationHostProperty = {
  id: string;
  name: string;
  type: string;
  /**
   * The column's own `reverseOf`, when it is a two-way mirror. Optional: a
   * host that leaves it out loses only the "Shown on" state of the forward
   * column's settings, which then keep offering "Show on".
   */
  reverseOf?: { sourceId: string; propertyId: string };
};

/**
 * The host seam of the `relation` and `rollup` columns (ADR 0062), read
 * from the data source's {@link HostedRelationSource.relationHost}. The
 * library holds no source, row or title of its own: everything it lists
 * comes from here. Absent, a relation cell shows its `docId`s as neutral
 * chips and opens no picker, a rollup cell shows the host's value as it is,
 * and both settings menus say "not available".
 */
export interface RelationHost {
  /** The sources a relation may target (a self-relation included). */
  sources$: ReadonlySignal<RelationHostItem[]>;
  /** The source the current view shows; fills a mirror's `reverseOf`. */
  currentSourceId: string | undefined;
  /** The rows of a target source, for the picker; `undefined`: loading. */
  rows$(sourceId: string): ReadonlySignal<RelationHostItem[] | undefined>;
  /**
   * The title of a linked page; `undefined`: unknown or not readable by
   * this reader, drawn as a neutral "No access" chip.
   */
  title$(docId: string): ReadonlySignal<string | undefined>;
  /** The columns of a target source, for the rollup settings. */
  properties$(sourceId: string): ReadonlySignal<RelationHostProperty[]>;
  /**
   * Opens a linked page. `mode` is what the reader asked for by the gesture
   * or in the menu, only from a host that lists its modes
   * (`OpenDocExtension`); absent: the host's default.
   */
  openRow(docId: string, mode?: OpenDocMode): void;
  /**
   * Creates the two-way mirror column in the target source and resolves
   * its id. Absent: no "Show on" entry.
   */
  addReverseProperty?(args: {
    targetSourceId: string;
    name: string;
    reverseOf: { sourceId: string; propertyId: string };
  }): Promise<string>;
}

/** What a data source carries to offer the seam (`HostedDataSourceBase`). */
type HostedRelationSource = { relationHost?: RelationHost };

/**
 * The relation host of a data source, or `undefined`: read by duck typing
 * so a cell mounted on any source (an inline database, a test double)
 * degrades instead of throwing.
 */
export function relationHostOf(source: unknown): RelationHost | undefined {
  if (typeof source !== 'object' || source === null) return undefined;
  const host = (source as HostedRelationSource).relationHost;
  return typeof host === 'object' && host !== null ? host : undefined;
}

/**
 * The relation host of the data source behind a view. A cell drawn outside
 * any view (`createStandaloneCell`) has no data source, hence no host: it
 * degrades like a source without the seam.
 */
export function relationHostOfView(view: unknown): RelationHost | undefined {
  if (typeof view !== 'object' || view === null) return undefined;
  const manager = (view as { manager?: { dataSource?: unknown } }).manager;
  return relationHostOf(manager?.dataSource);
}

/**
 * The links of a stored relation value, whatever was stored: a value that
 * is not the host's shape reads as no link, an entry without a string
 * `docId` is skipped (never written back by a read).
 */
export function readRelationLinks(value: unknown): RelationLink[] {
  if (typeof value !== 'object' || value === null) return [];
  const links = (value as { links?: unknown }).links;
  if (!Array.isArray(links)) return [];
  return links.filter(
    (link): link is RelationLink =>
      typeof link === 'object' &&
      link !== null &&
      typeof (link as { docId?: unknown }).docId === 'string'
  );
}

/**
 * The value with `docId` linked or unlinked: the other links and the
 * value's other keys are copied untouched. With `limitOne`, linking
 * replaces every other link.
 */
export function toggleRelationLink(
  value: unknown,
  docId: string,
  limitOne: boolean
): RelationValue {
  const base =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : {};
  const links = readRelationLinks(value);
  if (links.some(link => link.docId === docId)) {
    return { ...base, links: links.filter(link => link.docId !== docId) };
  }
  return { ...base, links: limitOne ? [{ docId }] : [...links, { docId }] };
}

/**
 * The source a relation column links to: its `sourceId`, or for a mirror
 * written without one, the forward column's source (`reverseOf.sourceId`).
 * Every reader of the target goes through here (the cell, the tag options,
 * the rollup's property list).
 */
export function relationTargetOf(
  data: RelationPropertyData | undefined
): string | undefined {
  return data?.sourceId ?? data?.reverseOf?.sourceId;
}

/**
 * `value` linked to exactly `docIds`, in their order: a link already there
 * keeps its object (`elementId`, `blockId`, a key a newer host adds), a
 * new one is `{ docId }`, the value's other keys are copied. With
 * `limitOne`, one link: the first id not linked yet (what a group move or
 * a pick adds), else the first.
 */
export function setRelationLinks(
  value: unknown,
  docIds: readonly string[],
  limitOne: boolean
): RelationValue {
  const base =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : {};
  const old = new Map(readRelationLinks(value).map(link => [link.docId, link]));
  const unique = [...new Set(docIds)];
  const kept = limitOne
    ? unique.filter(id => !old.has(id)).slice(0, 1)
    : unique;
  const ids = limitOne && kept.length === 0 ? unique.slice(0, 1) : kept;
  return { ...base, links: ids.map(docId => old.get(docId) ?? { docId }) };
}
