import { nanoid, StoreIdentifier } from '@labre/store';
import { cssVarV2 } from '@toeverything/theme/v2';

import {
  BOARD_PROPERTY_DONE,
  BOARD_PROPERTY_IN_PROGRESS,
  BOARD_PROPERTY_NAME,
  BOARD_PROPERTY_TO_DO,
} from '../../translations.js';
import type { DataSource } from '../data-source/base.js';
import { defaultGroupBy } from '../group-by/default.js';
import { getGroupByService } from '../group-by/matcher.js';
import { t } from '../logical/type-presets.js';
import type { Wording } from '../utils/wording.js';
import type { DataViewDataType } from '../view/data-view.js';

const OPTIONS = [
  ['todo', BOARD_PROPERTY_TO_DO, cssVarV2('chip/label/grey')],
  ['doing', BOARD_PROPERTY_IN_PROGRESS, cssVarV2('chip/label/blue')],
  ['done', BOARD_PROPERTY_DONE, cssVarV2('chip/label/green')],
] as const;

/**
 * How well a board groups by a property: a tag first, text last (0), and
 * `undefined` for one that groups nothing.
 */
export function boardGroupingWeight(
  dataSource: DataSource,
  propertyId: string
): number | undefined {
  const type = dataSource.propertyDataTypeGet(propertyId);
  if (!type || !getGroupByService(dataSource)?.matcher.match(type)) return;
  if (t.string.is(type) || t.richText.is(type)) return 0;
  if (t.tag.is(type)) return 3;
  return t.array.is(type) ? 2 : 1;
}

function lacksBoardProperty(dataSource: DataSource): boolean {
  if (dataSource.readonly$.peek() || dataSource.propertiesLocked$?.peek()) {
    return false;
  }
  const properties = dataSource.properties$.peek();
  // A source that is not loaded looks empty: a loaded one has its title.
  return (
    !dataSource.sourceMissing$?.peek() &&
    properties.length > 0 &&
    !properties.some(id => boardGroupingWeight(dataSource, id))
  );
}

/**
 * The property a new board groups by, where the current view's source offers
 * nothing but text (ADR 0035, amendment of 2026-12-25): a "Status" select
 * with three options, in the author's words, no row filled in. Returns the
 * grouping to write in the view; `undefined` where the source has one already,
 * or takes none (read-only, locked, not loaded, refused).
 *
 * It WRITES: called by the gesture that makes a board, never by a reading. The
 * grouping is returned rather than read again, since inside a transaction
 * `properties$` does not list the property yet.
 */
export function createBoardProperty(
  dataSource: DataSource,
  wording: Wording
): Partial<DataViewDataType> | undefined {
  if (!lacksBoardProperty(dataSource)) return;
  const id = dataSource.propertyAdd('end', {
    type: 'select',
    name: wording(BOARD_PROPERTY_NAME),
  });
  const meta = dataSource.propertyMetaGet('select');
  if (!id || !meta) return;
  const options = OPTIONS.map(([group, value, color]) => ({
    group,
    id: nanoid(),
    value: wording(value),
    color,
  }));
  const data = { ...dataSource.propertyDataGet(id), options };
  dataSource.propertyDataSet(id, data);
  const groupBy = defaultGroupBy(dataSource, meta, id, data);
  return { groupBy, groupProperties: [] } as Partial<DataViewDataType>;
}

/**
 * `add`, which gives a view of preset `type` (a new one, or one whose layout
 * changes) on the current source, with the property a board needs: one undo
 * step where both are in this document.
 */
export function addViewWithBoardProperty(
  dataSource: DataSource,
  type: string,
  wording: Wording,
  add: () => string
): string {
  const store = dataSource.serviceGet(StoreIdentifier);
  if (type !== 'kanban' || !store || !lacksBoardProperty(dataSource)) {
    return add();
  }
  let id: string | undefined;
  store.transact(() => {
    const grouping = createBoardProperty(dataSource, wording);
    id = add();
    if (grouping) dataSource.viewDataUpdate(id, () => grouping);
  });
  // A transaction swallows what is thrown in it: `add` says it again.
  return id ?? add();
}
