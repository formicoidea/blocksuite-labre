import {
  addSeriesPeriod,
  changeSeriesTracking,
  compareSeriesPeriods,
  correctSeriesCell,
  createTimeSeries,
  type DatabaseSeriesHost,
  projectSeriesPeriod,
  proposeSeriesPeriod,
  readSeriesCell,
  type SeriesCell,
  type SeriesCommand,
  SeriesError,
  type SeriesOutcome,
  type SeriesReader,
  type SeriesSource,
  type SeriesValue,
  type SeriesViewRef,
  type SeriesViewState,
  type SeriesWriter,
  seriesCompleteness,
  setSeriesEnabled,
  setSeriesStep,
  type TimeSeries,
} from '@labre/affine/blocks/database';
import { computed, type Signal, signal } from '@preact/signals-core';

import {
  initialSource,
  PROPERTIES,
  READERS,
  type ReaderId,
  SEED,
  ZONE,
} from './fixture.js';

/**
 * The bench plays the Labre host (plan « Dashboard V3 » P2): the real
 * engine (`@labre/affine-database-engine` through the database bundle)
 * behind the library's `DatabaseSeriesHost`. The authoritative `TimeSeries`
 * stays here; the chrome only ever sees `SeriesViewState`. Each reader keeps
 * their own position (J5). Commits are a compare-and-swap on `revision`,
 * single-threaded in one page, so `revision-conflict` only comes from the
 * « concurrent » simulation. This file is the bench's only door to the engine.
 */

type Navigation = { shownId?: string; compareId?: string };

export type BenchHost = {
  host: DatabaseSeriesHost;
  reader$: Signal<ReaderId>;
  series$: Signal<TimeSeries | null>;
  source$: Signal<SeriesSource>;
  /** The next create commits, then answers `failed` (the response is lost). */
  dropNextResponse: () => void;
  /** Another person creates the next proposed reading first. */
  createConcurrently: () => SeriesOutcome;
  /** The PRD J table: 1 and 8 December, A 40 then 35, B 12 then 0. */
  seed: () => void;
  /** The grid's cell, read as the current reader may. */
  cell: (periodId: string, rowId: string, propertyId: string) => SeriesCell;
  /** A grid write: a cell of the shown period, by the current reader. */
  write: (
    periodId: string,
    rowId: string,
    propertyId: string,
    value: SeriesValue
  ) => SeriesOutcome;
  view: () => readonly { rowId: string; values: Record<string, SeriesValue> }[];
  reset: () => void;
};

function readerOf(id: ReaderId): SeriesReader {
  const hidden = new Set(READERS[id].hidden);
  return { canRead: rowId => !hidden.has(rowId) };
}

function writerOf(id: ReaderId, revision: number): SeriesWriter {
  const reader = readerOf(id);
  return {
    actorId: id,
    at: Date.now(),
    expectedRevision: revision,
    canWrite: rowId =>
      READERS[id].writes && (rowId === undefined || reader.canRead(rowId)),
  };
}

const failure = (error: unknown): SeriesOutcome => {
  if (!(error instanceof SeriesError)) throw error;
  if (error.code === 'unavailable') return { status: 'refused' };
  if (error.code === 'revision-conflict') return { status: 'conflict' };
  console.warn('[p2] engine refused:', error.code);
  return { status: 'failed' };
};

export function createBenchHost(): BenchHost {
  const reader$ = signal<ReaderId>('lea');
  const series$ = signal<TimeSeries | null>(null);
  const source$ = signal<SeriesSource>(initialSource());
  const navigation$ = signal<Record<ReaderId, Navigation>>({
    lea: {},
    sam: {},
  });
  let dropResponse = false;

  /** The host's compare-and-swap: the engine's state, committed once. */
  function commit(expected: number, next: TimeSeries) {
    const current = series$.peek();
    if ((current?.revision ?? 0) !== expected)
      throw new SeriesError('revision-conflict');
    series$.value = next;
  }

  function navigate(change: Partial<Navigation>) {
    const reader = reader$.peek();
    navigation$.value = {
      ...navigation$.peek(),
      [reader]: { ...navigation$.peek()[reader], ...change },
    };
  }

  const state$ = computed<SeriesViewState>(() => {
    const reader = reader$.value;
    const series = series$.value;
    const nav = navigation$.value[reader];
    const tracked = new Set(series?.properties.map(p => p.id));
    const writes = READERS[reader].writes;
    return {
      enabled: series?.enabled ?? false,
      management: {
        configured: series !== null,
        rowCount: source$.value.rows.filter(row =>
          readerOf(reader).canRead(row.rowId)
        ).length,
      },
      revision: series?.revision,
      axis: series?.axis ?? { kind: 'absolute', timeZone: ZONE },
      step: series?.step ?? { amount: 1, unit: 'week' },
      properties: PROPERTIES.map(p => ({
        id: p.id,
        name: p.name,
        temporal: tracked.has(p.id),
        comparable: p.type === 'number',
      })),
      periods:
        series?.periods.map(({ id, position, label }) => ({
          id,
          position,
          ...(label ? { label } : {}),
        })) ?? [],
      ...(nav.shownId ? { shownId: nav.shownId } : {}),
      ...(nav.compareId ? { compareId: nav.compareId } : {}),
      rights: { configure: writes, createPeriod: writes, correct: writes },
    };
  });

  function shownId(): string | undefined {
    const series = series$.peek();
    return (
      navigation$.peek()[reader$.peek()].shownId ?? series?.periods.at(-1)?.id
    );
  }

  function create(
    reader: ReaderId,
    request: { requestId: string; position?: number; label?: string }
  ): SeriesOutcome {
    const series = series$.peek();
    if (!series) return { status: 'failed' };
    try {
      const result = addSeriesPeriod(
        series,
        source$.peek(),
        { ...request, id: crypto.randomUUID() },
        writerOf(reader, series.revision)
      );
      if (result.state !== series) commit(series.revision, result.state);
      return { status: result.status, period: result.period };
    } catch (error) {
      return failure(error);
    }
  }

  function configure(
    command: Extract<SeriesCommand, { type: 'configure' }>
  ): SeriesOutcome {
    const reader = reader$.peek();
    const series = series$.peek();
    if (series) return { status: 'conflict' };
    try {
      const next = createTimeSeries(
        source$.peek(),
        {
          axis: command.axis,
          step: command.step,
          propertyIds: command.propertyIds,
          first: {
            id: crypto.randomUUID(),
            position: command.first.position,
          },
        },
        writerOf(reader, 0)
      );
      commit(0, next);
      return { status: 'done' };
    } catch (error) {
      return failure(error);
    }
  }

  function manage(
    command: Extract<
      SeriesCommand,
      { type: 'track' | 'set-step' | 'set-enabled' }
    >
  ): SeriesOutcome {
    const series = series$.peek();
    if (!series) return { status: 'refused' };
    const writer = writerOf(
      reader$.peek(),
      command.expectedRevision ?? series.revision
    );
    try {
      let next: TimeSeries;
      switch (command.type) {
        case 'set-enabled':
          next = setSeriesEnabled(
            series,
            source$.peek(),
            command.enabled,
            writer
          );
          break;
        case 'set-step':
          next = setSeriesStep(series, command.step, writer);
          break;
        case 'track':
          next = changeSeriesTracking(
            series,
            source$.peek(),
            command.propertyId,
            command.periodId,
            writer
          );
      }
      if (next !== series) commit(series.revision, next);
      return { status: 'done' };
    } catch (error) {
      return failure(error);
    }
  }

  type Handlers = {
    [K in SeriesCommand['type']]: (
      command: Extract<SeriesCommand, { type: K }>
    ) => SeriesOutcome;
  };
  const DONE: SeriesOutcome = { status: 'done' };
  const handlers: Handlers = {
    show: command => {
      navigate({ shownId: command.periodId });
      return DONE;
    },
    compare: command => {
      navigate({ compareId: command.periodId });
      return DONE;
    },
    // ponytail: the engine has no « add a row to an older reading » and the
    // bench offers no `availableRows`, so the chrome never sends it.
    'add-row': () => ({ status: 'refused' }),
    'create-period': command => {
      const outcome = create(reader$.peek(), command);
      if (!dropResponse || outcome.status !== 'created') return outcome;
      dropResponse = false;
      return { status: 'failed' };
    },
    configure,
    track: manage,
    'set-step': manage,
    'set-enabled': manage,
  };

  const host: DatabaseSeriesHost = {
    state: (_ref: SeriesViewRef) => state$,
    draft: async (_ref, position) => {
      const series = series$.peek();
      const reader = readerOf(reader$.peek());
      const rows = source$.peek().rows.filter(r => reader.canRead(r.rowId));
      if (!series)
        return { position: position ?? Date.now(), rows: rows.length };
      const target = position ?? proposeSeriesPeriod(series);
      const existing = series.periods.find(p => p.position === target);
      const previous = series.periods.filter(p => p.position < target).at(-1);
      const info = (p: { id: string; position: number; label?: string }) => ({
        id: p.id,
        position: p.position,
        ...(p.label ? { label: p.label } : {}),
      });
      return {
        position: target,
        rows: rows.length,
        ...(existing ? { existing: info(existing) } : {}),
        ...(previous ? { previous: info(previous) } : {}),
      };
    },
    compare: async (_ref, propertyId) => {
      const series = series$.peek();
      const nav = navigation$.peek()[reader$.peek()];
      const shown = shownId();
      if (!series || !shown || !nav.compareId) return null;
      const reader = readerOf(reader$.peek());
      const names = new Map(
        source$.peek().rows.map(r => [r.rowId, String(r.values.name)])
      );
      const rows = compareSeriesPeriods(
        series,
        reader,
        nav.compareId,
        shown,
        propertyId
      ).map(row => ({
        rowId: row.rowId,
        title: names.get(row.rowId) ?? row.rowId,
        shown: row.to,
        compared: row.from,
        inCompared: row.presentFrom,
        change: row.change,
      }));
      const { expected } = seriesCompleteness(
        series,
        reader,
        shown,
        propertyId
      );
      return { propertyId, rows, expected };
    },
    run: async command =>
      (handlers[command.type] as (c: SeriesCommand) => SeriesOutcome)(command),
  };

  return {
    host,
    reader$,
    series$,
    source$,
    dropNextResponse: () => {
      dropResponse = true;
    },
    createConcurrently: () => {
      const other: ReaderId = reader$.peek() === 'lea' ? 'sam' : 'lea';
      // Sam may not create: the other writer is always Léa's other tab.
      return create(READERS[other].writes ? other : 'lea', {
        requestId: crypto.randomUUID(),
      });
    },
    seed: () => {
      const dec1 = Date.parse(SEED.dec1);
      const first = createTimeSeries(
        initialSource(),
        {
          axis: { kind: 'absolute', timeZone: ZONE },
          step: { amount: 1, unit: 'week' },
          propertyIds: ['stock', 'comment'],
          first: { id: 'dec-1', position: dec1, label: '' },
        },
        writerOf('lea', 0)
      );
      const added = addSeriesPeriod(
        first,
        initialSource(),
        { requestId: 'seed-dec-8', id: 'dec-8' },
        writerOf('lea', first.revision)
      );
      const next = Object.entries(SEED.dec8).reduce(
        (state, [rowId, value]) =>
          correctSeriesCell(
            state,
            {
              requestId: `seed-${rowId}`,
              periodId: 'dec-8',
              rowId,
              propertyId: 'stock',
              value,
            },
            writerOf('lea', state.revision)
          ),
        added.state
      );
      source$.value = initialSource();
      series$.value = next;
      navigation$.value = {
        lea: {},
        sam: {},
      };
    },
    cell: (periodId, rowId, propertyId) => {
      const series = series$.value;
      if (!series) return { status: 'unavailable' };
      return readSeriesCell(
        series,
        readerOf(reader$.value),
        periodId,
        rowId,
        propertyId
      );
    },
    write: (periodId, rowId, propertyId, value) => {
      const series = series$.peek();
      const reader = reader$.peek();
      if (!series) return { status: 'failed' };
      try {
        const next = correctSeriesCell(
          series,
          {
            requestId: crypto.randomUUID(),
            periodId,
            rowId,
            propertyId,
            value,
          },
          writerOf(reader, series.revision)
        );
        commit(series.revision, next);
        return { status: 'done' };
      } catch (error) {
        return failure(error);
      }
    },
    view: () => {
      const series = series$.value;
      const shown =
        navigation$.value[reader$.value].shownId ?? series?.periods.at(-1)?.id;
      if (!series || !shown) return [];
      return projectSeriesPeriod(
        series,
        source$.value,
        readerOf(reader$.value),
        shown
      ) as { rowId: string; values: Record<string, SeriesValue> }[];
    },
    reset: () => {
      series$.value = null;
      source$.value = initialSource();
      navigation$.value = {
        lea: {},
        sam: {},
      };
    },
  };
}
