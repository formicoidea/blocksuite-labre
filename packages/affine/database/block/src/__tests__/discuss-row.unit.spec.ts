import { THREAD_EXCERPT_MAX } from '@labre/affine-shared/services';
import { describe, expect, it } from 'vitest';

import {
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
