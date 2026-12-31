import { popupTargetFromElement } from '@labre/affine-components/context-menu';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import { CenterPeekIcon, MoreHorizontalIcon } from '@blocksuite/icons/lit';
import { ShadowlessElement } from '@labre/std';
import { signal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { repeat } from 'lit/directives/repeat.js';
import { html } from 'lit/static-html.js';

import { isNewTabClick } from '../../../core/utils/new-tab-click.js';
import {
  paintRowColor,
  ROW_COLOR_PROPERTY,
  viewRowColor,
} from '../../../core/view/color-rules.js';
import { opensRowsWhenReadonly } from '../../../core/view/open-in.js';
import {
  clickFollowsLink,
  middleClickRow,
  popOpenRowMenu,
} from '../../../core/view/open-row-modes.js';
import {
  clickOnThreadMark,
  renderRowThreadMark,
  ROW_THREAD_MARK_ROOM,
  rowThreadMarkStyles,
} from '../../../core/view/row-thread-mark.js';
import { wordingFrom } from '../../../core/utils/wording.js';
import type { KanbanColumn } from '../kanban-view-manager.js';
import type { KanbanViewUILogic } from './kanban-view-ui-logic.js';
import { openDetail, popCardMenu } from './menu.js';

/** How far the bubble slides when the pair shows: two 24px ops, 4px gaps. */
const CARD_OPS_SHIFT = 56;

const styles = css`
  affine-data-view-kanban-card {
    display: flex;
    position: relative;
    flex-direction: column;
    border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
    box-shadow: var(--affine-kanban-shadow);
    border-radius: 8px;
    transition: background-color 100ms ease-in-out;
    background-color: var(${unsafeCSS(ROW_COLOR_PROPERTY)}, transparent);
  }

  affine-data-view-kanban-card:hover {
    background-color: var(--affine-hover-color);
  }

  affine-data-view-kanban-card .card-header {
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  affine-data-view-kanban-card .card-header-title uni-lit {
    width: 100%;
  }

  .card-header.has-divider {
    border-bottom: 0.5px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
  }

  affine-data-view-kanban-card .card-header-title {
    font-size: var(--data-view-cell-text-size);
    line-height: var(--data-view-cell-text-line-height);
  }

  ${rowThreadMarkStyles}

  /* The discussion bubble (renderRowThreadMark): at rest where the pair
     shows, slid left by the pair's width when it shows; the title stops
     before it. */
  .card-thread {
    position: absolute;
    right: 8px;
    top: 8px;
  }
  affine-data-view-kanban-card:is(:hover, :has(.active)):has(.card-ops):not(
      :has([data-editing='true'])
    )
    .card-thread {
    --dv-row-ops-shift: ${unsafeCSS(CARD_OPS_SHIFT)}px;
  }
  affine-data-view-kanban-card:has(.dv-row-thread-mark) .card-header-title {
    padding-right: ${unsafeCSS(ROW_THREAD_MARK_ROOM)}px;
  }

  affine-data-view-kanban-card .card-header-icon {
    padding: 4px;
    background-color: var(--affine-background-secondary-color);
    display: flex;
    align-items: center;
    border-radius: 4px;
    width: max-content;
  }

  affine-data-view-kanban-card .card-header-icon svg {
    width: 16px;
    height: 16px;
    fill: var(--affine-icon-color);
    color: var(--affine-icon-color);
  }

  affine-data-view-kanban-card .card-body {
    display: flex;
    flex-direction: column;
    padding: 8px;
    gap: 4px;
  }

  affine-data-view-kanban-card:hover .card-ops {
    visibility: visible;
  }
  affine-data-view-kanban-card:has(.active) .card-ops {
    visibility: visible;
  }

  affine-data-view-kanban-card:has([data-editing='true']) .card-ops {
    visibility: hidden;
  }

  .card-ops {
    position: absolute;
    right: 8px;
    top: 8px;
    visibility: hidden;
    display: flex;
    gap: 4px;
    cursor: pointer;
  }

  .card-op {
    display: flex;
    position: relative;
    padding: 4px;
    border-radius: 4px;
    box-shadow: var(--affine-shadow-1);
    background-color: var(--affine-background-primary-color);
  }

  .card-op:hover:before {
    content: '';
    border-radius: 4px;
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    background-color: var(--affine-hover-color);
  }

  .card-op svg {
    fill: var(--affine-icon-color);
    color: var(--affine-icon-color);
    width: 16px;
    height: 16px;
  }
`;

export class KanbanCard extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = styles;

  private readonly clickEdit = (e: MouseEvent) => {
    e.stopPropagation();
    const selection = this.getSelection();
    if (selection) {
      openDetail(this.kanbanViewLogic, this.cardId, selection);
    }
  };

  private readonly clickMore = (e: MouseEvent) => {
    e.stopPropagation();
    const selection = this.getSelection();
    const ele = e.currentTarget as HTMLElement;
    if (selection) {
      selection.selection = {
        selectionType: 'card',
        cards: [
          {
            groupKey: this.groupKey,
            cardId: this.cardId,
          },
        ],
      };
      popCardMenu(
        this.kanbanViewLogic,
        popupTargetFromElement(ele),
        this.cardId,
        selection
      );
    }
  };

  private readonly contextMenu = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const selection = this.getSelection();
    if (selection) {
      selection.selection = {
        selectionType: 'card',
        cards: [
          {
            groupKey: this.groupKey,
            cardId: this.cardId,
          },
        ],
      };
      const target = e.target as HTMLElement;
      const ref = target.closest('affine-data-view-kanban-cell') ?? this;
      popCardMenu(
        this.kanbanViewLogic,
        popupTargetFromElement(ref),
        this.cardId,
        selection
      );
    }
  };

  private getSelection() {
    return this.kanbanViewLogic.selectionController;
  }

  private renderBody(columns: KanbanColumn[]) {
    if (columns.length === 0) {
      return '';
    }
    return html` <div class="card-body">
      ${repeat(
        columns,
        v => v.id,
        column => {
          if (this.view.isInHeader(column.id)) {
            return '';
          }
          return html` <affine-data-view-kanban-cell
            .contentOnly="${false}"
            data-column-id="${column.id}"
            .groupKey="${this.groupKey}"
            .column="${column}"
            .cardId="${this.cardId}"
            .kanbanViewLogic="${this.kanbanViewLogic}"
          ></affine-data-view-kanban-cell>`;
        }
      )}
    </div>`;
  }

  private renderHeader(columns: KanbanColumn[]) {
    if (!this.view.hasHeader(this.cardId)) {
      return '';
    }
    const classList = classMap({
      'card-header': true,
      'has-divider': columns.length > 0,
    });
    return html`
      <div class="${classList}">${this.renderTitle()} ${this.renderIcon()}</div>
    `;
  }

  private renderIcon() {
    const icon = this.view.getHeaderIcon(this.cardId);
    if (!icon) {
      return;
    }
    return html` <div class="card-header-icon">
      ${icon.cellGetOrCreate(this.cardId).value$.value}
    </div>`;
  }

  private renderOps() {
    if (this.view.readonly$.value) {
      return;
    }
    return html`
      <div class="card-ops">
        <div class="card-op" @click="${this.clickEdit}">
          ${CenterPeekIcon()}
        </div>
        <div class="card-op" @click="${this.clickMore}">
          ${MoreHorizontalIcon()}
        </div>
      </div>
    `;
  }

  private renderTitle() {
    const title = this.view.getHeaderTitle(this.cardId);
    if (!title) {
      return;
    }
    return html` <div class="card-header-title">
      <affine-data-view-kanban-cell
        .contentOnly="${true}"
        data-column-id="${title.id}"
        .kanbanViewLogic="${this.kanbanViewLogic}"
        .groupKey="${this.groupKey}"
        .column="${title}"
        .cardId="${this.cardId}"
      ></affine-data-view-kanban-cell>
    </div>`;
  }

  override connectedCallback() {
    super.connectedCallback();
    // A reader may still open a row the host opens (a page): opening writes
    // nothing. Captured, because every kanban cell (the title, each
    // property) stops the click it receives: a bubbling listener only heard
    // the margin. Attached whatever the view is now and decided at the
    // click, because `readonly$` flips without remounting the cards (a
    // right granted late, a lock lifted): writable, it returns at once and
    // leaves the editing gestures alone.
    this._disposables.addFromEvent(
      this,
      'click',
      e => {
        if (
          !this.view.readonly$.peek() ||
          !opensRowsWhenReadonly(this.view.manager.dataSource)
        ) {
          return;
        }
        // A link in a cell (a URL) is followed, not the row opened; the
        // discussion bubble opens the discussion alone.
        if (clickFollowsLink(e) || clickOnThreadMark(e)) return;
        this.kanbanViewLogic.root.openDetailPanel({
          view: this.view,
          rowId: this.cardId,
          newTab: isNewTabClick(e),
        });
      },
      { capture: true }
    );
    // The reader's other ways to open it, in a menu and with the middle button.
    this._disposables.addFromEvent(this, 'contextmenu', e => {
      if (!this.view.readonly$.peek()) return;
      const { root } = this.kanbanViewLogic;
      popOpenRowMenu(root, this.view, this.cardId, e, this);
    });
    const middleClick = (e: MouseEvent) => {
      if (!this.view.readonly$.peek()) return;
      middleClickRow(this.kanbanViewLogic.root, this.view, this.cardId, e);
    };
    this._disposables.addFromEvent(this, 'mousedown', middleClick);
    this._disposables.addFromEvent(this, 'auxclick', middleClick);
    if (this.view.readonly$.value) {
      return;
    }
    // Both stay attached when the view turns read-only without remounting
    // the card: the editing menu is not offered then, and a card selection
    // left from editing must not open the row a second time after the
    // read-only listener above.
    this._disposables.addFromEvent(this, 'contextmenu', e => {
      if (this.view.readonly$.peek()) return;
      this.contextMenu(e);
    });
    this._disposables.addFromEvent(this, 'click', e => {
      if (this.view.readonly$.peek()) return;
      if (e.shiftKey) {
        this.getSelection()?.shiftClickCard(e);
        return;
      }
      const selection = this.getSelection();
      const preSelection = selection?.selection;

      if (preSelection?.selectionType !== 'card') return;

      if (selection) {
        selection.selection = undefined;
      }
      this.kanbanViewLogic.root.openDetailPanel({
        view: this.view,
        rowId: this.cardId,
        newTab: isNewTabClick(e),
        onClose: () => {
          if (selection) {
            selection.selection = preSelection;
          }
        },
      });
    });
  }

  override render() {
    const columns = this.view.properties$.value.filter(
      v => !this.view.isInHeader(v.id)
    );
    this.style.border = this.isFocus$.value
      ? '1px solid var(--affine-primary-color)'
      : '';
    paintRowColor(this, viewRowColor(this.view, this.cardId));
    return html`
      ${this.renderHeader(columns)} ${this.renderBody(columns)}
      ${this.renderOps()}
      <div class="card-thread">
        ${renderRowThreadMark(
          this.kanbanViewLogic.root,
          this.view,
          this.cardId,
          wordingFrom(this)
        )}
      </div>
    `;
  }

  @property({ attribute: false })
  accessor cardId!: string;

  @property({ attribute: false })
  accessor groupKey!: string;

  isFocus$ = signal(false);

  @property({ attribute: false })
  accessor kanbanViewLogic!: KanbanViewUILogic;

  get view() {
    return this.kanbanViewLogic.view;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-data-view-kanban-card': KanbanCard;
  }
}
