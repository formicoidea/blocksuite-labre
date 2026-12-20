/**
 * #878: a data-view cell never set reaches the engine's `CellBase` as
 * `undefined`. `BlockQueryDataSource.cellValueGet` passes an absent cell
 * through on purpose ("an absent cell still reads as undefined",
 * `malformed-cell-default.unit.spec.ts`): reading a default there would let
 * `propertyTypeSet` write it on every row at a type change. The columns'
 * `rawValue.toString` and `jsonValue.isEmpty` only take their own shape, so
 * `stringValue$` (the view's search text, the table copy) threw on an unset
 * multi-select (`value.map`) or progress (`value.toString()`), and `isEmpty$`
 * (detail field, list chips) threw on an unset multi-select (`value.length`).
 *
 * What it would have caught:
 * - any column whose string or emptiness read throws on a cell never set;
 * - an unset cell reading as a string (it has none);
 * - the fix normalising by writing: the read leaves the row's cells absent
 *   and the Y.Doc sees no update.
 */
import {
  NoteBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import { CellBase } from '@labre/affine-database-engine';
import type { EditorHost } from '@labre/std';
import { TestWorkspace } from '@labre/store/test';
import { computed, signal } from '@preact/signals-core';
import { describe, expect, test } from 'vitest';

import { queryBlockAllColumnMap } from '../columns/index.js';
import { BlockQueryDataSource } from '../data-source.js';
import {
  type DataViewBlockModel,
  DataViewBlockSchemaExtension,
} from '../data-view-model.js';

// The column types a data-view resolves a meta for (`propertyMetaGet`).
const TYPES = Object.keys(queryBlockAllColumnMap);

function unsetDataView() {
  const workspace = new TestWorkspace({ id: 'data-view-unset-cell' });
  workspace.meta.initialize();
  const store = workspace.createDoc('doc0').getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      DataViewBlockSchemaExtension,
    ],
  });
  let id = '';
  store.load(() => {
    const root = store.addBlock('affine:page', {});
    const note = store.addBlock('affine:note', {}, root);
    id = store.addBlock(
      'affine:data-view',
      {
        columns: TYPES.map(type => ({
          id: type,
          type,
          name: type,
          data: queryBlockAllColumnMap[type].config.propertyData.default(),
        })),
        // The row exists, none of its cells was ever set.
        cells: { row: {} },
      },
      note
    );
  });
  const model = store.getModelById(id) as DataViewBlockModel;
  // The constructor reads nothing of the host but its store.
  const host = { store } as unknown as EditorHost;
  const source = new BlockQueryDataSource(host, model, { type: 'todo' });
  return { store, model, source };
}

// The engine's own cell over the data-view source: only the view lookups are
// stubbed (the source never got a `viewManager`, see data-source.ts).
function cellOf(source: BlockQueryDataSource, propertyId: string) {
  const property = {
    readonly$: signal(false),
    type$: computed(() => source.propertyTypeGet(propertyId)),
    meta$: computed(() =>
      source.propertyMetaGet(source.propertyTypeGet(propertyId))
    ),
    data$: computed(() => source.propertyDataGet(propertyId)),
  };
  const view = {
    manager: { dataSource: source },
    propertyGetOrCreate: () => property,
  };
  return new CellBase(view as never, propertyId, 'row');
}

describe('an unset data-view cell', () => {
  test.each(TYPES)('%s: has no string (search, copy)', type => {
    const { source } = unsetDataView();
    expect(source.cellValueGet('row', type)).toBeUndefined();

    expect(cellOf(source, type).stringValue$.value).toBeUndefined();
  });

  test.each(TYPES)('%s: isEmpty$ and jsonValue$ do not throw', type => {
    const { source } = unsetDataView();
    const cell = cellOf(source, type);

    expect(() => cell.isEmpty$.value).not.toThrow();
    expect(() => cell.jsonValue$.value).not.toThrow();
  });

  test('an unset multi-select is empty', () => {
    const { source } = unsetDataView();

    expect(cellOf(source, 'multi-select').isEmpty$.value).toBe(true);
  });

  test('reading every unset cell writes nothing', () => {
    const { store, model, source } = unsetDataView();
    const updates: Uint8Array[] = [];
    const record = (update: Uint8Array) => updates.push(update);
    store.doc.spaceDoc.on('update', record);
    try {
      TYPES.forEach(type => {
        const cell = cellOf(source, type);
        void cell.stringValue$.value;
        void cell.isEmpty$.value;
        void cell.jsonValue$.value;
      });
    } finally {
      store.doc.spaceDoc.off('update', record);
    }

    expect(updates).toEqual([]);
    expect(model.props.cells.row).toEqual({});
  });
});
