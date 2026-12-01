import { createIdentifier } from '@labre/global/di';
import type { ExtensionType } from '@labre/store';
import type { ReadonlySignal } from '@preact/signals-core';

import type { ChromeWording } from './translation-service/index.js';

/**
 * What a mark sits on (ADR 0038): a block, in either view, or a canvas element
 * no block backs (a shape, a connector, a group, a framework board). The id is
 * the one the library already gives it: a block id, an element id.
 *
 * `doc` (ADR 0038 amendment of 2026-12-01): a whole document, `targetId`
 * equal to `docId`. Sent by "Discuss" in a database row's menu when the
 * row is a document (a hosted source with `rowsAreDocuments`); a row that
 * is a block (an inline database) is a `block` target. The editor draws no
 * mark for a `doc` target. Append-only: a host only ever receives more.
 */
export type ThreadMarkTargetType = 'block' | 'element' | 'doc';

/**
 * A run of text inside one block (ADR 0038, amendment of 2026-10-15): two
 * Yjs relative positions on the block's `Y.Text`, each encoded with
 * `Y.encodeRelativePosition` then base64. Opaque to the host, which stores
 * and returns the two strings as they are; only the library reads them.
 *
 * A relative position follows the text through local and remote edits and is
 * computed by reading, never by writing: nothing lands in the document. When
 * the text it points at is gone, the range no longer resolves and the library
 * falls back to the block.
 */
export interface ThreadTextRange {
  start: string;
  end: string;
}

/**
 * One marked target of the mounted document, as the host computes it. Ids and
 * counters only: the library never learns what the host attaches to a target,
 * who wrote it or what it says.
 *
 * `count` is how many the host has on that target (a mark at `0` or below is
 * not drawn); `unread` turns the mark to the accent colour.
 */
export interface ThreadMark {
  targetType: ThreadMarkTargetType;
  targetId: string;
  count: number;
  unread: boolean;
  /**
   * The text the discussion is anchored to, for a `block` target (ignored on
   * an `element`). Optional (ADR 0038 amendment): without it only the
   * block's mark is drawn; with it the run is also highlighted in the page
   * view, and a click on it opens the discussion. A range that no longer
   * resolves is not drawn, and the block's mark stays.
   */
  range?: ThreadTextRange;
}

/**
 * What the library hands the host when someone clicks a mark or "Discuss"
 * (`com.labre.thread.discuss`) in a block or element toolbar.
 *
 * `excerpt` is computed here because the library knows the content: the
 * block's text (its descendants' for a container such as a note), a canvas
 * element's label as the selection pane reads it, else the kind of target;
 * for a text range, the text it covers.
 * Whitespace is collapsed and it is cut to at most 280 characters, an
 * ellipsis included (`THREAD_EXCERPT_MAX`). It is a snapshot for the host to
 * store beside its anchor; the library keeps no copy.
 */
export interface ThreadOpenRequest {
  docId: string;
  targetType: ThreadMarkTargetType;
  targetId: string;
  excerpt: string;
  /**
   * Set when the discussion starts on a text selection, or on a highlighted
   * range (ADR 0038 amendment): the block is still `targetId` and
   * `excerpt` is the selected text itself. Absent for a whole block or an
   * element.
   */
  range?: ThreadTextRange;
}

/** The longest excerpt `openThread` is ever handed, in code points. */
export const THREAD_EXCERPT_MAX = 280;

const ELLIPSIS = '…';

/**
 * Collapse whitespace and cut to {@link THREAD_EXCERPT_MAX} code points, the
 * ellipsis included. Code points, not UTF-16 units, so an emoji is never cut
 * in half and a host counting characters (Postgres `char_length`) agrees.
 * Here rather than in the widget so a database row's "Discuss" cuts the same
 * way without importing the widget.
 */
export function truncateThreadExcerpt(raw: string): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  const chars = Array.from(text);
  if (chars.length <= THREAD_EXCERPT_MAX) return text;
  return (
    chars
      .slice(0, THREAD_EXCERPT_MAX - 1)
      .join('')
      .trimEnd() + ELLIPSIS
  );
}

/**
 * "Discuss": the toolbar action and the database row menu entry that ask the
 * host to open a discussion, and the accessible name of a mark (ADR 0038).
 * Declared here so every package offering it shares one key; listed once,
 * by the thread-marks widget's `THREAD_MARKS_WORDINGS`.
 */
export const THREAD_DISCUSS: ChromeWording = [
  'com.labre.thread.discuss',
  'Discuss',
];

/**
 * The "has a thread" seam (ADR 0038): the host owns the discussions, the
 * library marks what the host says is marked and asks the host to open one.
 *
 * Nothing is written to the document, ever: no prop, no id in the content, no
 * write on load. That is why it is not `CommentProvider`, which writes
 * `block.props.comments` and ignores canvas elements.
 *
 * Absent or `null`: no mark is drawn and no toolbar offers "Discuss".
 */
export interface ThreadMarksService {
  /**
   * The marks of the mounted document. Read reactively: a new array
   * repaints the marks. An id the editor cannot find (a deleted block, an
   * element of the other view) is ignored, never an error.
   */
  marks$: ReadonlySignal<readonly ThreadMark[]>;
  /** Open (or start) the discussion on a target. Writes nothing here. */
  openThread(request: ThreadOpenRequest): void;
  /**
   * The host anchors a discussion on a whole document: `openThread` may then
   * receive a `doc` target (ADR 0038 amendment of 2026-12-01). Opt-in so a
   * host written for `block | element` never receives a value it does not
   * handle; absent, a database row that is a document offers no "Discuss"
   * (a row that is a block still does, as a `block` target).
   */
  docTargets?: boolean;
}

export const ThreadMarksProvider =
  createIdentifier<ThreadMarksService>('LabreThreadMarks');

/**
 * Host seam: the host's thread marks, or `null` to say there are none.
 *
 * `di.override`, like every panel seam, so a later registration wins and
 * registering twice never throws at boot.
 */
export function ThreadMarksExtension(
  service: ThreadMarksService | null
): ExtensionType {
  return {
    setup: di => {
      // `null` rides through the factory on purpose: `getOptional` then
      // reports the seam as absent, which is the whole "no mark, no button"
      // story.
      di.override(ThreadMarksProvider, () => service as ThreadMarksService);
    },
  };
}
