/**
 * Issue #764 (upstream toeverything/AFFiNE#15908, commit 5a38993): Tab and
 * Shift+Tab move the caret between table cells. The cell used to swallow Tab
 * with `preventDefault` and nothing else, so the caret stayed where it was.
 *
 * Real keyboard on a 2×2 table: Tab walks the cells in reading order, across
 * the row break, Shift+Tab walks back, and both stop at the last and first
 * cell instead of wrapping. Every cell listens on the same event source, so
 * the cell a Tab focuses sees that same keydown: without the
 * `defaultPrevented` guard one Tab would jump two cells. The table selection
 * follows the caret, and Tab never indents the table under the paragraph
 * above it.
 */
import type { TableSelectionData } from '@labre/affine/blocks/table';
import { Text } from '@labre/store';
import { userEvent } from '@vitest/browser/context';
import { beforeEach, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { addNote } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

// The block component is not exported by the table package: the spec only
// needs the controller it hangs off.
type TableHost = HTMLElement & {
  selectionController: {
    getSelected(): TableSelectionData | undefined;
  };
};

const ROW_IDS = ['r0', 'r1'];
const COLUMN_IDS = ['c0', 'c1'];
// cells in reading order: the second row starts at ROW_BREAK
const [FIRST, SECOND, ROW_BREAK, LAST] = Array.from(
  { length: ROW_IDS.length * COLUMN_IDS.length },
  (_, index) => index
);
const RENDER_MS = 100;

let noteId!: string;
let tableId!: string;

beforeEach(async () => {
  const cleanup = await setupEditor('page');
  noteId = addNote(doc);
  doc.addBlock('affine:paragraph', { text: new Text('above') }, noteId);
  tableId = doc.addBlock(
    'affine:table',
    {
      rows: Object.fromEntries(
        ROW_IDS.map((rowId, index) => [rowId, { rowId, order: `a${index}` }])
      ),
      columns: Object.fromEntries(
        COLUMN_IDS.map((columnId, index) => [
          columnId,
          { columnId, order: `a${index}` },
        ])
      ),
      cells: Object.fromEntries(
        ROW_IDS.flatMap(rowId =>
          COLUMN_IDS.map(columnId => [
            `${rowId}:${columnId}`,
            { text: new Text(`${rowId}${columnId}`) },
          ])
        )
      ),
    },
    noteId
  );
  await wait(RENDER_MS);
  return cleanup;
});

const table = () => editor.host!.view.getBlock(tableId) as unknown as TableHost;

const cells = () =>
  Array.from(table().querySelectorAll<HTMLElement>('affine-table-cell'));

/** Index, in reading order, of the cell holding the caret. */
const caretCell = () => {
  const anchor = document.getSelection()?.anchorNode;
  const element = anchor instanceof Element ? anchor : anchor?.parentElement;
  const cell = element?.closest<HTMLElement>('affine-table-cell');
  return cell ? cells().indexOf(cell) : -1;
};

const areaOf = (index: number): TableSelectionData => {
  const row = Math.floor(index / COLUMN_IDS.length);
  const column = index % COLUMN_IDS.length;
  return {
    type: 'area',
    rowStartIndex: row,
    rowEndIndex: row,
    columnStartIndex: column,
    columnEndIndex: column,
  };
};

const press = async (key: string, expected: number) => {
  await userEvent.keyboard(key);
  await wait();
  expect(caretCell()).toBe(expected);
  expect(table().selectionController.getSelected()).toEqual(areaOf(expected));
};

test('Tab and Shift+Tab move the caret between table cells', async () => {
  await userEvent.click(cells()[FIRST]!.querySelector('rich-text')!);
  await wait();
  expect(caretCell()).toBe(FIRST);

  await press('{Tab}', SECOND);
  await press('{Tab}', ROW_BREAK);
  await press('{Tab}', LAST);
  await press('{Tab}', LAST);

  await press('{Shift>}{Tab}{/Shift}', ROW_BREAK);
  await press('{Shift>}{Tab}{/Shift}', SECOND);
  await press('{Shift>}{Tab}{/Shift}', FIRST);
  await press('{Shift>}{Tab}{/Shift}', FIRST);

  expect(doc.getBlock(tableId)?.model.parent?.id).toBe(noteId);
});
