/**
 * labre#1321: on a phone, a base row's title cell entered editing on a tap
 * but its editor never took the focus, and what was typed next was lost.
 * The "+" of the toolbar puts the new row's title in editing; once its
 * editor lost the focus (Escape, a tap elsewhere, the keyboard dismissed)
 * the cell stayed in editing with no focus inside. A tap on it did nothing:
 * the cell only acted on a tap while not editing, and the tap, at the
 * middle of the frozen title, fell in the room the cell reserves for its
 * "Open" chip, which is hidden while editing, not in the editor.
 *
 * What it would have caught:
 * - a tap on a title cell already in editing that leaves its editor
 *   without the focus (`data-editing="true"`, the focus outside the cell);
 * - an editing title whose editor stops short of the hidden chip's room
 *   (about 70px of a 171px title on a 390px phone).
 *
 * The phone table is mounted as in `data-view-mobile-frozen-title.spec.ts`
 * (why: its header), in the 342px a 390px phone page leaves a base.
 */
import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { Text } from '@labre/store';
import { signal } from '@preact/signals-core';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

/** A 390px phone page less its 24px gutters. */
const TABLE_WIDTH = 342;
const SETTLE_MS = 150;
/** Subpixel rounding between two boxes laid out on the same edge. */
const EPSILON = 1;
/** The middle of a box, where a tap lands. */
const MIDDLE = 0.5;
/** The cell's own inner padding around its editor, far below a chip's room. */
const CELL_INSET = 16;
const TITLE_CELL = 'mobile-table-row mobile-table-cell[data-column-index="0"]';

let teardown: (() => void) | undefined;

afterEach(() => {
  teardown?.();
  teardown = undefined;
});

async function mountPhoneTable() {
  const cleanup = await setupEditor('page');
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const hostId = doc.addBlock(
    'affine:database',
    { title: new Text('Base') },
    noteId
  );
  const source = new DatabaseBlockDataSource(
    doc.getModelById(hostId) as DatabaseBlockModel
  );
  const viewId = source.viewManager.viewAdd('table');
  source.propertyAdd('end', { type: 'rich-text', name: 'Notes' });
  source.rowAdd('end');
  const view = source.viewManager.viewGet(viewId);
  const mobileLogic = view?.meta.renderer.mobileLogic;
  if (!view || !mobileLogic) throw new Error('no phone logic for the table');

  const selection$ = signal<unknown>(undefined);
  const root = {
    config: { headerWidget: undefined, virtualPadding$: signal(0) },
    selection$,
    setSelection: (selection: unknown) => {
      selection$.value = selection;
    },
    openDetailPanel: () => {},
  };
  const LogicClass = mobileLogic(view) as unknown as new (
    root: unknown,
    view: unknown
  ) => { addRow: (position: 'start' | 'end') => string | undefined };
  const ui = document.createElement(
    'mobile-data-view-table-ui'
  ) as HTMLElement & {
    logic: unknown;
  };
  const logic = new LogicClass(root, view);
  ui.logic = logic;

  const base = document.createElement('div');
  base.style.width = `${TABLE_WIDTH}px`;
  base.append(ui);
  document.querySelector('editor-host')!.append(base);
  teardown = () => {
    base.remove();
    source.dispose();
    cleanup();
  };
  await wait(SETTLE_MS);
  return { logic };
}

const titleCell = () => document.querySelector<HTMLElement>(TITLE_CELL)!;
const focusInTitle = () => titleCell().contains(document.activeElement);

/** A finger on the middle of the title cell, as Playwright's tap does. */
async function tapTitle() {
  await pointerMoveTo(TITLE_CELL, MIDDLE, MIDDLE, 1);
  await pointerDown();
  await pointerUp();
}

describe('labre#1321 the title cell on a phone', () => {
  test('a tap gives the focus back to a title left editing', async () => {
    const { logic } = await mountPhoneTable();
    // The toolbar's "+": the new row's title enters editing.
    logic.addRow('start');
    await vi.waitFor(() => {
      expect(titleCell().dataset['editing']).toBe('true');
      expect(focusInTitle()).toBe(true);
    });
    // Escape, a tap elsewhere or the keyboard dismissed: the focus leaves.
    (document.activeElement as HTMLElement).blur();
    expect(focusInTitle()).toBe(false);
    expect(titleCell().dataset['editing']).toBe('true');

    // A tap on the cell outside its editor (its padding, the chip room
    // before it was given back): the click reaches the cell itself.
    titleCell().click();
    await vi.waitFor(() => expect(focusInTitle()).toBe(true));
  });

  test('an editing title gives its editor the hidden chip room', async () => {
    await mountPhoneTable();
    await tapTitle();
    await vi.waitFor(() => {
      expect(titleCell().dataset['editing']).toBe('true');
      expect(focusInTitle()).toBe(true);
    });
    const cell = titleCell().getBoundingClientRect();
    const editor = titleCell()
      .querySelector('rich-text')!
      .getBoundingClientRect();
    expect(editor.right).toBeGreaterThanOrEqual(
      cell.right - CELL_INSET - EPSILON
    );
  });
});
