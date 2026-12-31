import { copyMiniAppRef, type ViewBasicDataType } from '@labre/affine-model';
import {
  EditorHostKey,
  HostedDataSourceBase,
  viewDatabaseId,
} from '@labre/affine-database-block';
import type {
  DataSourcePickerImportedView,
  DataSourcePickerImportRequest,
  DataSourcePickerProperty,
  DataSourcePickerService,
  DataSourcePickerViewTemplate,
} from '@labre/affine-shared/services';
import {
  createBoardProperty,
  type DataSource,
  type DataViewDataType,
  DataViewEventTraceKey,
  viewDefaultName,
  wordingOf,
} from '@labre/affine-database-engine';
import { nanoid } from '@labre/store';

import { remapView, viewTemplateData } from './remap-view.js';

/**
 * The view transfers of a database (ADR 0035 amendment of 2026-10-14; labre
 * PRD REQ-DB-2, DB-4, DB-10): "Import a view" copies a view of another
 * database, or a view template, into this one; "Save as template" hands the
 * current view to the host. The host draws the choice and the
 * correspondence (the picker's `importView`, `saveViewTemplate`), the library
 * reads and writes the views: the copy is a new view of this database, on
 * the current view's source, never a link.
 */

/** A property's select options as a correspondence reads them; none when it has no list. */
export function propertyOptions(
  options: unknown
): Pick<DataSourcePickerProperty, 'options'> {
  if (!Array.isArray(options)) return {};
  return {
    options: options.flatMap(option =>
      typeof option?.id === 'string'
        ? [{ id: option.id, value: String(option.value ?? '') }]
        : []
    ),
  };
}

/** The properties of the current view's source, as a correspondence reads them. */
export function sourceProperties(
  dataSource: DataSource
): DataSourcePickerProperty[] {
  return dataSource.properties$.peek().map(id => ({
    id,
    name: dataSource.propertyNameGet(id),
    type: dataSource.propertyTypeGet(id) ?? '',
    ...propertyOptions(dataSource.propertyDataGet(id)?.options),
  }));
}

/**
 * The layout of a board that lost its grouping: the grouping a new board would
 * have over the current view's source, which may be given a property for it
 * (`createBoardProperty`), or a table where there is none.
 */
export function regroupBoard(
  dataSource: DataSource,
  wording = wordingOf(dataSource.serviceGet(EditorHostKey)?.std)
): Partial<DataViewDataType> {
  const created = createBoardProperty(dataSource, wording);
  if (created) return created;
  try {
    const { groupBy, groupProperties } = dataSource
      .viewMetaGet('kanban')
      .model.defaultData(dataSource.viewManager) as {
      groupBy?: unknown;
      groupProperties?: unknown;
    };
    if (groupBy) {
      return { groupBy, groupProperties } as Partial<DataViewDataType>;
    }
  } catch {
    // Nothing to group by.
  }
  return { mode: 'table' };
}

/** The database a block shows, as the picker names it; none for an inline one. */
export function databaseIdOf(dataSource: DataSource): string | undefined {
  if (!(dataSource instanceof HostedDataSourceBase)) return undefined;
  if (!dataSource.resolvesSources) return undefined;
  return dataSource.hostModel.props.externalSourceId;
}

/** Whether the picker can import a view into this data source now. */
export function canImportView(
  picker: DataSourcePickerService | null | undefined,
  dataSource: DataSource
): boolean {
  return (
    !!picker?.importView &&
    !dataSource.readonly$.value &&
    databaseIdOf(dataSource) !== undefined
  );
}

/**
 * Add `imported` as a new view of `dataSource`, on `sourceId` (of
 * `databaseId`, a source of another database, ADR 0035 amendment of
 * 2026-10-30), and show it; its id, or `null` when nothing was added.
 * Re-checks read-only (the host's dialog took time) and refuses a layout
 * this database does not add.
 */
export function addImportedView(
  dataSource: DataSource,
  sourceId: string | undefined,
  imported: DataSourcePickerImportedView,
  databaseId?: string
): string | null {
  if (dataSource.readonly$.peek()) return null;
  const mode = imported.view.mode;
  if (
    typeof mode !== 'string' ||
    !dataSource.viewMetas.some(meta => meta.type === mode)
  ) {
    return null;
  }
  const { data } = remapView(
    imported.view,
    imported.properties,
    sourceProperties(dataSource),
    imported.mapping
  );
  const name =
    typeof imported.view.name === 'string' && imported.view.name
      ? imported.view.name
      : viewDefaultName(
          dataSource.viewMetaGet(mode),
          dataSource.serviceGet(EditorHostKey)?.std
        );
  const id = nanoid();
  delete data.miniApp;
  // Never an own `sourceId: undefined` key: absent is the stored reading.
  const view: ViewBasicDataType = {
    ...data,
    id,
    name,
    mode,
    ...(mode === 'kanban' && !data.groupBy ? regroupBoard(dataSource) : {}),
    ...(sourceId === undefined ? {} : { sourceId }),
    ...(databaseId === undefined ? {} : { databaseId }),
  };
  const ref = view.miniAppRef;
  if (ref) {
    if (!(dataSource instanceof HostedDataSourceBase)) return null;
    const model = dataSource.hostModel;
    const contents = imported.miniAppContents;
    const json =
      contents && Object.hasOwn(contents, ref.contentId)
        ? contents[ref.contentId]
        : undefined;
    // A transfer is self-contained. Never resolve a missing foreign
    // payload against a coincidentally matching local key.
    if (typeof json !== 'string') return null;
    const copy = copyMiniAppRef(ref);
    model.store.captureSync();
    model.store.transact(() => {
      // Share identical local bytes. A foreign key must never overwrite
      // a different import already present in this block.
      view.miniAppRef =
        model.miniAppContent(ref.contentId) !== json
          ? model.addMiniAppContent(json, copy.importId)
          : copy;
      dataSource.viewDataAdd(view);
    });
  } else {
    dataSource.viewDataAdd(view);
  }
  dataSource.viewManager.setCurrentView(id);
  dataSource.serviceGet(DataViewEventTraceKey)?.('DatabaseViewAdded', {
    viewType: view.mode,
    source: 'import',
  });
  return id;
}

/** The current view's `sourceId`; absent for a view stored without one. */
function currentSourceId(dataSource: DataSource): string | undefined {
  const viewId = dataSource.viewManager.currentViewId$.peek();
  const view = viewId ? dataSource.viewDataGet(viewId) : undefined;
  const sourceId = (view as { sourceId?: unknown } | undefined)?.sourceId;
  return typeof sourceId === 'string' ? sourceId : undefined;
}

/**
 * The current view's stored `databaseId` when it reads a source of another
 * database than its block's (ADR 0035 amendment of 2026-10-30); absent,
 * the block's.
 */
function currentForeignDatabase(
  dataSource: DataSource,
  home: string
): string | undefined {
  const viewId = dataSource.viewManager.currentViewId$.peek();
  const view = viewId ? dataSource.viewDataGet(viewId) : undefined;
  const databaseId = viewDatabaseId(view);
  return databaseId === home ? undefined : databaseId;
}

/**
 * Ask the host to import a view into `dataSource` (the full page's "Import a
 * view", the "+ view" third entry). Nothing without the picker's verb, on a
 * read-only page or an inline database.
 */
export function requestViewImport(
  picker: DataSourcePickerService | null | undefined,
  dataSource: DataSource
): void {
  const importView = picker?.importView;
  const databaseId = databaseIdOf(dataSource);
  if (!importView || databaseId === undefined) return;
  if (dataSource.readonly$.peek()) return;
  const sourceId = currentSourceId(dataSource);
  // The copy reads the current view's source, in that view's database.
  const foreign = currentForeignDatabase(dataSource, databaseId);
  const request: DataSourcePickerImportRequest = {
    databaseId: foreign ?? databaseId,
    ...(sourceId === undefined ? {} : { sourceId }),
    properties: sourceProperties(dataSource),
    layouts: dataSource.viewMetas.map(meta => meta.type),
    add: imported => addImportedView(dataSource, sourceId, imported, foreign),
  };
  importView.call(picker, request);
}

/** The current view as a template, or `null` when there is no current view. */
export function currentViewTemplate(
  dataSource: DataSource
): DataSourcePickerViewTemplate | null {
  const databaseId = databaseIdOf(dataSource);
  const viewId = dataSource.viewManager.currentViewId$.peek();
  const view = viewId ? dataSource.viewDataGet(viewId) : undefined;
  if (databaseId === undefined || !view) return null;
  const sourceId = currentSourceId(dataSource);
  const contentId = (view as ViewBasicDataType).miniAppRef?.contentId;
  const content =
    contentId && dataSource instanceof HostedDataSourceBase
      ? dataSource.hostModel.miniAppContent(contentId)
      : undefined;
  return {
    ...(contentId && typeof content === 'string'
      ? { miniAppContents: { [contentId]: content } }
      : {}),
    databaseId: currentForeignDatabase(dataSource, databaseId) ?? databaseId,
    ...(sourceId === undefined ? {} : { sourceId }),
    name: view.name,
    view: viewTemplateData(view as unknown as Record<string, unknown>),
    properties: sourceProperties(dataSource),
  };
}
