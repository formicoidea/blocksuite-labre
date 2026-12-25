import type { HostedDataSourceBase } from '@labre/affine-database-block';
import {
  type AddViewMenuContext,
  addViewWithBoardProperty,
  type DataViewDataType,
  wordingOf,
} from '@labre/affine-database-engine';

import { regroupBoard } from '../view-transfer/import-view.js';

/**
 * Adds a view of preset `type` that reads `sourceId`, selects it and returns
 * its id (ADR 0035 §7, §8, B11). `sourceId` `undefined` stores none, the
 * reading of every view stored before 0.49. `added` is what
 * `DatabaseViewAdded` reports: `new` when the gesture created the source.
 *
 * A preset's default data is derived from the CURRENT view's source (the data
 * layer follows the current view, ADR 0035 amendment "B1, B2 and B15 as
 * built"): a board groups by one of its select properties. So the view is
 * added as the bar adds one, its `sourceId` is then written, which makes its
 * own source current, and when that is another schema the default data is
 * derived again from it. All three writes are one gesture: the add captures
 * the undo step, the two updates land in it.
 *
 * `databaseId` names the database of a source of ANOTHER database than the
 * block's (ADR 0035 amendment of 2026-10-30), written with `sourceId`;
 * absent, the view reads the block's database and stores no such key.
 */
export function addViewOnSource(
  context: AddViewMenuContext,
  dataSource: HostedDataSourceBase,
  type: string,
  sourceId: string | undefined,
  added: 'existing' | 'new' = 'existing',
  databaseId?: string
): string {
  // Never an own `sourceId: undefined` key: absent is the stored reading.
  const source: { sourceId?: string; databaseId?: string } = {
    ...(sourceId === undefined ? {} : { sourceId }),
    ...(databaseId === undefined ? {} : { databaseId }),
  };
  const add = () => {
    const id = context.addView(type, added);
    if (sourceId !== undefined || databaseId !== undefined) {
      dataSource.viewDataUpdate<
        DataViewDataType & { sourceId?: string; databaseId?: string }
      >(id, () => source);
    }
    return id;
  };
  const wording = wordingOf(context.std);
  const schema = dataSource.sourceOf(sourceId, databaseId)?.schema;
  if (schema?.id === dataSource.schema$.peek()?.id) {
    return addViewWithBoardProperty(dataSource, type, wording, add);
  }
  const id = add();
  const layout = type === 'kanban' ? regroupBoard(dataSource, wording) : {};
  const meta = dataSource.viewMetaGet(layout.mode ?? type);
  dataSource.viewDataUpdate<
    DataViewDataType & { sourceId?: string; databaseId?: string }
  >(id, () => ({
    // A table in place of the board leaves the grouping by the source the
    // view was added on.
    ...(layout.mode && { groupBy: undefined, groupProperties: undefined }),
    ...meta.model.defaultData(context.viewManager),
    ...layout,
    ...source,
  }));
  return id;
}
