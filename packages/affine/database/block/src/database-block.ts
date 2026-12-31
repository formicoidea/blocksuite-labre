import { CaptionedBlockComponent } from '@labre/affine-components/caption';
import {
  menu,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { DropIndicator } from '@labre/affine-components/drop-indicator';
import { PeekViewProvider } from '@labre/affine-components/peek';
import { LoadingIcon } from '@labre/affine-components/icons';
import { toast } from '@labre/affine-components/toast';
import type {
  DatabaseBlockModel,
  DatabaseViewOpenIn,
} from '@labre/affine-model';
import { EDGELESS_TOP_CONTENTEDITABLE_SELECTOR } from '@labre/affine-shared/consts';
import { getScrollContainer } from '@labre/affine-shared/utils';
import {
  BlockCommentManager,
  CommentProviderIdentifier,
  type DatabaseAllEvents,
  type DataSourcePickerDatabase,
  DataSourcePickerProvider,
  type DataSourcePickerUnreadableViewAction,
  type DataSourcePickerUnreadableViewActions,
  DocModeProvider,
  type EventTraceFn,
  formatLocale,
  MiniAppConfigExtension,
  NotificationProvider,
  openDocActions,
  panelFor,
  PropertiesPanelProvider,
  type TelemetryEventMap,
  TelemetryProvider,
  ThreadMarksProvider,
  TOAST_COPIED_TO_CLIPBOARD,
  translateKey,
  TOOLBAR_COPY,
  TOOLBAR_COMMENT,
} from '@labre/affine-shared/services';
import { getDropResult } from '@labre/affine-widget-drag-handle';
import {
  activateOnEnterOrSpace,
  createRecordDetail,
  createUniComponentFromWebComponent,
  type DataSourceBase,
  DataViewRootUILogic,
  DataViewEventTraceKey,
  type DataViewSelection,
  type DataViewUILogicBase,
  type DataViewWidget,
  type DataViewWidgetProps,
  defineUniComponent,
  ExternalGroupByConfigProvider,
  FeedRowContentProvider,
  HostOpensRowsKey,
  keyboardOpener,
  NewRowMenuOpenerKey,
  NoViewActionKey,
  PageLayoutKey,
  PropertiesPanelOpenerKey,
  renderUniLit,
  type SingleView,
  traceViewEvent,
  uniMap,
  ViewCreationOffKey,
} from '@labre/affine-database-engine';
import { miniAppViewType } from '@labre/affine-database-engine/view-presets';
import { widgetPresets } from '@labre/affine-database-engine/widget-presets';
import { Rect } from '@labre/global/gfx';
import {
  CommentIcon,
  CopyIcon,
  DeleteIcon,
  MoreHorizontalIcon,
} from '@blocksuite/icons/lit';
import {
  type BlockComponent,
  BlockSelection,
  runUserDeletion,
} from '@labre/std';
import { RANGE_SYNC_EXCLUDE_ATTR } from '@labre/std/inline';
import { Slice } from '@labre/store';
import { computed, type ReadonlySignal, signal } from '@preact/signals-core';
import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

import { popSideDetail } from './components/layout.js';
import { DatabaseConfigExtension } from './config.js';
import { DatabaseCreationMenuIdentifier } from './creation-menu.js';
import { EditorHostKey } from './context/host-context.js';
import { DatabaseBlockDataSource } from './data-source.js';
import { configureMiniAppView } from './views/index.js';
import { HostedDataSourceBase } from './external-data-source.js';
import {
  formulaPageName,
  FormulaReaderKey,
} from './properties/formula/values.js';
import { localTimeZone } from './time-series/format.js';
import {
  renderSeriesBar,
  renderSeriesCompareGrid,
  seriesNewReading,
} from './time-series/mount.js';
import {
  databaseBlockStyles,
  databaseContentStyles,
  databaseHeaderBarStyles,
  databaseHeaderContainerStyles,
  databaseOpsStyles,
  databaseSourceActionsStyles,
  databaseSourceMissingHintStyles,
  databaseSourceMissingStyles,
  databaseTitleRowStyles,
  databaseTitleStyles,
  databaseToolbarRowStyles,
  databaseViewBarContainerStyles,
} from './database-block-styles.js';
import { BlockRenderer } from './detail-panel/block-renderer.js';
import { focusAfterLastViewRemoved } from './no-view-focus.js';
import {
  type DatabaseRowKind,
  databaseRowThreadMark,
  databaseRowThreadRequest,
  offersRowDiscussion,
} from './service/discuss-row.js';
import { hostNoViewAction } from './no-view-action.js';
import { NoteRenderer } from './detail-panel/note-renderer.js';
import { sourceRequirement } from './linked-view.js';
import { DatabaseSelection } from './selection.js';
import {
  sourceUnavailableNotice,
  type UnreadableNoticeHost,
  unreadableNoticeFrame,
} from './source-unavailable.js';
import {
  drawnUnreadableActions,
  hostUnreadableViewAction,
  UNREADABLE_VIEW_ACTIONS_MAX,
  type UnreadableState,
} from './unreadable-view-action.js';
import { isStandaloneDatabase } from './standalone-layout.js';
import {
  databaseOpenRowRequest,
  DatabaseDataSourceProvider,
  DatabaseInitialViewProvider,
  DatabaseNewRowMenuProvider,
  DatabaseOpenRowProvider,
  openDatabasePropertiesPanel,
  rowOpenedParams,
  rowOpenIn,
} from './service/index.js';
import {
  DATABASE_CREATION_TITLE,
  DATABASE_MOVE_INTO_SOURCE,
  DATABASE_NEW_RECORD_MORE,
  DATABASE_SOURCE_MISSING,
  DATABASE_SOURCE_MISSING_HINT,
  DATABASE_SOURCE_REQUIRED,
  DATABASE_SOURCE_REQUIRED_HINT,
  DATABASE_SOURCE_REQUIRED_READ_ONLY,
  DATABASE_DELETE,
  DATABASE_TITLE_LABEL,
} from './translations.js';
import {
  canTurnIntoSource,
  moveDatabaseRowsIntoSource,
} from './turn-into-source.js';
import { currentViewStorage, initialViewId } from './utils/current-view.js';
import { getSingleDocIdFromText } from './utils/title-doc.js';
import { DatabaseViewCreationIdentifier } from './view-creation.js';
import type { DatabaseViewExtensionOptions } from './view';

export class DatabaseBlockComponent extends CaptionedBlockComponent<DatabaseBlockModel> {
  private readonly clickDatabaseOps = (e: MouseEvent) => {
    const options = this.optionsConfig.configure(this.model, {
      items: [
        menu.input({
          initialValue: this.model.props.title.toString(),
          placeholder: translateKey(this.std, ...DATABASE_TITLE_LABEL),
          onChange: text => {
            this.model.props.title.replace(
              0,
              this.model.props.title.length,
              text
            );
          },
        }),
        menu.action({
          prefix: CommentIcon(),
          name: translateKey(this.std, ...TOOLBAR_COMMENT),
          hide: () => !this.std.getOptional(CommentProviderIdentifier),
          select: () => {
            this.std.getOptional(CommentProviderIdentifier)?.addComment([
              new BlockSelection({
                blockId: this.blockId,
              }),
            ]);
          },
        }),
        menu.action({
          prefix: CopyIcon(),
          name: translateKey(this.std, ...TOOLBAR_COPY),
          select: () => {
            const slice = Slice.fromModels(this.store, [this.model]);
            this.std.clipboard
              .copySlice(slice)
              .then(() => {
                toast(
                  this.host,
                  translateKey(this.std, ...TOAST_COPIED_TO_CLIPBOARD)
                );
              })
              .catch(console.error);
          },
        }),
        menu.group({
          items: [
            menu.action({
              prefix: DeleteIcon(),
              class: {
                'delete-item': true,
              },
              name: translateKey(this.std, ...DATABASE_DELETE),
              select: () => {
                runUserDeletion(this.std, () => {
                  this.model.children.slice().forEach(block => {
                    this.store.deleteBlock(block);
                  });
                  this.store.deleteBlock(this.model);
                });
              },
            }),
          ],
        }),
      ],
    });

    popMenu(popupTargetFromElement(e.currentTarget as HTMLElement), {
      options,
    });
  };

  // The block holds a *reference* to its source, rebuilt whenever
  // `externalSourceId` flips (promote-swap / detach / import / re-point) and
  // disposed on disconnect. It never owns the external collection's lifecycle
  // (a single source may be embedded in several blocks).
  private _dataSource?: DataSourceBase;

  private _dataViewRootLogic?: DataViewRootUILogic;

  // Bumps on every rebuild so `renderBlock` can `keyed()` the renderer element,
  // forcing Lit to tear the old one down (disposing its listeners) and mount a
  // fresh one bound to the new source.
  private _sourceVersion = 0;

  /**
   * Every database event leaves here, with the block's id and nothing about
   * its rows (telemetry README, "Databases"): the root's `eventTrace`, and
   * the source's `DataViewEventTraceKey` for code that holds only a view.
   */
  private readonly traceDatabaseEvent: EventTraceFn<DatabaseAllEvents> = (
    key,
    params
  ) => {
    const telemetryService = this.std.getOptional(TelemetryProvider);
    telemetryService?.track(key, {
      ...(params as TelemetryEventMap[typeof key]),
      blockId: this.blockId,
    });
  };

  private _buildDataSource(): DataSourceBase {
    const initFn = (dataSource: DataSourceBase) => {
      dataSource.serviceSet(EditorHostKey, this.host);
      dataSource.serviceSet(DataViewEventTraceKey, this.traceDatabaseEvent);
      configureMiniAppView(
        dataSource,
        this.model,
        this.std.getOptional(MiniAppConfigExtension.identifier)
      );
      dataSource.serviceSet(PageLayoutKey, this.standalone$);
      dataSource.serviceSet(FormulaReaderKey, {
        locale: formatLocale(this.std),
        timeZone: localTimeZone(),
        pageName: formulaPageName(dataSource, this.std),
      });
      // A local block id must never be treated as a page id by the host.
      if (
        dataSource instanceof HostedDataSourceBase &&
        dataSource.rowsAreDocuments
      ) {
        const reader = this.std.getOptional(FeedRowContentProvider);
        if (reader) dataSource.serviceSet(FeedRowContentProvider, reader);
      }
      // With a host opener, a read-only view still opens rows that are
      // pages (`opensRowsWhenReadonly`); `null` reads as no opener.
      if (this.std.getOptional(DatabaseOpenRowProvider)) {
        dataSource.serviceSet(HostOpensRowsKey, true);
      }
      // With a host properties panel that answers `'source'`, the view
      // options' "Properties" opens it (ADR 0035 §9b, `scopes` #708);
      // without, the data-view's popover stays.
      // ponytail: `scopes` is read once, when the data source is built; a host
      // that drops `'source'` later keeps an opener that opens nothing until
      // the block remounts. Read it in the opener if hosts ever flip it live.
      if (panelFor(this.std.getOptional(PropertiesPanelProvider), 'source')) {
        dataSource.serviceSet(PropertiesPanelOpenerKey, viewId => {
          openDatabasePropertiesPanel(this.std, this.model, viewId);
        });
      }
      // With a host menu beside "New" (its templates), the header draws a
      // chevron that opens it; the main part still adds a row (`rowAdd`).
      // A view tracked over time hands it « New reading » to list too.
      const newRowMenu = this.std.getOptional(DatabaseNewRowMenuProvider);
      if (newRowMenu) {
        dataSource.serviceSet(NewRowMenuOpenerKey, {
          label: () => translateKey(this.std, ...DATABASE_NEW_RECORD_MORE),
          canOpen: viewId =>
            newRowMenu.canOpen?.({ blockId: this.model.id, viewId }) ?? true,
          open: (anchor, viewId) => {
            const newReading = seriesNewReading(
              this.std,
              dataSource,
              this.model.id,
              viewId,
              anchor,
              () => this._dataViewRootLogic?.currentView$.peek()
            );
            newRowMenu.open({
              anchor,
              blockId: this.model.id,
              viewId,
              dataSource,
              ...(newReading ? { newReading } : {}),
            });
          },
        });
      }
      // A view of a host database is deleted through the host's request
      // (`deleteView`, ADR 0035 amendment of 2026-10-29); the data source
      // reads the picker from its own scope, below the editor's.
      const picker = this.std.getOptional(DataSourcePickerProvider);
      if (picker) dataSource.serviceSet(DataSourcePickerProvider, picker);
      // The host's action under "No view" (issue #707): it wins over the
      // library's "New view"; the engine reads the signal while drawing.
      const noViewAction = hostNoViewAction(picker, this.model);
      if (noViewAction) dataSource.serviceSet(NoViewActionKey, noViewAction);
      // `{ database: false }` takes view creation away, never the views.
      if (!this.std.getOptional(DatabaseViewCreationIdentifier)) {
        dataSource.serviceSet(ViewCreationOffKey, true);
      }
      this.std.provider
        .getAll(ExternalGroupByConfigProvider)
        .forEach(config => {
          dataSource.serviceSet(
            ExternalGroupByConfigProvider(config.name),
            config
          );
        });
    };
    const provider = this.std.getOptional(DatabaseDataSourceProvider);
    const dataSource =
      provider && this.model.props.externalSourceId
        ? provider.createDataSource(this.model, initFn)
        : new DatabaseBlockDataSource(this.model, initFn);
    const id = initialViewId(
      this.model.id,
      viewId => dataSource.viewManager.viewGet(viewId) != null,
      this.std.getOptional(DatabaseInitialViewProvider)
    );
    if (id) dataSource.viewManager.setCurrentView(id);
    // A native database under a host that requires a source is never edited
    // natively, whatever its row count (`sourceRequirement`).
    if (
      dataSource instanceof DatabaseBlockDataSource &&
      sourceRequirement(this.std, this.model) !== 'none'
    ) {
      dataSource.locked$.value = true;
    }
    return dataSource;
  }

  get dataSource(): DataSourceBase {
    if (!this._dataSource) {
      this._dataSource = this._buildDataSource();
    }
    return this._dataSource;
  }

  private rebuildDataSource() {
    this._dataSource?.dispose();
    this._dataSource = undefined;
    this._dataViewRootLogic = undefined;
    this._unreadableAnswers.clear();
    this._unreadableThrew.clear();
    this._sourceVersion++;
    this.requestUpdate();
  }

  /**
   * A row that is a document opens where the host says, in the view's
   * `openIn` mode (ADR 0035 §9a, B9); without an opener, or for a row that is
   * a block, the caller keeps the peek view and the side detail of 0.48.
   * Every row open passes here once, so `DatabaseRowOpened` leaves from here
   * (B17), whichever path then opens the row.
   */
  private openRowThroughHost(data: {
    view: SingleView;
    rowId: string;
    mode?: DatabaseViewOpenIn;
    newTab?: boolean;
  }): boolean {
    const opener = this.std.getOptional(DatabaseOpenRowProvider);
    const source = this.dataSource;
    const viewData = source.viewDataGet(data.view.id) as
      | { openIn?: unknown }
      | undefined;
    const rowsAreDocuments =
      source instanceof HostedDataSourceBase && source.rowsAreDocuments;
    const request = databaseOpenRowRequest({
      hasOpener: !!opener,
      rowsAreDocuments,
      rowId: data.rowId,
      viewId: data.view.id,
      blockId: this.blockId,
      openIn: viewData?.openIn,
      mode: data.mode,
      newTab: data.newTab,
    });
    traceViewEvent(
      data.view,
      'DatabaseRowOpened',
      rowOpenedParams(request, rowsAreDocuments, data.newTab)
    );
    if (!opener || !request) return false;
    opener.open(request);
    return true;
  }

  /**
   * The host's « open » modes in a row's menu, for a row the host opens: a
   * choice for this once, the view's stored `openIn` stays.
   */
  private readonly openRowActions = (data: {
    view: SingleView;
    rowId: string;
  }) => {
    const source = this.dataSource;
    if (
      !this.std.getOptional(DatabaseOpenRowProvider) ||
      !(source instanceof HostedDataSourceBase && source.rowsAreDocuments)
    ) {
      return [];
    }
    return openDocActions(this.std, {
      pageId: data.rowId,
      open: openMode => {
        const asked = rowOpenIn(openMode);
        if (asked) this.openRowThroughHost({ ...data, ...asked });
      },
    }).filter(({ mode }) => rowOpenIn(mode));
  };

  /**
   * "Discuss" in a row's menu (ADR 0038 amendment of 2026-12-01): the row
   * handed to the host's thread seam, read when the menu item is chosen.
   * Offered only when the editor has that seam (`offersRowDiscussion`: for
   * a document row, only when the host takes a `doc` target).
   */
  private readonly discussRow = (data: { view: SingleView; rowId: string }) => {
    const threads = this.std.getOptional(ThreadMarksProvider);
    const rowKind = this.rowKind;
    if (!threads || rowKind === 'other') return;
    const titleId = data.view.mainProperties$.peek().titleColumn;
    threads.openThread(
      databaseRowThreadRequest({
        docId: this.model.store.id,
        rowId: data.rowId,
        rowKind,
        title: titleId
          ? data.view.cellGetOrCreate(data.rowId, titleId).stringValue$.peek()
          : undefined,
      })
    );
  };

  /**
   * A row's discussion bubble (PO request of 2026-12-01): the host's mark on
   * the row, read from `marks$` while the row renders, so a new array
   * repaints it. The target is the one "Discuss" sends: `doc` for a row
   * that is a document, `block` for a row that is a block. Offered with
   * "Discuss" only (`offersRowDiscussion`), so a `doc` mark counts only when
   * the host declared `docTargets`.
   *
   * ponytail: a scan of `marks$` per row and render, O(rows x marks); index
   * the marks by target in a `computed` if a base with many marks lags.
   */
  private readonly rowThreadMark = (rowId: string) => {
    const threads = this.std.getOptional(ThreadMarksProvider);
    const rowKind = this.rowKind;
    if (!threads || rowKind === 'other') return undefined;
    return databaseRowThreadMark(threads.marks$.value, rowKind, rowId);
  };

  private get rowKind(): DatabaseRowKind {
    const source = this.dataSource;
    if (source instanceof HostedDataSourceBase && source.rowsAreDocuments) {
      return 'doc';
    }
    return source instanceof DatabaseBlockDataSource ? 'block' : 'other';
  }

  private readonly renderTitle = (dataViewLogic?: DataViewUILogicBase) => {
    return html` <affine-database-title
      class="${databaseTitleStyles}"
      .titleText="${this.model.props.title}"
      .dataViewLogic="${dataViewLogic}"
    ></affine-database-title>`;
  };

  createTemplate = (
    data: {
      view: SingleView;
      rowId: string;
    },
    openDoc: (docId: string) => void
  ) => {
    return createRecordDetail({
      ...data,
      openDoc,
      detail: {
        header: uniMap(
          createUniComponentFromWebComponent(BlockRenderer),
          props => ({
            ...props,
            host: this.host,
          })
        ),
        note: uniMap(
          createUniComponentFromWebComponent(NoteRenderer),
          props => ({
            ...props,
            model: this.model,
            host: this.host,
          })
        ),
      },
    });
  };

  private renderViewBar(props: DataViewWidgetProps) {
    return html`<div class="${databaseViewBarContainerStyles}">
      ${renderUniLit(widgetPresets.viewBar, {
        ...props,
        onChangeView: id => {
          currentViewStorage.setCurrentView(this.blockId, id);
        },
      })}
    </div>`;
  }

  headerWidget: DataViewWidget = defineUniComponent(
    (props: DataViewWidgetProps) => this.renderHeader(props, this.toolsWidget)
  );

  /**
   * A table comparing two readings (`renderSeriesCompareGrid`): the same
   * header, its tools reduced to what reads (filter, sort, search, which the
   * grid follows), then the read-only grid instead of the table.
   */
  private readonly renderComparison = (dataViewLogic: DataViewUILogicBase) => {
    const grid = renderSeriesCompareGrid(
      this.std,
      this.dataSource,
      this.blockId,
      dataViewLogic
    );
    if (!grid) return undefined;
    return html`${this.renderHeader({ dataViewLogic }, this.readToolsWidget)}
      ${grid}`;
  };

  private renderHeader(props: DataViewWidgetProps, tools: DataViewWidget) {
    return html`
        <div class="${databaseHeaderContainerStyles}">
          <div class="${databaseTitleRowStyles}">
            ${this.renderTitle(props.dataViewLogic)} ${this.renderDatabaseOps()}
          </div>
          <div class="${databaseToolbarRowStyles} ${databaseHeaderBarStyles}">
            ${this.renderViewBar(props)}
            ${renderSeriesBar(
              this.std,
              this.dataSource,
              this.blockId,
              props.dataViewLogic
            )}
            ${renderUniLit(tools, props)}
          </div>
          ${renderUniLit(widgetPresets.quickSettingBar, props)}
          ${this.renderReadOnlyNotice()}
          <affine-database-values-banner
            .dataSource="${this.dataSource}"
            .std="${this.std}"
            .trace="${this.traceDatabaseEvent}"
          ></affine-database-values-banner>
        </div>
      `;
  }

  indicator = new DropIndicator();

  onDrag = (evt: MouseEvent, id: string): (() => void) => {
    const result = getDropResult(evt);
    if (result && result.rect) {
      document.body.append(this.indicator);
      this.indicator.rect = Rect.fromLWTH(
        result.rect.left,
        result.rect.width,
        result.rect.top,
        result.rect.height
      );
      return () => {
        this.indicator.remove();
        const model = this.store.getBlock(id)?.model;
        const target = result.modelState.model;
        let parent = this.store.getParent(target.id);
        const shouldInsertIn = result.placement === 'in';
        if (shouldInsertIn) {
          parent = target;
        }
        if (model && target && parent) {
          if (shouldInsertIn) {
            this.store.moveBlocks([model], parent);
          } else {
            this.store.moveBlocks(
              [model],
              parent,
              target,
              result.placement === 'before'
            );
          }
        }
      };
    }
    this.indicator.remove();
    return () => {};
  };

  private readonly setSelection = (
    selection: DataViewSelection | undefined
  ) => {
    if (selection) {
      getSelection()?.removeAllRanges();
    }
    this.selection.setGroup(
      'note',
      selection
        ? [
            new DatabaseSelection({
              blockId: this.blockId,
              viewSelection: selection,
            }),
          ]
        : []
    );
  };

  private readonly toolsWidget: DataViewWidget = widgetPresets.createTools({
    [miniAppViewType.type]: [widgetPresets.tools.viewOptions],
    chart: [
      widgetPresets.tools.filter,
      widgetPresets.tools.sort,
      widgetPresets.tools.search,
      widgetPresets.tools.viewOptions,
      widgetPresets.tools.chartConfig,
    ],
    table: [
      widgetPresets.tools.filter,
      widgetPresets.tools.sort,
      widgetPresets.tools.search,
      widgetPresets.tools.viewOptions,
      widgetPresets.tools.tableAddRow,
    ],
    kanban: [
      widgetPresets.tools.filter,
      widgetPresets.tools.sort,
      widgetPresets.tools.search,
      widgetPresets.tools.viewOptions,
      widgetPresets.tools.tableAddRow,
    ],
    gallery: [
      widgetPresets.tools.filter,
      widgetPresets.tools.sort,
      widgetPresets.tools.search,
      widgetPresets.tools.viewOptions,
      widgetPresets.tools.tableAddRow,
    ],
    list: [
      widgetPresets.tools.filter,
      widgetPresets.tools.sort,
      widgetPresets.tools.search,
      widgetPresets.tools.viewOptions,
      widgetPresets.tools.tableAddRow,
    ],
  });

  private readonly readToolsWidget: DataViewWidget = widgetPresets.createTools({
    table: [
      widgetPresets.tools.filter,
      widgetPresets.tools.sort,
      widgetPresets.tools.search,
    ],
  });

  private readonly viewSelection$ = computed(() => {
    const databaseSelection = this.selection.value.find(
      (selection): selection is DatabaseSelection => {
        if (selection.blockId !== this.blockId) {
          return false;
        }
        return selection instanceof DatabaseSelection;
      }
    );
    return databaseSelection?.viewSelection;
  });

  /**
   * Always 0: a table or a board scrolls within the text column (labre
   * recette of 2.1). The block used to measure its distance to the editor's
   * edge (minus 72px) and bleed its scroller into the page's gutters, so a
   * wide inline view scrolled across the whole editor. The signal stays: the
   * views read it as their side padding.
   */
  private readonly virtualPadding$ = signal(0);

  /**
   * Whether this block is drawn as the page itself (`isStandaloneDatabase`,
   * ADR 0035 amendment of 2026-10-28): handed to data-view as
   * `PageLayoutKey` and reflected as `data-standalone` for the block's own
   * styles. Measured from the DOM, never stored: nothing is written when it
   * changes.
   */
  readonly standalone$ = signal(false);

  refreshStandalone() {
    const standalone = isStandaloneDatabase(this, this.blockId);
    this.toggleAttribute('data-standalone', standalone);
    this.standalone$.value = standalone;
  }

  /**
   * Re-measures when a block mounts or leaves (the parent test), and when a
   * page heading arrives in the scroll container, leaves it or names
   * another body block (the title test). Every `<doc-title>` of the
   * container is watched, so a title whose `body-block-id` is set after it
   * mounted is seen too.
   */
  private watchStandalone() {
    const observer = new MutationObserver(() => {
      this.refreshStandalone();
      observe();
    });
    const observe = () => {
      observer.disconnect();
      const container = getScrollContainer(this);
      observer.observe(container, { childList: true });
      container.querySelectorAll('doc-title').forEach(title => {
        observer.observe(title, {
          attributes: true,
          attributeFilter: ['body-block-id'],
        });
      });
    };
    observe();
    this.disposables.add(() => observer.disconnect());
    this.disposables.add(
      this.std.view.viewUpdated.subscribe(({ type }) => {
        if (type === 'block') this.refreshStandalone();
      })
    );
  }

  get optionsConfig(): DatabaseViewExtensionOptions {
    return {
      configure: (_model, options) => options,
      ...this.std.getOptional(DatabaseConfigExtension.identifier),
    };
  }

  get isCommentHighlighted() {
    return (
      this.std
        .getOptional(BlockCommentManager)
        ?.isBlockCommentHighlighted(this.model) ?? false
    );
  }

  override get topContenteditableElement() {
    if (this.std.get(DocModeProvider).getEditorMode() === 'edgeless') {
      return this.closest<BlockComponent>(
        EDGELESS_TOP_CONTENTEDITABLE_SELECTOR
      );
    }
    return this.rootComponent;
  }

  // ADR 0035 §7: a view whose source the host cannot resolve keeps the title
  // and the view bar, so another view can be picked, and draws this instead of
  // its tools and body: nothing to filter, add or edit, and nothing rewritten.
  private readonly renderSourceMissing = (
    dataViewLogic: DataViewUILogicBase
  ) => {
    const dataSource = this.dataSource;
    if (!(dataSource instanceof HostedDataSourceBase)) return undefined;
    if (!dataSource.sourceMissing$.value) return undefined;
    const host = this.unreadableHost(dataViewLogic.view.id, 'missing');
    return html`<div class="${databaseHeaderContainerStyles}">
        <div class="${databaseTitleRowStyles}">
          ${this.renderTitle(dataViewLogic)}
        </div>
        <div class="${databaseToolbarRowStyles} ${databaseHeaderBarStyles}">
          ${this.renderViewBar({ dataViewLogic })}
        </div>
      </div>
      ${unreadableNoticeFrame({
        testId: 'database-source-missing',
        title: translateKey(this.std, ...DATABASE_SOURCE_MISSING),
        hint:
          host?.hint ?? translateKey(this.std, ...DATABASE_SOURCE_MISSING_HINT),
        actions: host?.actions,
      })}`;
  };

  /**
   * The host's answers to `unreadableViewAction` (issue #758), one signal
   * per view, source and state: asked once when such a view is drawn or
   * switches source, never on each render. Dropped with the data source.
   */
  private readonly _unreadableAnswers = new Map<
    string,
    ReadonlySignal<DataSourcePickerUnreadableViewActions | null> | null
  >();

  /** The actions drawn by the last render, read by the buttons at the click. */
  private _unreadableDrawn: {
    viewId: string;
    actions: DataSourcePickerUnreadableViewAction[];
  } | null = null;

  /** The host's `list()`, asked once per block for `pick`'s offer. */
  private _pickerList$:
    | ReadonlySignal<readonly DataSourcePickerDatabase[]>
    | undefined;

  private unreadableAnswer(
    viewId: string,
    state: UnreadableState
  ): DataSourcePickerUnreadableViewActions | null {
    const picker = this.std.getOptional(DataSourcePickerProvider);
    const view = this.model.props.views.find(view => view.id === viewId) as
      | { sourceId?: unknown; databaseId?: unknown }
      | undefined;
    const key = JSON.stringify([
      viewId,
      state,
      view?.sourceId ?? null,
      view?.databaseId ?? null,
    ]);
    if (!this._unreadableAnswers.has(key)) {
      this._unreadableAnswers.set(
        key,
        hostUnreadableViewAction(picker, this.model, viewId, state)
      );
    }
    try {
      return this._unreadableAnswers.get(key)?.value ?? null;
    } catch (error) {
      // A host signal that throws keeps the library's notice, logged once
      // per key rather than at every render.
      if (!this._unreadableThrew.has(key)) {
        this._unreadableThrew.add(key);
        console.error(error);
      }
      return null;
    }
  }

  /** The keys whose host signal threw, already logged. */
  private readonly _unreadableThrew = new Set<string>();

  /**
   * A `pick` or `create` opened from the keyboard: its write takes the
   * notice, and the focused button with it, away later (the host may answer
   * `placeView` or `createSource` after the menu closed). The next local
   * write of `views` then asks the renderer to `restoreFocus`, which moves
   * the focus to the re-pointed view's "⋯" only when it fell to the body.
   */
  private _focusAfterRepoint = false;

  /** Whether the library can honour `action` here (issue #758). */
  private readonly canOfferUnreadable = (
    action: DataSourcePickerUnreadableViewAction
  ): boolean => {
    if (action.kind === 'run') return true;
    const picker = this.std.getOptional(DataSourcePickerProvider);
    if (!picker || !this.std.getOptional(DatabaseCreationMenuIdentifier)) {
      return false;
    }
    if (action.kind === 'create') return !!picker.createSource;
    this._pickerList$ ??= picker.list();
    // The list `pick` opens: the block's own database, unless a view may
    // read another one (`crossDatabaseViews`).
    const home = this.model.props.externalSourceId;
    return this._pickerList$.value.some(
      database =>
        (picker.crossDatabaseViews === true || database.id === home) &&
        database.sources.length > 0
    );
  };

  /** One stable handler per button: `data-view-component-button` binds once. */
  private readonly unreadableHandlers = Array.from(
    { length: UNREADABLE_VIEW_ACTIONS_MAX },
    (_, index) => (event: MouseEvent) => this.runUnreadable(index, event)
  );

  private runUnreadable(index: number, event: MouseEvent) {
    const drawn = this._unreadableDrawn;
    const action = drawn?.actions[index];
    if (!drawn || !action || this.store.readonly) return;
    const button = event.currentTarget as HTMLElement;
    if (action.kind === 'run') {
      try {
        action.run(button);
      } catch (error) {
        console.error(error);
      }
      return;
    }
    const opener = keyboardOpener(event);
    // A mouse click moves no focus (`popupTargetReturningFocus`).
    this._focusAfterRepoint = opener !== undefined;
    this.std.getOptional(DatabaseCreationMenuIdentifier)?.open({
      std: this.std,
      blockId: this.blockId,
      anchor: button,
      viewId: drawn.viewId,
      offer: action.kind,
      opener,
    });
  }

  /**
   * The host's hint and buttons under an unreadable view's status (issue
   * #758, ADR 0035 amendment of 2026-12-09), or `undefined` to keep the
   * library's notice: no answer, a read-only document, or nothing the
   * library can honour (`pick` and `create` need the `core-database`
   * bundle; `create` the host's `createSource`; `pick` a listed database).
   * At most two buttons, in the host's order, alike.
   */
  private unreadableHost(
    viewId: string,
    state: UnreadableState
  ): UnreadableNoticeHost | undefined {
    this._unreadableDrawn = null;
    if (this.store.readonly$.value) return undefined;
    const answer = this.unreadableAnswer(viewId, state);
    if (!answer) return undefined;
    const actions = drawnUnreadableActions(answer, this.canOfferUnreadable);
    this._unreadableDrawn = { viewId, actions };
    const naming = !!this.std.getOptional(DataSourcePickerProvider)?.sourceName;
    const opensMenu = (action: DataSourcePickerUnreadableViewAction) =>
      action.kind === 'pick' ||
      (action.kind === 'create' && naming) ||
      (action.kind === 'run' && action.menu === true);
    return {
      hint: answer.hint,
      actions:
        actions.length === 0
          ? undefined
          : html`<div class="${databaseSourceActionsStyles}">
              ${actions.map(
                (action, index) =>
                  html`<data-view-component-button
                    data-testid="database-source-action-${action.kind}"
                    role="button"
                    tabindex="0"
                    aria-haspopup="${opensMenu(action) ? 'menu' : nothing}"
                    hoverType="border"
                    @keydown="${activateOnEnterOrSpace}"
                    .onClick="${this.unreadableHandlers[index]}"
                    .text="${action.label}"
                  ></data-view-component-button>`
              )}
            </div>`,
    };
  }

  /**
   * A view whose source the host knows but the view cannot read now (the
   * resolver answers `{ unavailable }`, ADR 0035 amendment of 2026-10-30):
   * the title and the view bar, then the reason and its hint in place of
   * the body. `'unshared'`: its database is not shared with the reader
   * ("Database not shared"). `'trashed'`: the source is in the trash
   * ("Source in the trash"), shown until it is restored. `'loading'`: its
   * database is not loaded yet, a spinner and no words. `'not-open'`: the
   * host has not opened the source to the reader's page ("Source not open",
   * amendment of 2026-11-20). A reason this build does not know: the neutral
   * "Source not found" (`sourceUnavailableNotice`). Never an error and never
   * "Connect a source": the view is right, and re-pointing it would lose a
   * source the reader may get back. Takes precedence over the two notices
   * below; nothing is written.
   */
  private readonly renderSourceUnavailable = (
    dataViewLogic: DataViewUILogicBase
  ) => {
    const dataSource = this.dataSource;
    if (!(dataSource instanceof HostedDataSourceBase)) return undefined;
    const reason = dataSource.sourceUnavailable$.value;
    if (reason === null) return undefined;
    const host = this.unreadableHost(dataViewLogic.view.id, reason);
    return html`<div class="${databaseHeaderContainerStyles}">
        <div class="${databaseTitleRowStyles}">
          ${this.renderTitle(dataViewLogic)}
        </div>
        <div class="${databaseToolbarRowStyles} ${databaseHeaderBarStyles}">
          ${this.renderViewBar({ dataViewLogic })}
        </div>
      </div>
      ${sourceUnavailableNotice(this.std, reason, host)}`;
  };

  /**
   * A database a host that requires a source must connect first
   * (`sourceRequirement` is `'connect'`, ADR 0035 amendment of 2026-10-29):
   * no source and no row, or a hosted source the host no longer resolves.
   * Drawn in place of the tools and the body: no row, no "New", no cell to
   * type or paste into, so nothing is written. A hosted block keeps its view
   * bar, since another of its views may still read a source. The button
   * reopens the creation popover over the block, for the current view; a
   * read-only document, or a host without the bundle's creation menu, gets
   * the notice alone. Takes precedence over "Source not found" (§7).
   */
  private readonly renderSourceRequired = (
    dataViewLogic: DataViewUILogicBase
  ) => {
    const dataSource = this.dataSource;
    const sourceMissing =
      dataSource instanceof HostedDataSourceBase &&
      dataSource.sourceMissing$.value;
    if (sourceRequirement(this.std, this.model, sourceMissing) !== 'connect') {
      return undefined;
    }
    const hosted = this.model.props.externalSourceId !== undefined;
    // The host's actions replace "Connect a source" (issue #758); a block
    // with no source is not one of the host's databases and is never asked.
    const host = hosted
      ? this.unreadableHost(dataViewLogic.view.id, 'missing')
      : undefined;
    const creationMenu = this.std.getOptional(DatabaseCreationMenuIdentifier);
    const connect =
      !host && creationMenu && !this.store.readonly$.value
        ? (event: MouseEvent) => {
            const opener = keyboardOpener(event);
            // As under an unreadable view (#758): a keyboard connection
            // takes the notice, and its focused button, away.
            this._focusAfterRepoint = opener !== undefined;
            creationMenu.open({
              std: this.std,
              blockId: this.blockId,
              anchor: this,
              viewId: dataViewLogic.view.id,
              opener,
            });
          }
        : undefined;
    return html`<div class="${databaseHeaderContainerStyles}">
        <div class="${databaseTitleRowStyles}">
          ${this.renderTitle(dataViewLogic)}
        </div>
        ${
          hosted
            ? html`<div
              class="${databaseToolbarRowStyles} ${databaseHeaderBarStyles}"
            >
              ${this.renderViewBar({ dataViewLogic })}
            </div>`
            : nothing
        }
      </div>
      ${unreadableNoticeFrame({
        testId: 'database-source-required',
        title: translateKey(this.std, ...DATABASE_SOURCE_REQUIRED),
        hint:
          host?.hint ??
          translateKey(this.std, ...DATABASE_SOURCE_REQUIRED_HINT),
        actions: host?.actions,
        inner: connect
          ? html`<data-view-component-button
              data-testid="database-source-required-connect"
              role="button"
              tabindex="0"
              aria-haspopup="menu"
              hoverType="border"
              @keydown="${activateOnEnterOrSpace}"
              .onClick="${connect}"
              .text="${translateKey(this.std, ...DATABASE_CREATION_TITLE)}"
            ></data-view-component-button>`
          : undefined,
      })}`;
  };

  /**
   * A database with no view left (ADR 0035 amendment of 2026-11-20): the
   * title row, its "⋯" included (rename, copy, delete the block), above the
   * engine's empty state, whose button is the views bar's "+". No views
   * bar: it is a row of a view's tabs, and there is none.
   *
   * Native rows under a host that requires a source are locked, so no view
   * can be added and the "⋯" is gone: the read-only notice and its "Move
   * into a database" are the way out, as in a view's header. Once moved, the
   * block reads a host source and offers "New view".
   */
  private readonly renderNoViewHeader = () => {
    return html`<div class="${databaseHeaderContainerStyles}">
      <div class="${databaseTitleRowStyles}">
        ${this.renderTitle()} ${this.renderDatabaseOps()}
      </div>
      ${this.renderReadOnlyNotice()}
    </div>`;
  };

  /** "Move into a database" is waiting for the host: one call at a time. */
  private readonly moving$ = signal(false);

  private readonly moveIntoSource = () => {
    if (this.moving$.peek()) return;
    this.moving$.value = true;
    moveDatabaseRowsIntoSource(this.std, this.model)
      .catch(console.error)
      .finally(() => {
        this.moving$.value = false;
      });
  };

  /**
   * Native rows under a host that requires a source (`sourceRequirement` is
   * `'read-only'`): the rows render, locked (`locked$`), with this notice and,
   * where the host turns content into a source (`createDatabaseFrom`) and
   * the document is writable, "Move into a database"; a spinner while the
   * host answers.
   */
  private renderReadOnlyNotice() {
    if (sourceRequirement(this.std, this.model) !== 'read-only') {
      return nothing;
    }
    const canMove = canTurnIntoSource(this.std) && !this.store.readonly$.value;
    const moving = this.moving$.value;
    return html`<div
      class="${databaseSourceMissingStyles}"
      data-testid="database-source-required-read-only"
      role="status"
    >
      <div>${translateKey(this.std, ...DATABASE_SOURCE_REQUIRED)}</div>
      <div class="${databaseSourceMissingHintStyles}">
        ${translateKey(this.std, ...DATABASE_SOURCE_REQUIRED_READ_ONLY)}
      </div>
      ${
        canMove
          ? html`<data-view-component-button
            data-testid="database-source-required-move"
            role="button"
            tabindex="0"
            hoverType="border"
            @keydown="${activateOnEnterOrSpace}"
            aria-busy="${moving}"
            .icon="${moving ? LoadingIcon() : undefined}"
            .onClick="${this.moveIntoSource}"
            .text="${translateKey(this.std, ...DATABASE_MOVE_INTO_SOURCE)}"
          ></data-view-component-button>`
          : nothing
      }
    </div>`;
  }

  private renderDatabaseOps() {
    if (this.dataSource.readonly$.value) {
      return nothing;
    }
    return html` <div
      data-testid="database-ops"
      class="${databaseOpsStyles}"
      @click="${this.clickDatabaseOps}"
    >
      ${MoreHorizontalIcon()}
    </div>`;
  }

  override connectedCallback() {
    super.connectedCallback();

    this.setAttribute(RANGE_SYNC_EXCLUDE_ATTR, 'true');
    this.classList.add(databaseBlockStyles);
    this.refreshStandalone();
    this.watchStandalone();
    this.disposables.add(
      focusAfterLastViewRemoved(this.model, () =>
        this.querySelector('affine-data-view-renderer')
      )
    );
    // A keyboard `pick` / `create` under an unreadable view (#758): the
    // re-point is a local write of `views`; once it lands, the focus that
    // fell with the notice's button goes to the view's "⋯".
    this.disposables.add(
      this.model.store.slots.blockUpdated.subscribe(event => {
        if (!this._focusAfterRepoint || !event.isLocal) return;
        if (event.type !== 'update' || event.id !== this.model.id) return;
        if (event.props.key !== 'views') return;
        this._focusAfterRepoint = false;
        const renderer = this.querySelector('affine-data-view-renderer');
        renderer?.restoreFocus().catch(console.error);
      })
    );

    // Rebuild the source whenever the block is re-pointed at (or detached from)
    // an external collection. The first (synchronous) emission is skipped: the
    // source is still lazy at this point, so there is nothing to rebuild.
    this.disposables.add(
      this.model.props.externalSourceId$.subscribe(() => {
        if (this._dataSource) {
          this.rebuildDataSource();
        }
      })
    );
  }

  override disconnectedCallback() {
    this._dataSource?.dispose();
    this._dataSource = undefined;
    this._dataViewRootLogic = undefined;
    this._unreadableAnswers.clear();
    this._unreadableThrew.clear();
    super.disconnectedCallback();
  }

  /**
   * Puts the caret on the current view's first cell, where the view has one
   * (table, kanban; the other presets ignore it): what the page title's
   * Enter and ArrowDown reach when this block is the page's body
   * (`<doc-title .bodyBlockId>`, a database's full page, ADR 0035 B13).
   */
  focusFirstCell() {
    this._dataViewRootLogic?.focusFirstCell();
  }

  private get dataViewRootLogic(): DataViewRootUILogic {
    if (!this._dataViewRootLogic) {
      this._dataViewRootLogic = this._buildDataViewRootLogic();
    }
    return this._dataViewRootLogic;
  }

  private _buildDataViewRootLogic(): DataViewRootUILogic {
    return new DataViewRootUILogic({
      virtualPadding$: this.virtualPadding$,
      bindHotkey: hotkeys => {
        return {
          dispose: this.host.event.bindHotkey(hotkeys, {
            blockId: this.topContenteditableElement?.blockId ?? this.blockId,
          }),
        };
      },
      handleEvent: (name, handler) => {
        return {
          dispose: this.host.event.add(name, handler, {
            blockId: this.blockId,
          }),
        };
      },
      selection$: this.viewSelection$,
      setSelection: this.setSelection,
      dataSource: this.dataSource,
      headerWidget: this.headerWidget,
      viewPlaceholder: logic =>
        this.renderSourceUnavailable(logic) ??
        this.renderSourceRequired(logic) ??
        this.renderSourceMissing(logic) ??
        this.renderComparison(logic),
      noViewHeader: this.renderNoViewHeader,
      onChangeView: id => {
        currentViewStorage.setCurrentView(this.blockId, id);
      },
      onDrag: this.onDrag,
      clipboard: this.std.clipboard,
      dnd: this.std.dnd,
      notification: {
        toast: message => {
          const notification = this.std.getOptional(NotificationProvider);
          if (notification) {
            notification.toast(message);
          } else {
            toast(this.host, message);
          }
        },
      },
      eventTrace: this.traceDatabaseEvent,
      ...(offersRowDiscussion(
        this.std.getOptional(ThreadMarksProvider),
        this.rowKind
      )
        ? { discussRow: this.discussRow, rowThreadMark: this.rowThreadMark }
        : {}),
      openRowActions: this.openRowActions,
      detailPanelConfig: {
        openDetailPanel: (target, data) => {
          if (this.openRowThroughHost(data)) return Promise.resolve();
          const peekViewService = this.std.getOptional(PeekViewProvider);
          if (peekViewService) {
            const openDoc = (docId: string) => {
              return peekViewService.peek({
                docId,
                databaseId: this.blockId,
                databaseDocId: this.model.store.id,
                databaseRowId: data.rowId,
                target: this,
              });
            };
            const doc = getSingleDocIdFromText(
              this.model.store.getBlock(data.rowId)?.model?.text
            );
            if (doc) {
              return openDoc(doc);
            }
            const abort = new AbortController();
            return new Promise<void>(focusBack => {
              peekViewService
                .peek(
                  {
                    target,
                    template: this.createTemplate(data, docId => {
                      // abort.abort();
                      openDoc(docId).then(focusBack).catch(focusBack);
                    }),
                  },
                  { abortSignal: abort.signal }
                )
                .then(focusBack)
                .catch(focusBack);
            });
          } else {
            return popSideDetail(
              this.createTemplate(data, () => {
                //
              })
            );
          }
        },
      },
    });
  }

  override renderBlock() {
    return html`
      <div contenteditable="false" class="${databaseContentStyles}">
        ${keyed(this._sourceVersion, this.dataViewRootLogic.render())}
      </div>
    `;
  }

  override accessor useZeroWidth = true;
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-database': DatabaseBlockComponent;
  }
}
