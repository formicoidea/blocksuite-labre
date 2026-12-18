import { calculateView, type ViewManager } from '@labre/affine-database-engine';
import { propertyModelPresets } from '@labre/affine-database-engine/property-pure-presets';
import { TableSingleView } from '@labre/affine-database-engine/view-presets';
import { signal } from '@preact/signals-core';

import {
  type BenchWorld,
  loadSourcePage,
  type ReaderId,
  SourceError,
  type Ticket,
  VIEW_PAGE_SIZE,
} from './fixture.js';

export type ReadingContext = {
  reader: ReaderId;
  openOnly: boolean;
  /** Bumped by every change of data, filter, schema or right. */
  revision: number;
};

export type CountResult =
  | {
      kind: 'value';
      value: number;
      /** Rows the reader may read before the filter, when the engine says. */
      readable?: number;
      revision: number;
    }
  /** Nothing matches: the count is zero, a measure would be absent. */
  | { kind: 'empty'; revision: number }
  | {
      kind: 'incomplete';
      loadedRows: number;
      missingPages: readonly number[];
      revision: number;
    }
  | { kind: 'unavailable'; revision: number }
  | { kind: 'invalid'; revision: number }
  | { kind: 'error'; revision: number };

export type RowsResult =
  | {
      kind: 'rows';
      rows: readonly Ticket[];
      /** 0-based page of the view, `VIEW_PAGE_SIZE` rows each. */
      page: number;
      pageCount: number;
      /** Rows the view holds; `null` when a source page is missing. */
      total: number | null;
    }
  | { kind: 'unavailable' }
  | { kind: 'error' };

export type P0Adapter = {
  count(world: BenchWorld, context: ReadingContext): Promise<CountResult>;
  rows(
    world: BenchWorld,
    context: ReadingContext,
    page: number
  ): Promise<RowsResult>;
};

type Reading = { count: CountResult; rows: Ticket[] };

/** The fixture replaces the host. The actual table evaluates the filter
 * and the same view feeds both the measure and the visible window. */
async function readView(
  world: BenchWorld,
  { reader, openOnly, revision }: ReadingContext
): Promise<Reading> {
  const tickets = new Map<string, Ticket>();
  let page = 0;
  let missing = false;
  try {
    for (;;) {
      const loaded = await loadSourcePage(world, reader, page);
      for (const ticket of loaded.rows) tickets.set(ticket.id, ticket);
      if (++page >= loaded.pageCount) break;
    }
  } catch (error) {
    if (!(error instanceof SourceError)) throw error;
    if (error.code === 'forbidden')
      return { count: { kind: 'unavailable', revision }, rows: [] };
    missing = true;
  }
  const viewDataGet = () => ({
    id: 'tickets',
    mode: 'table',
    sourceId: 'support',
    columns: [{ id: 'open', hide: true }],
    filter: {
      type: 'group',
      op: 'and',
      conditions: openOnly
        ? [
            {
              type: 'filter',
              left: { type: 'ref', name: 'open' },
              function: 'isChecked',
              args: [],
            },
          ]
        : [],
    },
  });
  const dataSource = {
    calculationStatus: () => (missing ? 'incomplete' : 'ready'),
    rows$: signal([...tickets.keys()]),
    properties$: signal(['open']),
    propertyTypeGet: () => 'checkbox',
    propertyDataGet: () => ({}),
    propertyMetaGet: (type: string) =>
      Object.values(propertyModelPresets).find(p => p.type === type),
    viewMetaGet: () => ({ type: 'table' }),
    viewDataGet,
    cellValueGet: (id: string) => tickets.get(id)?.status === 'open',
  };
  const view = new TableSingleView(
    {
      dataSource,
      currentViewId$: signal('tickets'),
      viewDataGet,
    } as unknown as ViewManager,
    'tickets'
  );
  const result = calculateView(view, {
    viewId: 'tickets',
    sourceId: 'support',
    measure: { operation: 'count-all' },
  });
  const rows = view.rows$.value.flatMap(
    ({ rowId }) => tickets.get(rowId) ?? []
  );
  switch (result.status) {
    case 'ready':
    case 'empty':
      if (!tickets.size) return { count: { kind: 'empty', revision }, rows };
      if (result.value != null)
        return {
          count: {
            kind: 'value',
            value: result.value,
            readable: tickets.size,
            revision,
          },
          rows,
        };
      break;
    case 'incomplete':
      return {
        count: {
          kind: 'incomplete',
          loadedRows: tickets.size,
          missingPages: [page],
          revision,
        },
        rows,
      };
    case 'invalid':
    case 'unavailable':
      return { count: { kind: result.status, revision }, rows: [] };
  }
  return { count: { kind: 'error', revision }, rows: [] };
}

export function createP0Adapter(): P0Adapter {
  // Share one immutable snapshot per reader with the table. A new world
  // (including revocation) invalidates all older requests.
  const cache = new WeakMap<
    BenchWorld,
    Map<ReaderId, { context: ReadingContext; read: Promise<Reading> }>
  >();
  function snapshot(world: BenchWorld, context: ReadingContext) {
    const byReader =
      cache.get(world) ??
      new Map<ReaderId, { context: ReadingContext; read: Promise<Reading> }>();
    cache.set(world, byReader);
    const previous = byReader.get(context.reader);
    if (
      previous &&
      previous.context.revision === context.revision &&
      previous.context.openOnly === context.openOnly
    )
      return previous.read;
    const read = readView(world, context);
    byReader.set(context.reader, { context, read });
    return read;
  }
  return {
    count: async (world, context) => (await snapshot(world, context)).count,
    rows: async (world, context, requested) => {
      const { count, rows } = await snapshot(world, context);
      if (count.kind === 'unavailable' || count.kind === 'error')
        return { kind: count.kind };
      if (count.kind === 'invalid') return { kind: 'error' };
      const pageCount = Math.max(1, Math.ceil(rows.length / VIEW_PAGE_SIZE));
      const page = Math.max(0, Math.min(requested, pageCount - 1));
      return {
        kind: 'rows',
        rows: rows.slice(page * VIEW_PAGE_SIZE, (page + 1) * VIEW_PAGE_SIZE),
        page,
        pageCount,
        total: count.kind === 'incomplete' ? null : rows.length,
      };
    },
  };
}
