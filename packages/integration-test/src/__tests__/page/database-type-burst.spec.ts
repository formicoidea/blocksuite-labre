/**
 * **A burst typed on a selected database cell keeps every key** (#762).
 *
 * A printable key on a selected (not editing) table cell enters the edit
 * mode (`handleCharStartEdit`), and the cell's editor takes the focus a
 * frame later. Before #762 the first key was written on its own and the keys
 * pressed before that frame reached no editor: a burst with no delay
 * (a text expander, dictation, a barcode scanner, Playwright's
 * `keyboard.type`) left "A", "Aa" or "Aha" for "Alpha". The keys now wait in
 * the cell container's draft, which the editor takes as it opens. The unit
 * spec (`table-typing-burst.unit.spec.ts`, database engine) drives the
 * controllers deterministically; this one types with the real keyboard, no
 * delay, on a real `affine:database` block, into the inline title (its
 * inline editor) and a number cell (an input), a few rows each.
 *
 * What it would have caught: a key of the burst lost, or the value left at
 * its first letter.
 */
import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import type { EditorHost } from '@labre/std';
import { Text } from '@labre/store';
import { userEvent } from '@vitest/browser/context';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { setupEditor } from '../utils/setup.js';

const PATIENCE_MS = 5000;
const SETTLE_FRAMES = 4;
const ROWS = 3;
const TITLE = 'Alpha';
const DIGITS = '12345';

const until = <T>(check: () => T) =>
  vi.waitFor(check, { timeout: PATIENCE_MS });

const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

const settle = () =>
  Array.from({ length: SETTLE_FRAMES }).reduce<Promise<void>>(
    async previous => {
      await previous;
      await frame();
    },
    Promise.resolve()
  );

let cleanup: (() => void) | undefined;

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

function viewSelection() {
  const host = window.editor.host as EditorHost;
  const held = host.std.selection.value.find(
    selection => selection.type === 'database'
  ) as
    | { viewSelection?: { selectionType?: string; isEditing?: boolean } }
    | undefined;
  return held?.viewSelection;
}

async function database() {
  cleanup = await setupEditor('page');
  const store = window.doc;
  const noteId = store.addBlock('affine:note', {}, store.root!.id);
  const databaseId = store.addBlock(
    'affine:database',
    { title: new Text('Burst') },
    noteId
  );
  const model = store.getModelById(databaseId) as DatabaseBlockModel;
  const source = new DatabaseBlockDataSource(model);
  source.viewManager.viewAdd('table');
  const titleId = source.properties$.value.find(
    propertyId => source.propertyTypeGet(propertyId) === 'title'
  )!;
  const numberId = source.propertyAdd('end', { type: 'number' })!;
  const rowIds = Array.from({ length: ROWS }, () => source.rowAdd('end'));
  return { store, model, source, titleId, numberId, rowIds };
}

/** Selects the cell without editing it, the focus on the table. */
async function select(rowId: string, columnId: string) {
  const cell = await until(() => {
    const element = window.editor.host!.querySelector<HTMLElement>(
      `dv-table-view-cell-container[data-row-id="${rowId}"][data-column-id="${columnId}"]`
    );
    expect(element, 'the cell, drawn').toBeTruthy();
    return element!;
  });
  await userEvent.click(cell);
  await until(() => expect(viewSelection()?.selectionType).toBe('area'));
  if (viewSelection()?.isEditing) await userEvent.keyboard('{Escape}');
  await until(() => expect(viewSelection()?.isEditing).toBe(false));
  await settle();
}

/** Types the burst, then leaves the editor so every editor commits. */
async function burst(text: string) {
  await userEvent.keyboard(text);
  await settle();
  await userEvent.keyboard('{Escape}');
  await until(() => expect(viewSelection()?.isEditing).toBe(false));
  await settle();
}

/** One row after the other: each burst needs the table to itself. */
const eachRow = (rowIds: string[], run: (rowId: string) => Promise<void>) =>
  rowIds.reduce<Promise<void>>(async (previous, rowId) => {
    await previous;
    await run(rowId);
  }, Promise.resolve());

describe('a burst typed on a selected database cell (#762)', () => {
  test('the inline title keeps every key', async () => {
    const { store, titleId, rowIds } = await database();
    await eachRow(rowIds, async rowId => {
      await select(rowId, titleId);
      await burst(TITLE);
      await until(() =>
        expect(store.getBlock(rowId)?.model.text?.toString()).toBe(TITLE)
      );
    });
  });

  test('a number cell keeps every digit', async () => {
    const { model, numberId, rowIds } = await database();
    await eachRow(rowIds, async rowId => {
      await select(rowId, numberId);
      await burst(DIGITS);
      await until(() =>
        expect(model.props.cells[rowId]?.[numberId]?.value).toBe(Number(DIGITS))
      );
    });
  });
});
