import {
  type ThreadMarksService,
  type ThreadOpenRequest,
  truncateThreadExcerpt,
} from '@labre/affine-shared/services';

/**
 * Whether a database's row menus offer "Discuss" (ADR 0038 amendment of
 * 2026-12-01): only with the host's thread seam, and for rows that are
 * documents only when the host said it takes a `doc` target
 * (`docTargets`), so a host written for `block | element` never receives
 * one.
 */
export function offersRowDiscussion(
  threads: Pick<ThreadMarksService, 'docTargets'> | null | undefined,
  rowsAreDocuments: boolean
): boolean {
  if (!threads) return false;
  return !rowsAreDocuments || threads.docTargets === true;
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
  rowsAreDocuments: boolean;
  title: string | undefined;
}): ThreadOpenRequest {
  const excerpt = truncateThreadExcerpt(input.title ?? '');
  return input.rowsAreDocuments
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
