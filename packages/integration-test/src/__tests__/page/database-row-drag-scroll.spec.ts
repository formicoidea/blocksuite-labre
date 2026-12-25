import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { getScrollContainer } from '@labre/affine/shared/utils';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **A row dragged to the edge of the page scrolls the table**, as a card
 * scrolls its board and a selection its cells.
 *
 * What it would have caught: a row held at the bottom of a long table stayed
 * there, so it could only be dropped among the rows already in view; and,
 * once the page scrolls under a pointer at rest, a drop at the place the row
 * was over before the scroll.
 */

const ROWS = 60;
const HANDLE = '.data-view-table-view-drag-handler';
const PREVIEW = 'body > .with-data-view-css-variable';

let rowIds: () => string[];
let scroller: HTMLElement;

const rows = () =>
  Array.from(document.querySelectorAll<HTMLElement>('data-view-table-row'));

beforeEach(async () => {
  const cleanup = await setupEditor('page');
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const databaseId = doc.addBlock(
    'affine:database',
    { title: new Text('Portfolio') },
    noteId
  );
  const model = doc.getModelById(databaseId) as DatabaseBlockModel;
  const writer = new DatabaseBlockDataSource(model);
  writer.viewManager.viewAdd('table');
  for (let i = 0; i < ROWS; i++) writer.rowAdd('end');
  writer.dispose();
  rowIds = () => model.children.map(row => row.id);
  await wait(300);
  scroller = getScrollContainer(rows()[0]!.closest('dv-table-view-ui')!);
  // The test page gives the editor no height: it would never scroll.
  scroller.style.height = '500px';
  window.editor.std!.event.active = true;
  return cleanup;
});

const send = (type: string, target: Element, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      pointerId: 1,
      clientX: x,
      clientY: y,
    })
  );

/** The visible box the rows scroll in. */
const view = () => {
  const { top, bottom } = scroller.getBoundingClientRect();
  return { top: Math.max(0, top), bottom: Math.min(innerHeight, bottom) };
};

/** Presses the grip of `row` and holds it at `y`, over whatever is there. */
const hold = (row: HTMLElement, y: number) => {
  const grip = row.querySelector(HANDLE)!;
  const { left, top } = grip.getBoundingClientRect();
  const x = row.getBoundingClientRect().left + 100;
  send('pointerdown', grip, left + 2, top + 2);
  send('pointermove', grip, left + 2, top + 20);
  expect(document.querySelector(PREVIEW), 'the row is held').not.toBeNull();
  const over = () => document.elementFromPoint(x, y)!;
  send('pointermove', over(), x, y);
  return { release: () => send('pointerup', over(), x, y) };
};

describe('a row held at the edge of the page', () => {
  test('scrolls the table down, and drops where the pointer is', async () => {
    const [first] = rowIds();
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    rows()[0]!.scrollIntoView({ block: 'center' });
    const before = scroller.scrollTop;
    const y = view().bottom - 10;
    const lastSeen = rows().filter(r => r.getBoundingClientRect().top < y);

    const { release } = hold(rows()[0]!, y);
    await wait(600);
    expect(scroller.scrollTop).toBeGreaterThan(before + 60);
    const under = rows().find(r => r.getBoundingClientRect().bottom > y)!;
    const target = under.dataset.rowId!;
    release();
    await wait(100);

    const moved = rowIds();
    expect(moved.indexOf(first!)).toBeGreaterThan(lastSeen.length);
    expect(
      Math.abs(moved.indexOf(first!) - moved.indexOf(target))
    ).toBeLessThanOrEqual(2);
  });

  test('scrolls it up', async () => {
    rows()[ROWS / 2]!.scrollIntoView({ block: 'center' });
    const before = scroller.scrollTop;
    const { release } = hold(rows()[ROWS / 2]!, view().top + 10);
    await wait(400);
    expect(scroller.scrollTop).toBeLessThan(before - 40);
    release();
  });

  test('away from the edges, and once dropped, nothing scrolls', async () => {
    rows()[ROWS / 2]!.scrollIntoView({ block: 'center' });
    const before = scroller.scrollTop;
    const { top, bottom } = view();
    const middle = hold(rows()[ROWS / 2]!, (top + bottom) / 2 - 60);
    await wait(300);
    expect(scroller.scrollTop).toBe(before);
    middle.release();
    await wait(100);

    const edge = hold(rows()[ROWS / 2]!, bottom - 10);
    await wait(200);
    edge.release();
    await wait(50);
    const dropped = scroller.scrollTop;
    await wait(300);
    expect(scroller.scrollTop).toBe(dropped);
    expect(document.querySelector('[data-is-drop-preview]')).toBeNull();
  });
});
