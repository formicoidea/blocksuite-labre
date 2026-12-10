/**
 * The date property's mode (ADR 0061) on a real database block: an optional
 * `mode` in the column's `data`, absent for none.
 *
 * What it would have caught:
 * - a table that never chose a mode written to when it is opened, read or
 *   drawn (the stored format is forever; an older document must stay
 *   byte-identical);
 * - a mode not stored in the column, or not shared by every view;
 * - "None" leaving `mode: undefined` in the column instead of the `{}` it had;
 * - a mode set or cleared in more than one undo step.
 */
import {
  DatabaseBlockSchemaExtension,
  type DatabaseBlockModel,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import { FeatureFlagService } from '@labre/affine-shared/services';
import { Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { DatabaseBlockDataSource } from '../data-source.js';

const DUE = +new Date('2020-01-01T00:00:00');

function databaseWithDate() {
  const workspace = new TestWorkspace({ id: 'date-mode-round-trip' });
  workspace.meta.initialize();
  const store = workspace.createDoc('doc0').getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      ParagraphBlockSchemaExtension,
      DatabaseBlockSchemaExtension,
      FeatureFlagService,
    ],
  });
  let databaseId = '';
  let rowId = '';
  store.load(() => {
    const rootId = store.addBlock('affine:page', { title: new Text('page') });
    const noteId = store.addBlock('affine:note', {}, rootId);
    databaseId = store.addBlock(
      'affine:database',
      {
        title: new Text('Plan'),
        columns: [{ id: 'due', type: 'date', name: 'Due', data: {} }] as never,
        views: [
          {
            id: 'v1',
            name: 'Table',
            mode: 'table',
            columns: [],
            filter: { type: 'group', op: 'and', conditions: [] },
            header: { titleColumn: 'title', iconColumn: 'type' },
          },
        ] as never,
      },
      noteId
    );
    rowId = store.addBlock(
      'affine:paragraph',
      { text: new Text('row') },
      databaseId
    );
  });
  const model = store.getModelById(databaseId) as DatabaseBlockModel;
  store.transact(() => {
    model.props.cells = { [rowId]: { due: { columnId: 'due', value: DUE } } };
  });
  store.resetHistory();
  return { store, model, rowId };
}

const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

const columnData = (model: DatabaseBlockModel) =>
  model.props.columns.find(column => column.id === 'due')!.data;

describe('the date property mode (ADR 0061)', () => {
  test('a table with no mode is never written to by being read', () => {
    const { store, model, rowId } = databaseWithDate();
    const doc = store.doc.spaceDoc;
    const before = Y.encodeStateAsUpdate(doc);
    const updates: Uint8Array[] = [];
    const record = (update: Uint8Array) => updates.push(update);
    doc.on('update', record);
    try {
      const source = new DatabaseBlockDataSource(model);
      const view = source.viewManager.viewGet('v1')!;
      const property = view.propertyGetOrCreate('due');
      expect(property.data$.value).toEqual({});
      expect(view.cellGetOrCreate(rowId, 'due').value$.value).toBe(DUE);
    } finally {
      doc.off('update', record);
    }
    expect(updates).toEqual([]);
    expect(Y.encodeStateAsUpdate(doc)).toEqual(before);
    expect(columnData(model)).toEqual({});
  });

  test('a mode is stored in the column, and None takes the key away, one undo step each', async () => {
    const { store, model } = databaseWithDate();
    const source = new DatabaseBlockDataSource(model);
    const property = source.viewManager
      .viewGet('v1')!
      .propertyGetOrCreate('due');

    property.dataUpdate(() => ({ mode: 'due' }));
    expect(columnData(model)).toEqual({ mode: 'due' });
    // The source closes an undo step on the next frame (`_runCapture`).
    await frame();

    property.dataUpdate(() => ({ mode: undefined }));
    expect(columnData(model)).toEqual({});
    expect(Object.keys(columnData(model))).toEqual([]);

    store.undo();
    expect(columnData(model)).toEqual({ mode: 'due' });
    store.undo();
    expect(columnData(model)).toEqual({});
    expect(store.canUndo).toBe(false);
  });
});
