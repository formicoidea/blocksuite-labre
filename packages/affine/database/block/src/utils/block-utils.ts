import { copyMiniAppRef } from '@labre/affine-model';
import type {
  CellDataType,
  ColumnDataType,
  ColumnUpdater,
  DatabaseBlockModel,
  ViewBasicDataType,
} from '@labre/affine-model';
import {
  arrayMove,
  insertPositionToIndex,
  type InsertToPosition,
} from '@labre/affine-shared/utils';
import type { BlockModel } from '@labre/store';

export function addProperty(
  model: DatabaseBlockModel,
  position: InsertToPosition,
  column: Omit<ColumnDataType, 'id'> & {
    id?: string;
  }
): string {
  const id = column.id ?? model.store.workspace.idGenerator();
  if (model.props.columns.some(v => v.id === id)) {
    return id;
  }
  model.store.transact(() => {
    const col: ColumnDataType = {
      ...column,
      id,
    };
    model.props.columns.splice(
      insertPositionToIndex(position, model.props.columns),
      0,
      col
    );
  });
  return id;
}

export function copyCellsByProperty(
  model: DatabaseBlockModel,
  fromId: ColumnDataType['id'],
  toId: ColumnDataType['id'],
  mapValue: (value: unknown) => unknown = value => value
) {
  model.store.transact(() => {
    Object.keys(model.props.cells).forEach(rowId => {
      const cell = model.props.cells[rowId]?.[fromId];
      if (cell && model.props.cells[rowId]) {
        model.props.cells[rowId][toId] = {
          ...cell,
          columnId: toId,
          value: mapValue(cell.value),
        };
      }
    });
  });
}

export function deleteColumn(
  model: DatabaseBlockModel,
  columnId: ColumnDataType['id']
) {
  const index = model.props.columns.findIndex(v => v.id === columnId);
  if (index < 0) return;

  model.store.transact(() => {
    model.props.columns.splice(index, 1);
  });
}

export function deleteRows(model: DatabaseBlockModel, rowIds: string[]) {
  model.store.transact(() => {
    for (const rowId of rowIds) {
      delete model.props.cells[rowId];
    }
  });
}

export function deleteView(model: DatabaseBlockModel, id: string) {
  model.store.captureSync();
  model.store.transact(() => {
    const index = model.props.views.findIndex(v => v.id === id);
    if (index < 0) return;
    const ref = model.props.views[index]?.miniAppRef;
    if (model.props.miniAppContents) model.props.views.splice(index, 1);
    else model.props.views = model.props.views.filter(v => v.id !== id);
    if (ref) model.releaseMiniApp(ref);
  });
}

export function duplicateView(model: DatabaseBlockModel, id: string): string {
  if (model.store.readonly) return id;
  const newId = model.store.workspace.idGenerator();
  model.store.captureSync();
  model.store.transact(() => {
    const index = model.props.views.findIndex(v => v.id === id);
    const view = model.props.views[index];
    if (view) {
      const copy = JSON.parse(JSON.stringify({ ...view, id: newId }));
      // Changing layout keeps the previous preset's data for a return trip.
      if (copy.miniAppRef) {
        copy.miniAppRef = copyMiniAppRef(copy.miniAppRef);
      }
      model.props.views.splice(index + 1, 0, copy);
    }
  });
  return newId;
}

export function getCell(
  model: DatabaseBlockModel,
  rowId: BlockModel['id'],
  columnId: ColumnDataType['id']
): CellDataType | null {
  if (columnId === 'title') {
    return {
      columnId: 'title',
      value: rowId,
    };
  }
  const yRow = model.props.cells$.value[rowId];
  const yCell = yRow?.[columnId] ?? null;
  if (!yCell) return null;

  return {
    columnId: yCell.columnId,
    value: yCell.value,
  };
}

export function getProperty(
  model: DatabaseBlockModel,
  id: ColumnDataType['id']
): ColumnDataType | undefined {
  return model.props.columns.find(v => v.id === id);
}

export function moveViewTo(
  model: DatabaseBlockModel,
  id: string,
  position: InsertToPosition
) {
  if (model.store.readonly) return;
  model.store.captureSync();
  model.store.transact(() => {
    const reordered = arrayMove(
      model.props.views,
      v => v.id === id,
      arr => insertPositionToIndex(position, arr)
    );
    if (!model.props.miniAppContents) {
      model.props.views = reordered;
      return;
    }
    const from = model.props.views.findIndex(view => view.id === id);
    const to = reordered.findIndex(view => view.id === id);
    if (from < 0 || to < 0 || from === to) return;
    const moved = JSON.parse(JSON.stringify(model.props.views[from]));
    model.props.views.splice(from, 1);
    model.props.views.splice(to, 0, moved);
  });
}

export function updateCell(
  model: DatabaseBlockModel,
  rowId: string,
  cell: CellDataType
) {
  model.store.transact(() => {
    const columnId = cell.columnId;
    if (
      rowId === '__proto__' ||
      rowId === 'constructor' ||
      rowId === 'prototype'
    ) {
      console.error('Invalid rowId');
      return;
    }
    if (
      columnId === '__proto__' ||
      columnId === 'constructor' ||
      columnId === 'prototype'
    ) {
      console.error('Invalid columnId');
      return;
    }
    if (!model.props.cells[rowId]) {
      model.props.cells[rowId] = Object.create(null);
    }
    if (model.props.cells[rowId]) {
      model.props.cells[rowId][columnId] = {
        columnId: columnId,
        value: cell.value,
      };
    }
  });
}

export function updateCells(
  model: DatabaseBlockModel,
  columnId: string,
  cells: Record<string, unknown>
) {
  model.store.transact(() => {
    Object.entries(cells).forEach(([rowId, value]) => {
      if (
        rowId === '__proto__' ||
        rowId === 'constructor' ||
        rowId === 'prototype'
      ) {
        throw new Error('Invalid rowId');
      }
      if (!model.props.cells[rowId]) {
        model.props.cells[rowId] = Object.create(null);
      }
      if (model.props.cells[rowId]) {
        model.props.cells[rowId][columnId] = {
          columnId,
          value,
        };
      }
    });
  });
}

export function updateProperty(
  model: DatabaseBlockModel,
  id: string,
  updater: ColumnUpdater,
  defaultValue?: Record<string, unknown>
) {
  const index = model.props.columns.findIndex(v => v.id === id);
  if (index == null) {
    return;
  }
  model.store.transact(() => {
    const column = model.props.columns[index];
    if (!column) {
      return;
    }
    const result = updater(column);
    model.props.columns[index] = { ...defaultValue, ...column, ...result };
  });
  return id;
}

export const updateView = <ViewData extends ViewBasicDataType>(
  model: DatabaseBlockModel,
  id: string,
  update: (data: ViewData) => Partial<ViewData>
) => {
  model.store.transact(() => {
    // Keep each view's Y.Map alive. Replacing the complete array could
    // resurrect a peer's stale ref while merging its content deletion.
    if (model.props.miniAppContents) {
      const view = model.props.views.find(v => v.id === id);
      if (view) Object.assign(view, update(view as ViewData));
      return;
    }
    const view = model.props.views.find(v => v.id === id);
    if (!view) return;
    const changes = update(view as ViewData);
    if (changes.mode === 'mini-app') {
      model.props.miniAppContents = {};
      Object.assign(view, changes);
      return;
    }
    model.props.views = model.props.views.map(v =>
      v.id === id ? { ...v, ...changes } : v
    );
  });
};
export const DATABASE_CONVERT_WHITE_LIST = ['affine:list', 'affine:paragraph'];
