/**
 * GUARD — a hosted data source may keep its rows: writable, not deletable
 * (issue #763, ADR 0035 amendment of 2026-12-09).
 *
 * The Labre shell's `BaseDataSource` extends `HostedDataSourceBase` and
 * overrides `rowsDeleteLocked$` for a workspace guest, who edits a base's
 * rows and adds some but never puts one in the trash. The library refuses
 * the deletion at the view layer (`SingleViewBase.rowsDelete`, `Row.delete`),
 * the path every menu, key and cut takes to `rowDelete`.
 *
 * What it would have caught:
 * - an override on a hosted source not reaching the view's
 *   `rowsDeleteLocked$`, or not followed when the host flips it;
 * - a source that sets nothing reading as locked (every existing host);
 * - a locked source still losing a row through the view or a `Row`;
 * - the lock spilling over what stays allowed: adding a row, editing a cell.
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
import { type ReadonlySignal, signal } from '@preact/signals-core';
import { describe, expect, test } from 'vitest';

import { DatabaseBlockDataSource } from '../data-source.js';

function model(): DatabaseBlockModel {
  const collection = new TestWorkspace({ id: 'rows-delete-locked' });
  collection.meta.initialize();
  const doc = collection.createDoc('doc0');
  doc.load();
  const store = doc.getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      ParagraphBlockSchemaExtension,
      DatabaseBlockSchemaExtension,
      FeatureFlagService,
    ],
  });
  const rootId = store.addBlock('affine:page', { title: new Text('page') });
  const noteId = store.addBlock('affine:note', {}, rootId);
  const databaseId = store.addBlock(
    'affine:database',
    { title: new Text('Plan') },
    noteId
  );
  return store.getModelById(databaseId) as DatabaseBlockModel;
}

/** What a host does: override the capability with its own signal. */
class GuestDataSource extends DatabaseBlockDataSource {
  readonly guest = signal(true);

  override readonly rowsDeleteLocked$: ReadonlySignal<boolean> = this.guest;
}

function setup<T extends DatabaseBlockDataSource>(ds: T) {
  const viewId = ds.viewManager.viewAdd('table');
  ds.viewManager.setCurrentView(viewId);
  const propertyId = ds.propertyAdd('end', { type: 'number', name: 'Score' })!;
  const rowId = ds.rowAdd('end');
  const view = ds.viewManager.viewGet(viewId)!;
  return { ds, view, propertyId, rowId };
}

describe('a hosted source that keeps its rows', () => {
  test('a source that sets nothing lets rows be deleted', () => {
    const { ds, view, rowId } = setup(new DatabaseBlockDataSource(model()));
    expect(ds.rowsDeleteLocked$.value).toBe(false);
    expect(view.rowsDeleteLocked$.value).toBe(false);
    view.rowsDelete([rowId]);
    expect(ds.rows$.value).not.toContain(rowId);
  });

  test('the override reaches the view, which deletes nothing', () => {
    const { ds, view, rowId } = setup(new GuestDataSource(model()));
    expect(view.rowsDeleteLocked$.value).toBe(true);

    view.rowsDelete([rowId]);
    view.rowGetOrCreate(rowId).delete();
    expect(ds.rows$.value).toContain(rowId);
  });

  test('adding a row and editing a cell stay allowed', () => {
    const { ds, view, propertyId, rowId } = setup(new GuestDataSource(model()));
    const added = view.rowAdd('end');
    expect(added).toBeTruthy();
    expect(ds.rows$.value).toContain(added);

    const score = 7;
    view.cellGetOrCreate(rowId, propertyId).valueSet(score);
    expect(ds.cellValueGet(rowId, propertyId)).toBe(score);
  });

  test('the view follows the host flipping its signal', () => {
    const { ds, view, rowId } = setup(new GuestDataSource(model()));
    ds.guest.value = false;
    expect(view.rowsDeleteLocked$.value).toBe(false);
    view.rowsDelete([rowId]);
    expect(ds.rows$.value).not.toContain(rowId);
  });
});
