import type { DatabaseBlockModel } from '@labre/affine-model';
import {
  type ThreadMark,
  ThreadMarksExtension,
} from '@labre/affine/shared/services';
import { Text } from '@labre/store';
import { signal } from '@preact/signals-core';
import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/**
 * A row's discussion bubble on the desktop table (PO request of 2026-12-01,
 * ADR 0038 amendment of 2026-12-01 (2)), in a real `affine:database` and a
 * real browser: the title cell's room is CSS (`:has`), which happy-dom does
 * not lay out.
 *
 * What it would have caught (labre recette of the 4.6.0): a title set to
 * wrap whose first line ran under the bubble once it slid left on hover,
 * the hover room given to one-line titles only. At rest the title leaves the
 * bubble its room; on hover, the bubble's and the pair's.
 */

const SETTLE_MS = 100;
const SETTLE_FRAMES = 4;
const COLUMN_WIDTH = 240;
/** The room at rest (`ROW_THREAD_MARK_ROOM` + the 8px inset). */
const REST_ROOM = 56;
/** The room on hover: the same, plus the pair the bubble slides past. */
const HOVER_ROOM = 112;

const settle = async () => {
  await wait(SETTLE_MS);
  for (let i = 0; i < SETTLE_FRAMES; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
};

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

describe('a table row with a discussion', () => {
  test('keeps a wrapped title clear of the bubble, at rest and on hover', async () => {
    const marks$ = signal<readonly ThreadMark[]>([]);
    cleanup = await setupEditor('page', [
      ThreadMarksExtension({ marks$, openThread: () => {} }),
    ]);
    const doc = window.doc;
    const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
    const databaseId = doc.addBlock(
      'affine:database',
      { columns: [], titleColumn: 'Title' },
      noteId
    );
    const model = doc.getModelById(databaseId) as DatabaseBlockModel;
    const rowId = doc.addBlock(
      'affine:paragraph',
      { text: new Text('A title long enough to wrap on several lines') },
      databaseId
    );
    doc.updateBlock(model, {
      views: [
        {
          id: 'table-1',
          name: 'Table',
          mode: 'table',
          columns: [
            { id: 'title', hide: false, width: COLUMN_WIDTH, wrap: true },
          ],
          filter: { type: 'group', op: 'and', conditions: [] },
          header: {},
        },
      ],
    });
    marks$.value = [
      { targetType: 'block', targetId: rowId, count: 1, unread: false },
    ];
    await settle();

    const row = document.querySelector<HTMLElement>(
      `data-view-table-row[data-row-id="${rowId}"]`
    );
    expect(row?.querySelector('[data-testid="dv-row-thread-mark"]')).not.toBe(
      null
    );
    const title = row!.querySelector<HTMLElement>(
      'dv-table-view-cell-container[data-column-id="title"]'
    )!;
    expect(title.dataset['wrap']).toBe('true');
    const room = () => getComputedStyle(title).paddingRight;

    // The page is shared: an earlier spec may have left the mouse over it.
    await userEvent.hover(document.body, { position: { x: 2, y: 2 } });
    await settle();
    expect(room()).toBe(`${REST_ROOM}px`);
    await userEvent.hover(title);
    await settle();
    expect(room()).toBe(`${HOVER_ROOM}px`);
  });
});
