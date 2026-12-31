import { PlusIcon } from '@blocksuite/icons/lit';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, unsafeCSS } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from '@labre/global/lit';

import { groupToggleStyles } from '../../core/group-by/group-visibility.js';
import { createUniComponentFromWebComponent } from '../../core/utils/uni-component/uni-component.js';
import {
  ROW_COLOR_PROPERTY,
  rowColorStyle,
  viewRowColor,
} from '../../core/view/color-rules.js';
import { DATA_VIEW_NEW_PAGE } from '../../translations.js';
import {
  flatGroupStyles,
  flatOpenButtonStyles,
  FlatViewUI,
  FlatViewUILogic,
} from '../flat/flat-view-ui.js';
import type { ListSingleView } from './define.js';
import { ROW_THREAD_MARK_ROOM } from '../../core/view/row-thread-mark.js';

/** The room a list row keeps at its end for the open and "⋯" pair. */
const LIST_ROW_END = 40;

/**
 * The list preset (ADR 0035 §1, B7): one line per row, the title on the left
 * and the visible properties on the right, each drawn by the cell a table
 * draws, so a select is the table's tag and opens the table's tag menu. An
 * empty value draws no chip, as in Notion's list: it is set from the opened
 * row. A narrow list wraps the chips under the title.
 */
export class ListViewUILogic extends FlatViewUILogic<ListSingleView> {
  renderer = createUniComponentFromWebComponent(ListViewUI);
}

export class ListViewUI extends FlatViewUI<ListViewUILogic> {
  static override styles = [
    flatOpenButtonStyles,
    flatGroupStyles,
    groupToggleStyles,
    css`
      dv-list-view-ui {
        display: block;
      }

      /* The query container of the narrow layout: the list, not the window, so
         a list in a side panel of a wide window wraps too. Not the host, which
         holds the header and the group menus: a container may be the
         containing block of its fixed descendants (table-view-style.ts). */
      .dv-list {
        container-type: inline-size;
        display: flex;
        flex-direction: column;
        padding: 4px 0 8px;
      }

      .dv-list-row {
        position: relative;
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 36px;
        padding: 2px ${unsafeCSS(LIST_ROW_END)}px 2px 8px;
        box-sizing: border-box;
        border-bottom: 1px solid
          ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        background-color: var(${unsafeCSS(ROW_COLOR_PROPERTY)}, transparent);
        cursor: pointer;
      }

      .dv-list-row-title {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        font-size: var(--data-view-cell-text-size);
        line-height: var(--data-view-cell-text-line-height);
      }

      .dv-list-row-properties {
        display: flex;
        flex: 0 1 auto;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        min-width: 0;
        max-width: 60%;
        overflow: hidden;
      }

      .dv-list-row-property {
        display: flex;
        align-items: center;
        flex: 0 1 auto;
        min-width: 0;
        max-width: 200px;
        overflow: hidden;
      }

      .dv-list-row :is(.dv-flat-ops, .dv-flat-thread) {
        top: 50%;
        transform: translateY(-50%);
      }

      /* The row keeps the discussion bubble's room, after its chips. */
      .dv-list-row:has(.dv-row-thread-mark) {
        padding-right: ${unsafeCSS(LIST_ROW_END + ROW_THREAD_MARK_ROOM)}px;
      }

      .dv-list-row:focus-within .dv-flat-ops {
        visibility: visible;
      }

      .dv-list-new {
        display: flex;
        align-items: center;
        gap: 4px;
        min-height: 36px;
        padding: 0 8px;
        border: none;
        background: transparent;
        color: var(--affine-text-secondary-color);
        font-family: inherit;
        font-size: var(--data-view-cell-text-size);
        text-align: start;
        cursor: pointer;
      }

      .dv-list-new svg {
        width: 16px;
        height: 16px;
      }

      @media (hover: hover) {
        .dv-list-row:hover,
        .dv-list-new:hover {
          background-color: var(--affine-hover-color);
        }

        .dv-list-row:hover .dv-flat-ops {
          visibility: visible;
        }
      }

      @media (pointer: coarse) {
        .dv-list-row,
        .dv-list-new {
          min-height: 44px;
        }
      }

      @container (width <= 640px) {
        .dv-list-row {
          flex-wrap: wrap;
          padding-top: 6px;
          padding-bottom: 6px;
        }

        .dv-list-row-title {
          flex-basis: 100%;
        }

        .dv-list-row-properties {
          flex-wrap: wrap;
          justify-content: flex-start;
          max-width: 100%;
        }
      }
    `,
  ];

  override connectedCallback() {
    super.connectedCallback();
    this.dataset.testid = 'dv-list-view';
  }

  private renderRow(rowId: string, groupKey?: string) {
    const view = this.view;
    const title = view.titleProperty$.value;
    // A value still loading keeps its chip, with its spinner.
    const chips = view.bodyProperties$.value.filter(property => {
      const cell = property.cellGetOrCreate(rowId);
      return cell.status$?.value === 'pending' || !cell.isEmpty$.value;
    });
    return html`<div
      class="dv-list-row"
      data-testid="dv-list-row"
      data-row-id="${rowId}"
      style=${styleMap(rowColorStyle(viewRowColor(view, rowId)))}
      @click="${this.onRowClick}"
      @mousedown="${this.onRowMiddleClick}"
      @auxclick="${this.onRowMiddleClick}"
    >
      <div class="dv-list-row-title">
        ${title ? this.renderCell(title, rowId, true) : nothing}
      </div>
      ${
        chips.length
          ? html`<div class="dv-list-row-properties">
            ${repeat(
              chips,
              property => property.id,
              property =>
                html`<div class="dv-list-row-property">
                  ${this.renderCell(property, rowId)}
                </div>`
            )}
          </div>`
          : nothing
      }
      ${this.renderRowOps(rowId, groupKey)}
    </div>`;
  }

  private renderNewRow(groupKey?: string) {
    if (this.view.readonly$.value || this.view.rowsLocked$.value) {
      return nothing;
    }
    return html`<button
      class="dv-list-new"
      data-testid="dv-flat-new"
      @click="${() => this.logic.addRow('end', groupKey)}"
    >
      ${PlusIcon()}<span>${this.wording(DATA_VIEW_NEW_PAGE)}</span>
    </button>`;
  }

  override render() {
    return html`${this.renderHeaderWidget()}
    ${this.renderGrouped(
      (rows, group) =>
        html`<div class="dv-list">
          ${repeat(
            rows,
            row => row.rowId,
            row => this.renderRow(row.rowId, group?.key)
          )}
          ${this.renderNewRow(group?.key)}
        </div>`
    )}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'dv-list-view-ui': ListViewUI;
  }
}
