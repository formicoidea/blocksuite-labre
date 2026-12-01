import {
  type ThreadMark,
  type ThreadMarksService,
  type ThreadOpenRequest,
  truncateThreadExcerpt,
} from '@labre/affine-shared/services';

/**
 * What a database's rows are, for a discussion: blocks of the document
 * holding the database (an inline database), documents (a hosted source with
 * `rowsAreDocuments`), or records only the host knows (any other hosted
 * source), which no thread target can name.
 */
export type DatabaseRowKind = 'block' | 'doc' | 'other';

/**
 * Whether a database's row menus offer "Discuss" (ADR 0038 amendment of
 * 2026-12-01): only with the host's thread seam; for rows that are documents
 * only when the host said it takes a `doc` target (`docTargets`), so a host
 * written for `block | element` never receives one; never for host records,
 * which would be sent as a block that does not exist.
 */
export function offersRowDiscussion(
  threads: Pick<ThreadMarksService, 'docTargets'> | null | undefined,
  rowKind: DatabaseRowKind
): boolean {
  if (!threads) return false;
  if (rowKind === 'doc') return threads.docTargets === true;
  return rowKind === 'block';
}

/**
 * The host's mark on one row, for its discussion bubble (PO request of
 * 2026-12-01): the marks whose target is the one "Discuss" sends for that
 * row, `doc` for a row that is a document, `block` for a row that is a
 * block. Read as the thread-marks widget reads a target (`placeThreadMarks`):
 * a mark at 0 or below counts for nothing, several marks on one row add up
 * and any unread one makes the row unread. `range` means nothing on a row.
 */
export function databaseRowThreadMark(
  marks: readonly ThreadMark[],
  rowKind: 'block' | 'doc',
  rowId: string
): { count: number; unread: boolean } | undefined {
  const own = marks.filter(
    mark =>
      mark.targetType === rowKind && mark.targetId === rowId && mark.count > 0
  );
  if (own.length === 0) return undefined;
  return {
    count: own.reduce((sum, mark) => sum + mark.count, 0),
    unread: own.some(mark => mark.unread),
  };
}

/**
 * What "Discuss" in a row's menu hands the host's thread seam (ADR 0038
 * amendment of 2026-12-01, labre recette of 2026-11-25). The library holds
 * no discussion: it names the row the way the host already anchors one.
 *
 * - A row that is a document (a hosted source with `rowsAreDocuments`, whose
 *   row id IS the document id): the whole document, `targetType: 'doc'`,
 *   `docId` and `targetId` both the row.
 * - A row that is a block (an inline database): that block of the document
 *   holding the database, `targetType: 'block'`, as the block toolbar's
 *   "Discuss" would send it.
 *
 * The excerpt is the row's title as the view draws it, cut as every excerpt
 * is (`THREAD_EXCERPT_MAX`).
 */
export function databaseRowThreadRequest(input: {
  /** The document holding the database block. */
  docId: string;
  rowId: string;
  rowKind: 'block' | 'doc';
  title: string | undefined;
}): ThreadOpenRequest {
  const excerpt = truncateThreadExcerpt(input.title ?? '');
  return input.rowKind === 'doc'
    ? {
        docId: input.rowId,
        targetType: 'doc',
        targetId: input.rowId,
        excerpt,
      }
    : {
        docId: input.docId,
        targetType: 'block',
        targetId: input.rowId,
        excerpt,
      };
}
