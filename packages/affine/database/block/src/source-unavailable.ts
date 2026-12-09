import { LoadingIcon } from '@labre/affine-components/icons';
import {
  type ChromeWording,
  translateKey,
} from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';
import { html, nothing, type TemplateResult } from 'lit';

import {
  databaseSourceMissingHintStyles,
  databaseSourceMissingStyles,
  databaseSourceStatusStyles,
} from './database-block-styles.js';
import type { HostedSourceUnavailableState } from './external-data-source.js';
import {
  DATABASE_SOURCE_MISSING,
  DATABASE_SOURCE_MISSING_HINT,
  DATABASE_SOURCE_NOT_OPEN,
  DATABASE_SOURCE_NOT_OPEN_HINT,
  DATABASE_SOURCE_TRASHED,
  DATABASE_SOURCE_TRASHED_HINT,
  DATABASE_SOURCE_UNSHARED,
  DATABASE_SOURCE_UNSHARED_HINT,
} from './translations.js';

/**
 * The title and hint of each reason a view's source cannot be read (ADR 0035
 * amendments of 2026-10-30 and 2026-11-20). Typed by every state but
 * `'loading'`, so a reason appended without its wording does not compile.
 * `'unknown'`, a reason this build does not know, reads as the neutral
 * "Source not found": a host newer than the library never gets an error nor
 * "Connect a source".
 */
type NoticeWordings = Readonly<
  Record<
    Exclude<HostedSourceUnavailableState, 'loading'>,
    readonly [ChromeWording, ChromeWording]
  >
>;

// `satisfies` checks the keys: `Object.create(null)` is `any`, which alone
// would let a missing reason through.
const NOTICE_WORDINGS: NoticeWordings = Object.assign(Object.create(null), {
  unshared: [DATABASE_SOURCE_UNSHARED, DATABASE_SOURCE_UNSHARED_HINT],
  trashed: [DATABASE_SOURCE_TRASHED, DATABASE_SOURCE_TRASHED_HINT],
  'not-open': [DATABASE_SOURCE_NOT_OPEN, DATABASE_SOURCE_NOT_OPEN_HINT],
  unknown: [DATABASE_SOURCE_MISSING, DATABASE_SOURCE_MISSING_HINT],
} satisfies NoticeWordings);

/**
 * The host's part of a notice (issue #758, `unreadableViewAction`): a hint
 * replacing the library's, and its buttons, already drawn.
 */
export interface UnreadableNoticeHost {
  hint?: string;
  actions?: TemplateResult;
}

/**
 * The frame every notice of an unreadable view shares: its title and hint
 * as one status. With the host's buttons (issue #758) the status moves to
 * an inner element holding the title and the hint, and the buttons follow
 * it in the same frame, so they are not announced with it and the status
 * stays the one live region (as `data-view-no-view`). The test id stays on
 * the frame either way.
 */
export function unreadableNoticeFrame(options: {
  testId: string;
  title: string;
  hint: string;
  actions?: TemplateResult;
  /** A button of the library's own, drawn inside the status as before 4.11. */
  inner?: TemplateResult;
}): TemplateResult {
  const { testId, title, hint, actions, inner } = options;
  const words = html`<div>${title}</div>
    <div class="${databaseSourceMissingHintStyles}">${hint}</div>`;
  if (!actions) {
    return html`<div
      class="${databaseSourceMissingStyles}"
      data-testid="${testId}"
      role="status"
    >
      ${words} ${inner ?? nothing}
    </div>`;
  }
  return html`<div
    class="${databaseSourceMissingStyles}"
    data-testid="${testId}"
  >
    <div class="${databaseSourceStatusStyles}" role="status">${words}</div>
    ${actions}
  </div>`;
}

/**
 * What a view draws under its title and view bar in place of its body when
 * the host says its source cannot be read now: a spinner for `'loading'`,
 * else the reason's title and hint, `data-testid="database-source-<state>"`.
 * A status, never an error. No button of the library's: the gesture that
 * gives the source back (share it, open it, restore it) is the host's,
 * drawn from `host` when it answers `unreadableViewAction` (issue #758).
 * Writes nothing.
 */
export function sourceUnavailableNotice(
  std: BlockStdScope,
  state: HostedSourceUnavailableState,
  host?: UnreadableNoticeHost
): TemplateResult {
  if (state === 'loading') {
    return html`<div
      class="${databaseSourceMissingStyles}"
      data-testid="database-source-loading"
      role="status"
      aria-busy="true"
    >
      ${LoadingIcon()}
    </div>`;
  }
  const [title, hint] = NOTICE_WORDINGS[state];
  return unreadableNoticeFrame({
    testId: `database-source-${state}`,
    title: translateKey(std, ...title),
    hint: host?.hint ?? translateKey(std, ...hint),
    actions: host?.actions,
  });
}
