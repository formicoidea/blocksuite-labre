import {
  HostedDataSourceBase,
  placeViewThroughHost,
  reconnectDatabaseView,
} from '@labre/affine-database-block';
import {
  menu,
  type MenuHandler,
  popMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import {
  DataSourcePickerProvider,
  type DataSourcePickerService,
  DOC_UNTITLED,
  translateKey,
} from '@labre/affine-shared/services';
import {
  type DataSource,
  DataViewEventTraceKey,
  type ViewSettingsMenu,
} from '@labre/affine-database-engine';
import {
  ArrowRightSmallIcon,
  DatabaseTableViewIcon,
} from '@blocksuite/icons/lit';
import type { BlockStdScope } from '@labre/std';
import type { ReadonlySignal } from '@preact/signals-core';
import { html } from 'lit';

import { named, sourceSearch, typedSourceEntry } from '../new-source-entry.js';
import {
  DATABASE_ADD_VIEW_UNTITLED_SOURCE,
  PICKER_TITLE,
  VIEW_SETTINGS_SOURCE,
} from '../translations.js';
import { changeViewSource } from '../view-transfer/change-source.js';
import { renameSourceEntry } from './rename-source-entry.js';
import { databaseIdOf } from '../view-transfer/import-view.js';
import {
  crossDatabaseViews,
  databaseLabel,
  inDatabase,
  isViewSource,
  workspaceSources,
} from '../workspace-sources.js';

/**
 * "Source" in a view's settings (ADR 0035 amendment of 2026-10-28): which
 * source of its database the view reads, and the list to point it at
 * another or at one created from its search (`createSource`). One
 * predicate and one opener for the two places that offer it, the view
 * settings menu (`databaseViewSettingsMenu`) and the full page's
 * `database.view.source` command, so they cannot disagree.
 */

/** The view as the predicate reads it: `SingleView` of `@labre/affine-database-engine`, by shape. */
interface SourceView {
  id: string;
  readonly$: ReadonlySignal<boolean>;
  shownAsFallback$: ReadonlySignal<boolean>;
}

/** Everything the entry needs, or nothing when the view offers no source choice. */
export interface ChangeSourceTarget {
  dataSource: HostedDataSourceBase;
  databaseId: string;
  picker: DataSourcePickerService;
  viewId: string;
}

/**
 * Whether `view` offers "Source" now: a database whose views name their
 * source (`resolvesSources`), the picker naming it (`databaseIdOf`, the
 * block's `externalSourceId`), the host's picker registered, and a view that
 * takes settings (not read-only, not drawn through a fallback preset). An
 * inline database has one implicit source and nothing to choose.
 */
export function changeSourceTarget(
  std: BlockStdScope,
  dataSource: DataSource,
  view: SourceView
): ChangeSourceTarget | undefined {
  if (!(dataSource instanceof HostedDataSourceBase)) return;
  if (!dataSource.resolvesSources) return;
  if (view.readonly$.value || view.shownAsFallback$.value) return;
  const picker = std.getOptional(DataSourcePickerProvider);
  if (!picker) return;
  const databaseId = databaseIdOf(dataSource);
  if (databaseId === undefined) return;
  return { dataSource, databaseId, picker, viewId: view.id };
}

/** The current source's title, or "Untitled source". */
export function currentSourceTitle(
  std: BlockStdScope,
  dataSource: HostedDataSourceBase
): string {
  return (
    dataSource.schema$.value?.props.title.toString() ||
    translateKey(std, ...DATABASE_ADD_VIEW_UNTITLED_SOURCE)
  );
}

/**
 * Point the view at `sourceId` of `sourceDatabase` (absent: the block's
 * database), as one undo step. A view whose source can be read is remapped
 * (`changeViewSource`). One whose source cannot (`sourceMissing$`: the
 * resolver answers `null` or `{ unavailable }`, the test the block draws its
 * notice by) has no property to remap from: the remap kept nothing and left
 * keys naming the unreadable source's properties (issue #831). It is rebuilt
 * over the new source the way "Connect a source" and #758's `pick` rebuild
 * it (`reconnectDatabaseView`), and `DatabaseViewSourceChanged` is reported
 * as for any change of source. Read at the pick, not when the list opened:
 * the host may have given the source back meanwhile.
 */
function pointViewAt(
  std: BlockStdScope,
  change: ChangeSourceTarget,
  sourceId: string,
  added: 'existing' | 'new',
  sourceDatabase?: string
): boolean {
  const { dataSource, databaseId, viewId } = change;
  if (!dataSource.sourceMissing$.peek()) {
    return changeViewSource(
      dataSource,
      viewId,
      sourceId,
      added,
      ...inDatabase(sourceDatabase)
    );
  }
  const viewType = dataSource.viewDataGet(viewId)?.mode;
  const done = reconnectDatabaseView(std, dataSource.hostModel, {
    database: { id: sourceDatabase ?? databaseId },
    sourceId,
    viewId,
  });
  if (done && viewType !== undefined) {
    dataSource.serviceGet(DataViewEventTraceKey)?.(
      'DatabaseViewSourceChanged',
      { source: added, viewId, viewType }
    );
  }
  return done;
}

/**
 * Pop the list of this database's sources at `target`, its "back" reopening
 * the view settings (`reopen`); a pick points the view at it. One source list
 * with "+ view" (ADR 0035 amendment of 2026-10-30): the search field shown
 * from the start, the view's current source checked (picking it again only
 * closes), and "Create source “typed”" last, which creates the typed name
 * through `createSource` and points the view at it. The search is the naming
 * step: no "New source" sub-step here.
 *
 * Under a host with `crossDatabaseViews` (amendment of 2026-10-30, "a view
 * may read a source of another database"), the list holds every database's
 * sources (`workspaceSources`): this one's first, then the others by name,
 * labelled with their database; the check matches database and source; a
 * pick of another database's source stores it on the view. "Create source"
 * still creates in this block's database.
 *
 * "Rename source" heads the list when the host gives `renameSource` (issue
 * #576): it renames the source the view reads, never another one, and only
 * in the block's own database (a view reading another database's source,
 * under `crossDatabaseViews`, is not offered it: renaming across databases
 * is left to the host's own settings). Absent, on a read-only page, the
 * name stays read-only.
 */
export function popChangeSourcePicker(
  std: BlockStdScope,
  target: PopupTarget,
  change: ChangeSourceTarget,
  reopen: () => void
): MenuHandler {
  const { dataSource, databaseId, picker, viewId } = change;
  const list = picker.list();
  const createSource = picker.createSource;
  const across = crossDatabaseViews(picker);
  const stored = dataSource.viewDataGet(viewId) as
    | { sourceId?: unknown; databaseId?: unknown }
    | undefined;
  const current =
    typeof stored?.sourceId === 'string' ? stored.sourceId : undefined;
  // The block's own database reads as absent, as `WorkspaceSource` says it.
  const currentDatabase =
    typeof stored?.databaseId === 'string' && stored.databaseId !== databaseId
      ? stored.databaseId
      : undefined;
  const untitled = translateKey(std, ...DATABASE_ADD_VIEW_UNTITLED_SOURCE);
  const untitledDatabase = translateKey(std, ...DOC_UNTITLED);
  const renameSource = picker.renameSource;
  const rename =
    renameSource && currentDatabase === undefined
      ? renameSourceEntry(std, {
          currentName: () =>
            dataSource.schema$.peek()?.props.title.toString() ?? '',
          rename: name => renameSource.call(picker, databaseId, current, name),
          naming: picker.sourceName,
        })
      : undefined;
  return popMenu(target, {
    options: {
      title: { text: translateKey(std, ...PICKER_TITLE), onBack: reopen },
      testId: 'data-source-picker',
      search: sourceSearch(std),
      items: [
        menu.dynamic(() => {
          const sources = workspaceSources(list.value, databaseId, across);
          const head = rename && !std.store.readonly ? [rename] : [];
          const items = sources.map(source => {
            const selected = isViewSource(source, current, currentDatabase);
            return menu.action({
              name: source.title || untitled,
              prefix: DatabaseTableViewIcon(),
              postfix: databaseLabel(source, untitledDatabase, selected),
              isSelected: selected,
              testId: `data-source-picker-source-${source.sourceId}`,
              select: () => {
                if (selected) return;
                placeViewThroughHost({
                  picker,
                  store: std.store,
                  ref: {
                    gesture: 'change-source',
                    databaseId: source.databaseId ?? databaseId,
                    sourceId: source.sourceId,
                    docId: std.store.id,
                    blockId: dataSource.hostModel.id,
                    viewId,
                  },
                  placeNow: () =>
                    pointViewAt(
                      std,
                      change,
                      source.sourceId,
                      'existing',
                      source.databaseId
                    ),
                });
              },
            });
          });
          if (!createSource || std.store.readonly) return [...head, ...items];
          return [
            ...head,
            ...items,
            typedSourceEntry(
              std,
              picker.sourceName,
              sources.map(source => source.title),
              {
                testId: 'data-source-picker-new-source',
                create: sourceName => {
                  createSource
                    .call(picker, databaseId, ...named(sourceName))
                    .then(created => {
                      if (created) {
                        pointViewAt(std, change, created.id, 'new');
                      }
                    })
                    .catch(console.error);
                },
              }
            ),
          ];
        }),
      ],
    },
  });
}

/**
 * The view settings' "Source" (`ViewSettingsMenuIdentifier`, registered by
 * the tooling extension): one entry after "Layout", its postfix the current
 * source's title. `undefined` where {@link changeSourceTarget} says no, so an
 * inline database's settings stay the 0.61 menu.
 */
export function databaseViewSettingsMenu(): ViewSettingsMenu {
  return {
    items: ({ std, dataViewLogic, target, reopen, wording }) => {
      const view = dataViewLogic.view;
      const change = changeSourceTarget(std, view.manager.dataSource, view);
      if (!change) return;
      return [
        menu.action({
          name: wording(VIEW_SETTINGS_SOURCE),
          prefix: DatabaseTableViewIcon(),
          postfix: html` <div style="font-size: 14px;">
              ${currentSourceTitle(std, change.dataSource)}
            </div>
            ${ArrowRightSmallIcon()}`,
          testId: 'dv-view-setting-source',
          select: () => {
            popChangeSourcePicker(std, target, change, reopen);
          },
        }),
      ];
    },
  };
}
