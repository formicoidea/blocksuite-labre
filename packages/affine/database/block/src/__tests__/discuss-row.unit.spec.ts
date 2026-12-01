import { THREAD_EXCERPT_MAX } from '@labre/affine-shared/services';
import { describe, expect, it } from 'vitest';

import {
  databaseRowThreadMark,
  databaseRowThreadRequest,
  offersRowDiscussion,
} from '../service/discuss-row.js';

/**
 * What a row's "Discuss" hands the host's thread seam (ADR 0038 amendment of
 * 2026-12-01, labre recette of 2026-11-25): a row that is a document is that
 * whole document, a row that is a block is that block of the document
 * holding the database, and the excerpt is the row's title, cut as every
 * excerpt is.
 *
 * What it would have caught: a document row sent as a block of the base's
 * page (the host would anchor the discussion to a block that does not
 * exist), an excerpt longer than the seam promises, or a `doc` target sent
 * to a host that never said it takes one (a host written for 4.4 would get
 * a value outside `block | element`; first review of this change), or a
 * host record sent as a block that does not exist (second review).
 */
describe('offersRowDiscussion', () => {
  it('needs the thread seam', () => {
    expect(offersRowDiscussion(null, 'block')).toBe(false);
    expect(offersRowDiscussion(undefined, 'doc')).toBe(false);
  });

  it('offers a block row to any host with the seam', () => {
    expect(offersRowDiscussion({}, 'block')).toBe(true);
  });

  it('offers a document row only to a host that takes a doc target', () => {
    expect(offersRowDiscussion({}, 'doc')).toBe(false);
    expect(offersRowDiscussion({ docTargets: false }, 'doc')).toBe(false);
    expect(offersRowDiscussion({ docTargets: true }, 'doc')).toBe(true);
  });

  it('never offers a host record, which no target can name', () => {
    expect(offersRowDiscussion({ docTargets: true }, 'other')).toBe(false);
  });
});

describe('databaseRowThreadRequest', () => {
  it('names a row that is a document as that whole document', () => {
    expect(
      databaseRowThreadRequest({
        docId: 'base',
        rowId: 'row-doc',
        rowKind: 'doc',
        title: '  Q3   roadmap ',
      })
    ).toEqual({
      docId: 'row-doc',
      targetType: 'doc',
      targetId: 'row-doc',
      excerpt: 'Q3 roadmap',
    });
  });

  it('names a row that is a block as a block of the database document', () => {
    expect(
      databaseRowThreadRequest({
        docId: 'page',
        rowId: 'row-block',
        rowKind: 'block',
        title: undefined,
      })
    ).toEqual({
      docId: 'page',
      targetType: 'block',
      targetId: 'row-block',
      excerpt: '',
    });
  });

  it('cuts a long title to the excerpt bound', () => {
    const { excerpt } = databaseRowThreadRequest({
      docId: 'page',
      rowId: 'r',
      rowKind: 'block',
      title: 'a'.repeat(THREAD_EXCERPT_MAX + 1),
    });
    expect(Array.from(excerpt)).toHaveLength(THREAD_EXCERPT_MAX);
  });
});

// A row's discussion bubble (PO request of 2026-12-01) reads the mark whose
// target is the one "Discuss" sends: what it would have caught is a page
// row matched on a `block` mark (or the reverse), which would show another
// row's count or none.
describe('databaseRowThreadMark', () => {
  const marks = [
    { targetType: 'doc', targetId: 'page-1', count: 2, unread: true },
    { targetType: 'block', targetId: 'row-1', count: 1, unread: false },
  ] as const;

  it('reads a document row from its doc mark', () => {
    expect(databaseRowThreadMark(marks, 'doc', 'page-1')).toEqual({
      count: 2,
      unread: true,
    });
    expect(databaseRowThreadMark(marks, 'doc', 'row-1')).toBeUndefined();
  });

  it('reads a block row from its block mark', () => {
    expect(databaseRowThreadMark(marks, 'block', 'row-1')).toEqual({
      count: 1,
      unread: false,
    });
    expect(databaseRowThreadMark(marks, 'block', 'page-1')).toBeUndefined();
  });
});

// Second review of the bubble: the widget reads a target's marks together
// (`placeThreadMarks`), and the bubble must agree with it.
describe('databaseRowThreadMark, several marks on one row', () => {
  it('adds the counts above 0 and is unread when any one is', () => {
    const marks = [
      { targetType: 'block', targetId: 'row-1', count: 0, unread: true },
      { targetType: 'block', targetId: 'row-1', count: 1, unread: false },
      { targetType: 'block', targetId: 'row-1', count: 2, unread: true },
    ] as const;
    expect(databaseRowThreadMark(marks, 'block', 'row-1')).toEqual({
      count: 3,
      unread: true,
    });
  });

  it('draws nothing for marks at 0 alone', () => {
    const marks = [
      { targetType: 'doc', targetId: 'page-1', count: 0, unread: true },
    ] as const;
    expect(databaseRowThreadMark(marks, 'doc', 'page-1')).toBeUndefined();
  });
});
