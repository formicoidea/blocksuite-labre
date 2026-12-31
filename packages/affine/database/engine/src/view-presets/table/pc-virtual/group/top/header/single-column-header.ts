import {
  menu,
  type MenuConfig,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import {
  DeleteIcon,
  DuplicateIcon,
  FilterIcon,
  InsertLeftIcon,
  InsertRightIcon,
  MoveLeftIcon,
  MoveRightIcon,
  SortIcon,
  ViewIcon,
} from '@blocksuite/icons/lit';
import { ShadowlessElement } from '@labre/std';
import { css } from 'lit';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { html } from 'lit/static-html.js';

import { renderUniLit } from '../../../../../../core';
import {
  dateModeConfig,
  inputConfig,
  propertyLabel,
  popNewPropertyMenu,
  typeConfig,
  typeSettingsConfig,
  whenPropertyShown,
} from '../../../../../../core/common/property-menu';
import { filterTraitKey } from '../../../../../../core/filter/trait';
import { firstFilterByRef } from '../../../../../../core/filter/utils';
import { sortTraitKey } from '../../../../../../core/sort/manager';
import { createSortUtils } from '../../../../../../core/sort/utils';
import {
  draggable,
  dragHandler,
  droppable,
} from '../../../../../../core/utils/wc-dnd/dnd-context';
import type { Property } from '../../../../../../core/view-manager/property';
import { numberFormats } from '../../../../../../property-presets/number/utils/formats';
import {
  createDefaultShowQuickSettingBar,
  ShowQuickSettingBarKey,
} from '../../../../../../widget-presets/quick-setting-bar/context';
import { DEFAULT_COLUMN_TITLE_HEIGHT } from '../../../../consts';
import type { TableProperty } from '../../../../table-view-manager';
import type { VirtualTableViewUILogic } from '../../../table-view-ui-logic';
import {
  getTableGroupRect,
  getVerticalIndicator,
  startDragWidthAdjustmentBar,
} from './vertical-indicator';
import {
  propertyTypeName,
  wordingFrom,
} from '../../../../../../core/utils/wording.js';
import {
  DATA_VIEW_NUMBER_FORMAT,
  DATA_VIEW_FILTER,
  DATA_VIEW_SORT_ASCENDING,
  DATA_VIEW_SORT_DESCENDING,
  DATA_VIEW_INSERT_LEFT,
  DATA_VIEW_INSERT_RIGHT,
  DATA_VIEW_PROPERTY_TYPE,
  VIEWS_BAR_MOVE_LEFT,
  VIEWS_BAR_MOVE_RIGHT,
  DATA_VIEW_PROPERTY_HIDE_IN_VIEW,
} from '../../../../../../translations.js';
import {
  TOOLBAR_DUPLICATE,
  TOOLBAR_DELETE,
} from '@labre/affine-shared/services';
import { freezeConfig } from '../../../../freeze.js';
import { wrapToggleConfig } from '../../../../wrap.js';

export class DatabaseHeaderColumn extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    affine-database-header-column {
      display: flex;
    }

    .affine-database-header-column-grabbing * {
      cursor: grabbing;
    }
  `;

  private readonly _clickColumn = () => {
    if (this.tableViewManager.readonly$.value) {
      return;
    }
    this.popMenu();
  };

  private readonly _clickTypeIcon = (event: MouseEvent) => {
    if (this.tableViewManager.readonly$.value) {
      return;
    }
    if (this.column.type$.value === 'title' || !this.column.typeCanSet) {
      return;
    }
    event.stopPropagation();
    const wording = wordingFrom(this);
    popMenu(popupTargetFromElement(this), {
      options: {
        items: this.tableViewManager.propertyMetas$.value.map(config => {
          return menu.action({
            name: propertyTypeName(wording, config.config),
            isSelected: config.type === this.column.type$.value,
            prefix: renderUniLit(config.renderer.icon),
            select: () => {
              this.column.typeSet?.(config.type);
            },
          });
        }),
      },
    });
  };

  private readonly _contextMenu = (e: MouseEvent) => {
    if (this.tableViewManager.readonly$.value) {
      return;
    }
    e.preventDefault();
    this.popMenu(e.currentTarget as HTMLElement);
  };

  private readonly _enterWidthDragBar = () => {
    if (this.tableViewManager.readonly$.value) {
      return;
    }
    if (this.drawWidthDragBarTask) {
      cancelAnimationFrame(this.drawWidthDragBarTask);
      this.drawWidthDragBarTask = 0;
    }
    this.drawWidthDragBar();
  };

  private readonly _leaveWidthDragBar = () => {
    cancelAnimationFrame(this.drawWidthDragBarTask);
    this.drawWidthDragBarTask = 0;
    getVerticalIndicator().remove();
  };

  private readonly drawWidthDragBar = () => {
    const rect = getTableGroupRect(this);
    if (!rect) {
      return;
    }
    getVerticalIndicator().display(
      this.getBoundingClientRect().right,
      rect.top,
      rect.bottom - rect.top
    );
    this.drawWidthDragBarTask = requestAnimationFrame(this.drawWidthDragBar);
  };

  private drawWidthDragBarTask = 0;

  private readonly widthDragBar = createRef();

  /**
   * Opens the title editor of the column "Insert left / right" added once it
   * is drawn. Up to 4.1 the sibling was opened in the next microtask: a
   * host that applies the add asynchronously had not drawn it yet, and the
   * neighbour's editor opened instead (whenPropertyShown).
   */
  private editTitleWhenShown(id: string) {
    const host = this.closest('virtual-table-header');
    whenPropertyShown(this.tableViewManager, id, () => {
      const column = host?.querySelector(
        `[data-column-id="${CSS.escape(id)}"]`
      );
      if (!(column instanceof DatabaseHeaderColumn)) return;
      column.editTitle();
      column.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    });
  }

  editTitle = () => {
    this._clickColumn();
  };

  /**
   * "Insert left / right" asks the type, as the header's "+" does: the
   * column is added beside this one only once a type is picked, then its
   * title editor opens. Up to 4.8.1 it added a Multi-select at once (#796).
   */
  private insertColumn(before: boolean) {
    const wording = wordingFrom(this);
    popNewPropertyMenu(popupTargetFromElement(this), this.tableViewManager, {
      title: wording(DATA_VIEW_PROPERTY_TYPE),
      wording,
      position: { id: this.column.id, before },
      onAdd: id => this.editTitleWhenShown(id),
    });
  }

  private get readonly() {
    return this.tableViewManager.readonly$.value;
  }

  private _addFilter() {
    const filterTrait = this.tableViewManager.traitGet(filterTraitKey);
    if (!filterTrait) return;

    const filter = firstFilterByRef(this.tableViewManager.vars$.value, {
      type: 'ref',
      name: this.column.id,
    });

    filterTrait.filterSet({
      ...filterTrait.filter$.value,
      conditions: [filter, ...filterTrait.filter$.value.conditions],
    });

    this._toggleQuickSettingBar();
  }

  private _addSort(desc: boolean) {
    const sortTrait = this.tableViewManager.traitGet(sortTraitKey);
    if (!sortTrait) return;

    const sortUtils = createSortUtils(
      sortTrait,
      this.tableViewLogic.eventTrace ?? (() => {})
    );
    const sortList = sortUtils.sortList$.value;
    const existingIndex = sortList.findIndex(
      sort => sort.ref.name === this.column.id
    );

    if (existingIndex !== -1) {
      sortUtils.change(existingIndex, {
        ref: { type: 'ref', name: this.column.id },
        desc,
      });
    } else {
      sortUtils.add({
        ref: { type: 'ref', name: this.column.id },
        desc,
      });
    }

    this._toggleQuickSettingBar();
  }

  private _toggleQuickSettingBar(show = true) {
    const map = this.tableViewManager.serviceGetOrCreate(
      ShowQuickSettingBarKey,
      createDefaultShowQuickSettingBar
    );
    map.value = {
      ...map.value,
      [this.tableViewManager.id]: show,
    };
  }

  private popMenu(ele?: HTMLElement) {
    const enableNumberFormatting =
      this.tableViewManager.featureFlags$.value.enable_number_formatting;

    popMenu(popupTargetFromElement(ele ?? this), {
      options: {
        items: [
          inputConfig(this.column, wordingFrom(this)),
          typeConfig(this.column),
          dateModeConfig(this.column, wordingFrom(this)),
          typeSettingsConfig(this.column, wordingFrom(this)),
          // Number format begin
          ...(enableNumberFormatting
            ? [
                menu.subMenu({
                  name: wordingFrom(this)(DATA_VIEW_NUMBER_FORMAT),
                  hide: () =>
                    this.column.dataCanSet === false ||
                    this.column.type$.value !== 'number',
                  options: {
                    items: [
                      numberFormatConfig(this.column),
                      ...numberFormats.map(format => {
                        const data = this.column.data$.value;
                        return menu.action({
                          isSelected: data.format === format.type,
                          prefix: html`<span
                            style="font-size: var(--affine-font-base); scale: 1.2;"
                            >${format.symbol}</span
                          >`,
                          name: wordingFrom(this)(format.labelWording),
                          select: () => {
                            if (data.format === format.type) return;
                            this.column.dataUpdate(() => ({
                              format: format.type,
                            }));
                          },
                        });
                      }),
                    ],
                  },
                }),
              ]
            : []),
          // Number format end
          menu.group({
            items: [
              menu.action({
                name: wordingFrom(this)(DATA_VIEW_PROPERTY_HIDE_IN_VIEW),
                prefix: ViewIcon(),
                hide: () => !this.column.hideCanSet,
                select: () => {
                  this.column.hideSet(true);
                },
              }),
              wrapToggleConfig(this.column, wordingFrom(this)),
              freezeConfig(
                this.tableViewManager,
                this.column.id,
                wordingFrom(this)
              ),
            ],
          }),
          menu.group({
            items: [
              menu.action({
                name: wordingFrom(this)(DATA_VIEW_FILTER),
                prefix: FilterIcon(),
                hide: () =>
                  this.column.workspace && !this.tableViewManager.criteria,
                select: () => this._addFilter(),
              }),
              menu.action({
                name: wordingFrom(this)(DATA_VIEW_SORT_ASCENDING),
                prefix: SortIcon(),
                hide: () =>
                  this.column.workspace && !this.tableViewManager.criteria,
                select: () => this._addSort(false),
              }),
              menu.action({
                name: wordingFrom(this)(DATA_VIEW_SORT_DESCENDING),
                prefix: SortIcon(),
                hide: () =>
                  this.column.workspace && !this.tableViewManager.criteria,
                select: () => this._addSort(true),
              }),
            ],
          }),
          menu.group({
            items: [
              menu.action({
                name: wordingFrom(this)(DATA_VIEW_INSERT_LEFT),
                hide: () => this.tableViewManager.propertiesLocked$.value,
                prefix: InsertLeftIcon(),
                select: () => this.insertColumn(true),
              }),
              menu.action({
                name: wordingFrom(this)(DATA_VIEW_INSERT_RIGHT),
                hide: () => this.tableViewManager.propertiesLocked$.value,
                prefix: InsertRightIcon(),
                select: () => this.insertColumn(false),
              }),
              menu.action({
                name: wordingFrom(this)(VIEWS_BAR_MOVE_LEFT),
                prefix: MoveLeftIcon(),
                hide: () => this.column.isFirst$.value,
                select: () => {
                  const pre = this.column.prev$.value;
                  if (!pre) {
                    return;
                  }
                  this.column.move({
                    id: pre.id,
                    before: true,
                  });
                },
              }),
              menu.action({
                name: wordingFrom(this)(VIEWS_BAR_MOVE_RIGHT),
                prefix: MoveRightIcon(),
                hide: () => this.column.isLast$.value,
                select: () => {
                  const next = this.column.next$.value;
                  if (!next) {
                    return;
                  }
                  this.column.move({
                    id: next.id,
                    before: false,
                  });
                },
              }),
            ],
          }),
          menu.group({
            items: [
              menu.action({
                name: wordingFrom(this)(TOOLBAR_DUPLICATE),
                prefix: DuplicateIcon(),
                hide: () => !this.column.canDuplicate,
                select: () => {
                  this.column.duplicate?.();
                },
              }),
              menu.action({
                name: wordingFrom(this)(TOOLBAR_DELETE),
                prefix: DeleteIcon(),
                hide: () => !this.column.canDelete,
                select: () => {
                  this.column.delete?.();
                },
                class: {
                  'delete-item': true,
                },
              }),
            ],
          }),
        ],
      },
    });
  }

  private widthDragStart(event: PointerEvent) {
    startDragWidthAdjustmentBar(
      event,
      this,
      this.getBoundingClientRect().width,
      this.column
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    this.disposables.add(
      this.tableViewLogic.handleEvent('dragStart', context => {
        if (this.tableViewManager.readonly$.value) {
          return;
        }
        const event = context.get('pointerState').raw;
        const target = event.target;
        if (
          target instanceof Element &&
          this.widthDragBar.value?.contains(target)
        ) {
          event.preventDefault();
          event.stopPropagation();
          this.widthDragStart(event);
          return true;
        }
        return false;
      })
    );
  }

  override render() {
    const column = this.column;
    const style = styleMap({
      height: DEFAULT_COLUMN_TITLE_HEIGHT + 'px',
    });
    const classes = classMap({
      'affine-database-column-move': true,
      [this.grabStatus]: true,
    });
    return html`
      <div
        style=${style}
        class="affine-database-column-content"
        @click="${this._clickColumn}"
        @contextmenu="${this._contextMenu}"
        ${dragHandler(column.id)}
        ${draggable(column.id)}
        ${droppable(column.id)}
      >
        ${
          this.readonly
            ? null
            : html` <button class="${classes}">
              <div class="hover-trigger"></div>
              <div class="control-h"></div>
              <div class="control-l"></div>
              <div class="control-r"></div>
            </button>`
        }
        <div class="affine-database-column-text ${column.type$.value}">
          <div
            class="affine-database-column-type-icon dv-hover"
            @click="${this._clickTypeIcon}"
          >
            <uni-lit .uni="${column.icon}"></uni-lit>
          </div>
          <div class="affine-database-column-text-content">
            <div class="affine-database-column-text-input">
              ${propertyLabel(column, wordingFrom(this))}
            </div>
          </div>
        </div>
      </div>
      <div
        ${ref(this.widthDragBar)}
        @mouseenter="${this._enterWidthDragBar}"
        @mouseleave="${this._leaveWidthDragBar}"
        style="width: 0;position: relative;height: 100%;z-index: 1;cursor: col-resize"
      >
        <div style="width: 8px;height: 100%;margin-left: -4px;"></div>
      </div>
    `;
  }

  @property({ attribute: false })
  accessor column!: TableProperty;

  @property({ attribute: false })
  accessor grabStatus: 'grabStart' | 'grabEnd' | 'grabbing' = 'grabEnd';

  @property({ attribute: false })
  accessor tableViewLogic!: VirtualTableViewUILogic;

  get tableViewManager() {
    return this.tableViewLogic.view;
  }
}

function numberFormatConfig(column: Property): MenuConfig {
  return () =>
    html` <virtual-database-number-format-bar
      .column="${column}"
    ></virtual-database-number-format-bar>`;
}

declare global {
  interface HTMLElementTagNameMap {
    'virtual-database-header-column': DatabaseHeaderColumn;
  }
}
