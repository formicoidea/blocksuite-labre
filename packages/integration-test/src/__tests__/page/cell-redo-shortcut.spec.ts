import {
  addProperty,
  databaseBlockProperties,
  DatabaseBlockDataSource,
} from '@labre/affine/blocks/database';
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { IS_LINUX, IS_WINDOWS } from '@labre/global/env';
import { Text } from '@labre/store';
import { userEvent } from 'vitest/browser';
import { afterEach, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **Ctrl+Y redoes in a cell, on Windows and Linux.**
 *
 * A table or database cell keeps an undo history of its own text, driven by
 * its own keydown handler, which knew Ctrl+Z and Ctrl+Shift+Z only. Ctrl+Y
 * went to the document, whose history holds none of the cell's typing: nothing
 * came back. On the canvas the same keys are « Apply last style », which must
 * not run from inside a cell.
 */
const RENDER_MS = 150;
/** Longer than Yjs' capture window: typing is a step of its own. */
const STEP_MS = 550;

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

const onRedoKeyPlatform = IS_WINDOWS || IS_LINUX;

const caretIn = (element: Element) =>
  element.contains(document.getSelection()?.anchorNode ?? null);

/** Types, undoes, redoes with Ctrl+Y; `text` reads the stored value. */
async function typeUndoRedo(text: () => string) {
  const before = text();
  await wait(STEP_MS);
  await userEvent.keyboard('new');
  await wait(50);
  const typed = text();
  expect(typed).toContain('new');
  await userEvent.keyboard('{Control>}z{/Control}');
  await wait(50);
  expect(text(), 'undone').toBe(before);

  // A Mac's Ctrl+Y is not a redo; nor is the Windows key's.
  await userEvent.keyboard('{Meta>}y{/Meta}');
  await wait(50);
  expect(text()).toBe(before);

  await userEvent.keyboard('{Control>}y{/Control}');
  await wait(50);
  expect(text(), 'redone').toBe(typed);
  // Once, not once here and once by the browser.
  await userEvent.keyboard('{Control>}y{/Control}');
  await wait(50);
  expect(text()).toBe(typed);
}

function addTable(noteId: string) {
  return doc.addBlock(
    'affine:table',
    {
      rows: { r0: { rowId: 'r0', order: 'a0' } },
      columns: { c0: { columnId: 'c0', order: 'a0' } },
      cells: { 'r0:c0': { text: new Text('cell') } },
    },
    noteId
  );
}

const tableText = (id: string) => () =>
  (
    doc.getModelById(id)!.props as unknown as {
      cells: Record<string, { text: Text }>;
    }
  ).cells['r0:c0']!.text.toString();

test.runIf(onRedoKeyPlatform)('a table cell on the page', async () => {
  cleanup = await setupEditor('page');
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const id = addTable(noteId);
  await wait(RENDER_MS);
  const cell = document.querySelector<HTMLElement>('affine-table-cell')!;
  await userEvent.click(cell);
  await wait(RENDER_MS);
  expect(caretIn(cell)).toBe(true);
  await typeUndoRedo(tableText(id));
});

test.runIf(onRedoKeyPlatform)('a table cell on the canvas', async () => {
  cleanup = await setupEditor('edgeless');
  const edgeless: EdgelessRootBlockComponent = getDocRootBlock(
    doc,
    editor,
    'edgeless'
  );
  const noteId = doc.addBlock(
    'affine:note',
    { xywh: '[-200,-100,498,200]' },
    doc.root!.id
  );
  const id = addTable(noteId);
  edgeless.gfx.viewport.setViewport(1, [0, 0]);
  const note = doc.getModelById(noteId)!;
  const other = edgeless.gfx.surface!.addElement({
    type: 'shape',
    shapeType: 'rect',
    xywh: '[1000,0,100,100]',
  });
  // Something for « Apply last style » to repaint, was it to run.
  edgeless.service.crud.updateElement(noteId, { background: '#ff0000' });
  edgeless.service.crud.updateElement(other, { fillColor: '#00ff00' });
  await wait(RENDER_MS);
  edgeless.gfx.selection.set({ elements: [noteId], editing: true });
  await wait(RENDER_MS);
  const cell = document.querySelector<HTMLElement>('affine-table-cell')!;
  await userEvent.click(cell);
  await wait(RENDER_MS);
  expect(caretIn(cell)).toBe(true);
  const stored = () => JSON.stringify(note.yBlock.get('prop:background'));
  const background = stored();
  await typeUndoRedo(tableText(id));
  expect(stored()).toBe(background);
});

async function mountDatabase() {
  cleanup = await setupEditor('page');
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const databaseId = doc.addBlock(
    'affine:database',
    { columns: [], title: new Text('Plan') },
    noteId
  );
  const model = doc.getModelById(databaseId) as DatabaseBlockModel;
  addProperty(
    model,
    'end',
    databaseBlockProperties.richTextColumnConfig.create('Notes')
  );
  const rowId = doc.addBlock(
    'affine:paragraph',
    { text: new Text('Alpha') },
    databaseId
  );
  const source = new DatabaseBlockDataSource(model);
  source.viewManager.viewAdd('table');
  await wait(300);
  return { model, source, rowId };
}

async function edit(tag: string) {
  const cell = document.querySelector<HTMLElement>(tag)!;
  await userEvent.click(cell);
  await wait(RENDER_MS);
  if (!document.querySelector(tag)?.contains(document.activeElement)) {
    await userEvent.keyboard('{Enter}');
    await wait(RENDER_MS);
  }
}

test.runIf(onRedoKeyPlatform)('a database title cell', async () => {
  const { rowId } = await mountDatabase();
  await edit('data-view-header-area-text');
  await typeUndoRedo(() => doc.getModelById(rowId)!.text!.toString());
});

test.runIf(onRedoKeyPlatform)('a database rich text cell', async () => {
  const { model, source, rowId } = await mountDatabase();
  const column = model.props.columns.find(each => each.name === 'Notes')!;
  source.cellValueChange(rowId, column.id, new Text('note').yText);
  await wait(RENDER_MS);
  await edit('affine-database-rich-text-cell');
  await typeUndoRedo(() => String(source.cellValueGet(rowId, column.id) ?? ''));
});

test.runIf(onRedoKeyPlatform)('a database number cell', async () => {
  const { model } = await mountDatabase();
  addProperty(
    model,
    'end',
    databaseBlockProperties.numberColumnConfig.create('Count')
  );
  await wait(RENDER_MS);
  await edit('affine-database-number-cell');
  const input = () =>
    document.querySelector<HTMLInputElement>(
      'affine-database-number-cell input'
    )!.value;
  await userEvent.keyboard('42');
  await userEvent.keyboard('{Control>}z{/Control}');
  await wait(50);
  expect(input(), 'undone').toBe('');
  await userEvent.keyboard('{Control>}y{/Control}');
  await wait(50);
  expect(input(), 'redone').toBe('42');
});
