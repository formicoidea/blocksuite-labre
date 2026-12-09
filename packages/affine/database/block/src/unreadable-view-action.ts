import type { DatabaseBlockModel } from '@labre/affine-model';
import type {
  DataSourcePickerService,
  DataSourcePickerUnreadableReason,
  DataSourcePickerUnreadableViewAction,
  DataSourcePickerUnreadableViewActions,
} from '@labre/affine-shared/services';
import { type ReadonlySignal, untracked } from '@preact/signals-core';

import type {
  HostedSourceUnavailableReason,
  HostedSourceUnavailableState,
} from './external-data-source.js';
import { viewDatabaseId } from './view-database.js';

/**
 * Every reason a resolver may answer, but `'loading'`, reaches the host's
 * `unreadableViewAction` (issue #758): a reason appended to
 * `HostedSourceUnavailableReason` without its place in the seam's union
 * does not compile, so it is decided, never forgotten.
 */
type AskedReason = Exclude<HostedSourceUnavailableReason, 'loading'>;
const _everyReasonIsAsked: AskedReason extends DataSourcePickerUnreadableReason
  ? true
  : never = true;
void _everyReasonIsAsked;

/** What the block knows of the current view's source when it cannot draw it. */
export type UnreadableState = HostedSourceUnavailableState | 'missing';

function askedReason(
  state: UnreadableState
): DataSourcePickerUnreadableReason | null {
  // `'loading'` is a spinner, `'unknown'` a reason this build cannot name:
  // no gesture belongs under either (ADR 0035 amendment of 2026-12-09).
  return state === 'loading' || state === 'unknown' ? null : state;
}

/**
 * The host's actions under view `viewId` of `model`, whose source cannot be
 * drawn now (issue #758, ADR 0035 amendment of 2026-12-09), or `null`: no
 * picker, no `unreadableViewAction`, a block that is not one of the host's
 * databases (no `externalSourceId`), a state with no gesture (`'loading'`,
 * `'unknown'`), or a host that threw, which keeps the library's notice.
 * The view is named by its own database when it reads another one
 * (`crossDatabaseViews`).
 */
export function hostUnreadableViewAction(
  picker: DataSourcePickerService | null | undefined,
  model: DatabaseBlockModel,
  viewId: string,
  state: UnreadableState
): ReadonlySignal<DataSourcePickerUnreadableViewActions | null> | null {
  const home = model.props.externalSourceId;
  const reason = askedReason(state);
  const ask = picker?.unreadableViewAction;
  if (!ask || !home || !reason) return null;
  const view = model.props.views.find(view => view.id === viewId) as
    | { sourceId?: unknown }
    | undefined;
  const sourceId =
    typeof view?.sourceId === 'string' ? view.sourceId : undefined;
  try {
    // Asked while the notice draws: a signal the host reads in its body
    // must not subscribe the render (`noViewAction` is asked outside one).
    return untracked(() =>
      ask.call(picker, {
        databaseId: viewDatabaseId(view) ?? home,
        ...(sourceId === undefined ? {} : { sourceId }),
        viewId,
        docId: model.store.id,
        blockId: model.id,
        reason,
      })
    );
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** The most actions drawn under the status (product owner, 2026-12-09). */
export const UNREADABLE_VIEW_ACTIONS_MAX = 2;

let warnedTooMany = false;

/**
 * The actions drawn, in the host's order: at most
 * {@link UNREADABLE_VIEW_ACTIONS_MAX}, the rest ignored (warned once), and
 * none the library cannot honour (`canOffer` says, e.g. `pick` without the
 * editor bundle).
 */
export function drawnUnreadableActions(
  answer: DataSourcePickerUnreadableViewActions,
  canOffer: (action: DataSourcePickerUnreadableViewAction) => boolean
): DataSourcePickerUnreadableViewAction[] {
  if (answer.actions.length > UNREADABLE_VIEW_ACTIONS_MAX && !warnedTooMany) {
    warnedTooMany = true;
    console.warn(
      `unreadableViewAction: ${answer.actions.length} actions, only the first ${UNREADABLE_VIEW_ACTIONS_MAX} are drawn`
    );
  }
  return answer.actions
    .slice(0, UNREADABLE_VIEW_ACTIONS_MAX)
    .filter(action => canOffer(action));
}
