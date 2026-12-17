import type {
  SeriesAxis,
  SeriesPeriod,
  SeriesStep,
  SingleView,
} from '@labre/affine-database-engine';
import { createIdentifier } from '@labre/global/di';
import type { ExtensionType } from '@labre/store';
import type { ReadonlySignal } from '@preact/signals-core';

/**
 * The host seam of the time series (labre PRD lot J, plan « Dashboard V3 »
 * P2). The library draws the navigation, the comparison, the configuration
 * and the « New reading » panel; the host owns everything else: the stored
 * series, rights, the shared operation behind UI, REST and MCP, and the
 * personal navigation of each viewer. The views hold no value, no period
 * and no choice of their own: they read {@link SeriesViewState} and send a
 * {@link SeriesCommand}. A period shown or compared is never written to the
 * document, so one viewer never moves another's view (J5).
 *
 * Absent (`std.getOptional`), nothing of it is drawn: a database without a
 * host series reads exactly as before.
 */

/** Which view asks: the host resolves the source and the viewer from it. */
export type SeriesViewRef = {
  readonly docId: string;
  readonly blockId: string;
  readonly viewId: string;
  /** The view's stored source; absent, the block's implicit source. */
  readonly sourceId?: string;
};

/** What this viewer may do now. The view hides; the host refuses. */
export type SeriesRights = {
  readonly configure: boolean;
  readonly createPeriod: boolean;
  readonly correct: boolean;
};

export type SeriesPropertyChoice = {
  readonly id: string;
  readonly name: string;
  /** Variable in time; the others are common to every period. */
  readonly temporal: boolean;
  /** Whether the host can compute a numeric difference. Older hosts expose numbers only. */
  readonly comparable?: boolean;
};

/** One viewer's series on one view: metadata only, never a measured value. */
export type SeriesViewState = {
  /** A changed measurement invalidates the comparison even at identical dates. */
  readonly revision?: number;
  /** Present when the host can edit or pause a configured series.
   * The scope includes every readable source row before view filters. */
  readonly management?: {
    readonly configured: boolean;
    readonly rowCount: number;
    /** A paused source can expose its count without listing the readings. */
    readonly periodCount?: number;
  };
  readonly enabled: boolean;
  readonly axis: SeriesAxis;
  readonly step: SeriesStep;
  readonly properties: readonly SeriesPropertyChoice[];
  /** Sorted by position. */
  readonly periods: readonly SeriesPeriod[];
  /** The period this viewer's view shows; absent, the latest. */
  readonly shownId?: string;
  /** The period compared with the shown one, in this viewer's view only. */
  readonly compareId?: string;
  /** Readable rows of this source that can be added to this older reading. */
  readonly availableRows?: readonly { id: string; title: string }[];
  readonly rights: SeriesRights;
};

/** What « New reading » would do, computed by the host, before any write. */
export type SeriesDraft = {
  /** The asked position, else the one the step proposes. */
  readonly position: number;
  /** A period already at that position: the panel offers to open it. */
  readonly existing?: SeriesPeriod;
  /** The period before that position, which stays intact. */
  readonly previous?: SeriesPeriod;
  /** Rows the new period keeps, counted among those the viewer may read. */
  readonly rows: number;
};

/**
 * One row of a comparison, values the viewer may read; `null` is no
 * measure. `change` is the engine's (`compareSeriesPeriods` from the compared
 * reading to the shown one): absent without both values.
 */
export type SeriesComparisonTableRow = {
  readonly rowId: string;
  readonly title: string;
  readonly shown: number | null;
  readonly compared: number | null;
  readonly change: number | null;
  /**
   * `false`: the compared reading does not hold this row (the engine's
   * `presentFrom`), drawn « Absent » rather than as an empty measure.
   * Absent: read as held.
   */
  readonly inCompared?: boolean;
};

export type SeriesComparisonTable = {
  readonly propertyId: string;
  readonly rows: readonly SeriesComparisonTableRow[];
  /** Rows the viewer may read in the shown period, measured or not. */
  readonly expected: number;
};

type SettingsWrite = {
  readonly ref: SeriesViewRef;
  readonly requestId: string;
  /** The revision shown when the panel opened. */
  readonly expectedRevision?: number;
};

export type SeriesCommand =
  | (SettingsWrite & {
      readonly type: 'set-enabled';
      readonly enabled: boolean;
    })
  | (SettingsWrite & { readonly type: 'set-step'; readonly step: SeriesStep })
  | (SettingsWrite & {
      readonly type: 'track';
      readonly periodId: string;
      readonly propertyId: string;
    })
  | {
      readonly type: 'show';
      readonly ref: SeriesViewRef;
      /** Absent: follow the latest period. */
      readonly periodId?: string;
    }
  | {
      readonly type: 'compare';
      readonly ref: SeriesViewRef;
      /** Absent: stop comparing. */
      readonly periodId?: string;
    }
  | {
      readonly type: 'add-row';
      readonly ref: SeriesViewRef;
      readonly periodId: string;
      readonly rowId: string;
      readonly requestId: string;
    }
  | {
      readonly type: 'create-period';
      readonly ref: SeriesViewRef;
      /** Stable across retries of one intent: a replay finds the same period. */
      readonly requestId: string;
      /** Absent: the position the step proposes when the host runs it. */
      readonly position?: number;
      readonly label?: string;
    }
  | {
      readonly type: 'configure';
      readonly ref: SeriesViewRef;
      readonly requestId: string;
      readonly axis: SeriesAxis;
      readonly step: SeriesStep;
      readonly propertyIds: readonly string[];
      /** The period the current values are dated to. */
      readonly first: { readonly position: number; readonly label?: string };
    };

export type SeriesOutcome =
  | { readonly status: 'done' }
  | { readonly status: 'created' | 'existing'; readonly period: SeriesPeriod }
  /** No right, a revision moved under the request, or anything else. */
  | { readonly status: 'refused' | 'conflict' | 'failed' };

export interface DatabaseSeriesHost {
  /** `null` while the host does not know the view's source. */
  state(ref: SeriesViewRef): ReadonlySignal<SeriesViewState | null>;
  draft(ref: SeriesViewRef, position?: number): Promise<SeriesDraft>;
  /** Read for the comparison only, never kept by the view. */
  compare(
    ref: SeriesViewRef,
    propertyId: string
  ): Promise<SeriesComparisonTable | null>;
  run(command: SeriesCommand): Promise<SeriesOutcome>;
}

export const DatabaseSeriesHostProvider =
  createIdentifier<DatabaseSeriesHost>('DatabaseSeriesHost');

export function DatabaseSeriesHostExtension(
  host: DatabaseSeriesHost
): ExtensionType {
  return {
    setup: di => {
      di.override(DatabaseSeriesHostProvider, () => host);
    },
  };
}

/** The variable properties a new reading asks to enter. */
export const temporalPropertyIds = (state: SeriesViewState) =>
  state.properties.filter(p => p.temporal).map(p => p.id);

export const canCompare = (property: SeriesPropertyChoice) =>
  property.temporal && property.comparable !== false;

/** A comparison follows the visible columns and order of its table. */
export function comparisonColumns(view: SingleView, series: SeriesViewState) {
  const available = new Set(
    series.properties.filter(canCompare).map(p => p.id)
  );
  return view.properties$.value.filter(
    p => available.has(p.id) && p.type$.value === 'number'
  );
}

/** The period a view shows: the asked one, else the latest. */
export function shownPeriod(state: SeriesViewState): SeriesPeriod | undefined {
  return (
    state.periods.find(period => period.id === state.shownId) ??
    state.periods.at(-1)
  );
}
