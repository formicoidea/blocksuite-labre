import { popupTargetFromElement } from '@labre/affine-components/context-menu';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { CenterPeekIcon, MoreHorizontalIcon } from '@blocksuite/icons/lit';
import { ShadowlessElement } from '@labre/std';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, nothing, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { html } from 'lit/static-html.js';

import {
  TableViewRowSelection,
  type TableViewSelection,
} from '../../selection';
import {
  DIVIDER_WIDTH,
  drawnWidth,
  frozenAt,
  frozenColumn,
  frozenColumnStyle,
  frozenPlace,
  FROZEN_TINT,
} from '../../freeze';
import { cellDivider } from '../../styles';
import { isNewTabClick } from '../../../../core/utils/new-tab-click.js';
import {
  paintRowColor,
  ROW_COLOR_PROPERTY,
  viewRowColor,
} from '../../../../core/view/color-rules.js';
import { opensRowsWhenReadonly } from '../../../../core/view/open-in.js';
import {
  middleClickRow,
  popOpenRowMenu,
} from '../../../../core/view/open-row-modes.js';
import {
  renderRowThreadMark,
  ROW_THREAD_MARK_ROOM,
  rowThreadMarkStyles,
} from '../../../../core/view/row-thread-mark.js';
import { wordingFrom } from '../../../../core/utils/wording.js';
import type { TableGroup } from '../group.js';
import { openDetail, popRowMenu } from '../menu.js';
import type { TableViewUILogic } from '../table-view-ui-logic.js';

/** The bubble's inset from the title cell's right edge, as the pair's. */
const MARK_INSET = 8;
/** How far the bubble slides when the pair shows: two 24px ops, 4px gaps. */
const ROW_OPS_SHIFT = 56;

export class TableRowView extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = [
    rowThreadMarkStyles,
    css`
      /* A colour rule (ADR 0036) first, so the selection below still wins. */
      .affine-database-block-row {
        background-color: var(${unsafeCSS(ROW_COLOR_PROPERTY)}, transparent);
      }
      .affine-database-block-row:has(.row-select-checkbox.selected) {
        background: var(--affine-primary-color-04);
        ${unsafeCSS(FROZEN_TINT)}: var(--affine-primary-color-04);
      }
      .affine-database-block-row:has(.row-select-checkbox.selected)
        .row-selected-bg {
        position: relative;
      }
      .affine-database-block-row:has(.row-select-checkbox.selected)
        .row-selected-bg:before {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
        background: var(--affine-primary-color-04);
      }
      .affine-database-block-row {
        width: 100%;
        display: flex;
        flex-direction: row;
        border-bottom: 1px solid
          ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        position: relative;
      }

      .affine-database-block-row.selected > .database-cell {
        background: transparent;
      }

      .row-ops {
        position: relative;
        width: 0;
        margin-top: 4px;
        height: max-content;
        visibility: hidden;
        display: flex;
        gap: 4px;
        cursor: pointer;
        justify-content: end;
      }

      .row-op:last-child {
        margin-right: 8px;
      }

      .affine-database-block-row .show-on-hover-row {
        visibility: hidden;
        opacity: 0;
      }
      .affine-database-block-row:hover .show-on-hover-row {
        visibility: visible;
        opacity: 1;
      }
      .affine-database-block-row:has(.active) .show-on-hover-row {
        visibility: visible;
        opacity: 1;
      }
      .affine-database-block-row:has([data-editing='true']) .show-on-hover-row {
        visibility: hidden;
        opacity: 0;
      }
      /* An edited title wraps and takes the whole cell: the discussion
         bubble steps aside with the pair, never under the caret. */
      .affine-database-block-row:has([data-editing='true']) .row-thread-anchor {
        visibility: hidden;
      }

      /* A one-line title ends its ellipsis before the open and "…" buttons
       laid over its right edge, instead of running under them (labre
       recette of 2026-11-25). Two 24px buttons, their gap and margin. */
      .affine-database-block-row:is(:hover, :has(.active))
        :has(+ .row-ops)
        > dv-table-view-cell-container[data-wrap='false']:not(
          [data-editing='true']
        ) {
        box-sizing: border-box;
        padding-right: 60px;
      }

      /* The discussion bubble (renderRowThreadMark): at rest where the pair
       shows, laid over the title cell's right edge like it; it slides left
       by the pair's width when the pair shows. The title stops before it. */
      .row-thread-anchor {
        position: relative;
        width: 0;
        margin-top: 5px;
        height: max-content;
        display: flex;
        justify-content: end;
      }
      .row-thread-anchor .dv-row-thread-mark {
        flex-shrink: 0;
        margin-right: 8px;
      }
      .affine-database-block-row:is(:hover, :has(.active)):not(
          :has([data-editing='true'])
        )
        .row-ops
        + .row-thread-anchor {
        --dv-row-ops-shift: ${unsafeCSS(ROW_OPS_SHIFT)}px;
      }
      .affine-database-block-row
        :is(
          :has(+ .row-thread-anchor .dv-row-thread-mark),
          :has(+ .row-ops + .row-thread-anchor .dv-row-thread-mark)
        )
        > dv-table-view-cell-container:not([data-editing='true']) {
        box-sizing: border-box;
        padding-right: ${unsafeCSS(ROW_THREAD_MARK_ROOM + MARK_INSET)}px;
      }
      /* Wrapped or not: the slid bubble sits over the title's first line,
         which must end before it (labre recette of the 4.6.0). */
      .affine-database-block-row:is(:hover, :has(.active))
        :has(+ .row-ops + .row-thread-anchor .dv-row-thread-mark)
        > dv-table-view-cell-container:not([data-editing='true']) {
        padding-right: ${unsafeCSS(
          ROW_THREAD_MARK_ROOM + MARK_INSET + ROW_OPS_SHIFT
        )}px;
      }

      .row-op {
        display: flex;
        padding: 4px;
        border-radius: 4px;
        box-shadow: var(--affine-button-shadow);
        background-color: var(--affine-background-primary-color);
        position: relative;
      }

      .row-op:hover:before {
        content: '';
        border-radius: 4px;
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
        background-color: var(--affine-hover-color);
      }

      .row-op svg {
        fill: var(--affine-icon-color);
        color: var(--affine-icon-color);
        width: 16px;
        height: 16px;
      }
      .data-view-table-view-drag-handler {
        width: 4px;
        height: 34px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: grab;
        background-color: var(--affine-background-primary-color);
      }
    `,
  ];

  private readonly _clickDragHandler = () => {
    if (this.view.readonly$.value) {
      return;
    }
    this.selectionController?.toggleRow(this.rowId, this.groupKey);
  };

  contextMenu = (e: MouseEvent) => {
    const ele = e.target as HTMLElement;
    const cell = ele.closest('dv-table-view-cell-container');
    if (this.view.readonly$.value) {
      const { root } = this.tableViewLogic;
      popOpenRowMenu(root, this.view, this.rowId, e, cell ?? ele);
      return;
    }
    const selection = this.selectionController;
    if (!selection) {
      return;
    }
    e.preventDefault();
    const row = { id: this.rowId, groupKey: this.groupKey };
    if (!TableViewRowSelection.includes(selection.selection, row)) {
      selection.selection = TableViewRowSelection.create({
        rows: [row],
      });
    }
    const target =
      cell ??
      (e.target as HTMLElement).closest('.database-cell') ?? // for last add btn cell
      (e.target as HTMLElement);

    popRowMenu(this.tableViewLogic, popupTargetFromElement(target), selection);
  };

  setSelection = (selection?: TableViewSelection) => {
    if (this.selectionController) {
      this.selectionController.selection = selection;
    }
  };

  get groupKey() {
    return this.closest<TableGroup>('affine-data-view-table-group')?.group?.key;
  }

  get selectionController() {
    return this.tableViewLogic.selectionController;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.disposables.addFromEvent(this, 'contextmenu', this.contextMenu);

    this.classList.add('affine-database-block-row', 'database-row');
  }

  protected override render(): unknown {
    const view = this.view;
    paintRowColor(this, viewRowColor(view, this.rowId));
    const frozen = this.tableViewLogic.frozen$.value;
    return html`
      ${
        view.readonly$.value
          ? nothing
          : html`<div
            class="data-view-table-left-bar ${frozen.end ? frozenColumn : ''}"
            style=${styleMap(
              frozen.end ? { ...frozenAt(0) } : { height: '34px' }
            )}
          >
            <div style="display: flex;">
              <div
                class="data-view-table-view-drag-handler show-on-hover-row row-selected-bg"
                @click=${this._clickDragHandler}
              >
                <div
                  style="width: 4px;
                  border-radius: 2px;
                  height: 12px;
                  background-color: var(--affine-placeholder-color);"
                ></div>
              </div>
              <row-select-checkbox
                .tableViewLogic="${this.tableViewLogic}"
                .rowId="${this.rowId}"
                .groupKey="${this.groupKey}"
              ></row-select-checkbox>
            </div>
          </div>`
      }
      ${repeat(
        view.properties$.value,
        v => v.id,
        (column, i) => {
          const isTitle =
            column.view.mainProperties$.value.titleColumn === column.id;
          const clickDetail = (event: MouseEvent) => {
            if (!this.selectionController) {
              return;
            }
            this.setSelection(
              TableViewRowSelection.create({
                rows: [{ id: this.rowId, groupKey: this.groupKey }],
              })
            );
            openDetail(
              this.tableViewLogic,
              this.rowId,
              this.selectionController,
              isNewTabClick(event)
            );
          };
          const middleClick = (event: MouseEvent) =>
            middleClickRow(this.tableViewLogic.root, view, this.rowId, event);
          const openMenu = (e: MouseEvent) => {
            if (!this.selectionController) {
              return;
            }
            const ele = e.currentTarget as HTMLElement;
            const selection = this.selectionController.selection;
            if (
              !TableViewRowSelection.is(selection) ||
              !selection.rows.some(
                row => row.id === this.rowId && row.groupKey === this.groupKey
              )
            ) {
              const row = { id: this.rowId, groupKey: this.groupKey };
              this.setSelection(
                TableViewRowSelection.create({
                  rows: [row],
                })
              );
            }
            popRowMenu(
              this.tableViewLogic,
              popupTargetFromElement(ele),
              this.selectionController
            );
          };
          // Laid over the title's end, its buttons and bubble stay with it.
          const isFrozen = frozen.lefts.has(column.id);
          const width = drawnWidth(frozen, column);
          const titleEnd = styleMap(
            isFrozen
              ? frozenAt(frozen.lefts.get(column.id)! + width + DIVIDER_WIDTH)
              : {}
          );
          const besideTitle = isFrozen ? frozenPlace : '';
          return html`
            <div
              class=${isFrozen ? frozenColumn : ''}
              style=${styleMap({
                display: 'flex',
                ...frozenColumnStyle(frozen, column.id),
              })}
            >
              <dv-table-view-cell-container
                class="database-cell"
                style=${styleMap({
                  width: `${width}px`,
                  border: i === 0 ? 'none' : undefined,
                })}
                .tableViewLogic="${this.tableViewLogic}"
                .column="${column}"
                .rowId="${this.rowId}"
                data-row-id="${this.rowId}"
                .rowIndex="${this.rowIndex}"
                data-row-index="${this.rowIndex}"
                .columnId="${column.id}"
                data-column-id="${column.id}"
                .columnIndex="${i}"
                data-column-index="${i}"
              >
              </dv-table-view-cell-container>
              <div class="${cellDivider}"></div>
            </div>
            ${
              (!column.readonly$.value ||
                opensRowsWhenReadonly(view.manager.dataSource)) &&
              isTitle
                ? html`<div
                  class="row-ops show-on-hover-row ${besideTitle}"
                  style=${titleEnd}
                >
                  <div
                    class="row-op"
                    data-testid="dv-row-open"
                    @click="${clickDetail}"
                    @mousedown="${middleClick}"
                    @auxclick="${middleClick}"
                  >
                    ${CenterPeekIcon()}
                  </div>
                  ${
                    !view.readonly$.value
                      ? html`<div class="row-op" @click="${openMenu}">
                        ${MoreHorizontalIcon()}
                      </div>`
                      : nothing
                  }
                </div>`
                : nothing
            }
            ${
              isTitle
                ? html`<div
                  class="row-thread-anchor ${besideTitle}"
                  style=${titleEnd}
                >
                  ${renderRowThreadMark(
                    this.tableViewLogic.root,
                    view,
                    this.rowId,
                    wordingFrom(this)
                  )}
                </div>`
                : nothing
            }
          `;
        }
      )}
      <div class="database-cell add-column-button"></div>
    `;
  }

  @property({ attribute: false })
  accessor tableViewLogic!: TableViewUILogic;

  @property({ attribute: false })
  accessor rowId!: string;

  @property({ attribute: false })
  accessor rowIndex!: number;

  get view() {
    return this.tableViewLogic.view;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'data-view-table-row': TableRowView;
  }
}
