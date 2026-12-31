import { popupTargetFromElement } from '@labre/affine-components/context-menu';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import { CenterPeekIcon, MoreHorizontalIcon } from '@blocksuite/icons/lit';
import { ShadowlessElement } from '@labre/std';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, nothing, unsafeCSS } from 'lit';
import { property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { repeat } from 'lit/directives/repeat.js';
import { html } from 'lit/static-html.js';

import {
  paintRowColor,
  ROW_COLOR_PROPERTY,
  viewRowColor,
} from '../../../core/view/color-rules.js';
import type { KanbanColumn } from '../kanban-view-manager.js';
import type { MobileKanbanViewUILogic } from './kanban-view-ui-logic.js';
import { popCardMenu } from './menu.js';
import {
  clickFollowsLink,
  openRowModeActions,
  popOpenRowMenu,
} from '../../../core/view/open-row-modes.js';
import {
  renderRowThreadMark,
  ROW_THREAD_MARK_ROOM,
  rowThreadMarkStyles,
} from '../../../core/view/row-thread-mark.js';
import { wordingFrom } from '../../../core/utils/wording.js';

/** The room the two ops take over the title: two 24px ops, their 20px gap and
 * the 8px inset, less the header's own 8px padding. */
const CARD_OPS_ROOM = 68;
/** The gap between the ops, and before them the discussion bubble. */
const CARD_OPS_GAP = 20;

const styles = css`
  mobile-kanban-card {
    display: flex;
    position: relative;
    flex-direction: column;
    border: 0.5px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
    box-shadow: var(--affine-kanban-shadow);
    border-radius: 8px;
    background-color: var(${unsafeCSS(ROW_COLOR_PROPERTY)}, transparent);
  }

  .mobile-card-header {
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .mobile-card-header-title uni-lit {
    width: 100%;
  }

  .mobile-card-header.has-divider {
    border-bottom: 0.5px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
  }

  .mobile-card-header-title {
    font-size: var(--data-view-cell-text-size);
    line-height: var(--data-view-cell-text-line-height);
  }

  /* The two ops stay drawn over the card's top right: a long title stops
     before them (labre recette of the 4.5.0). Two 24px ops, their 20px gap
     and the 8px inset, less the header's own 8px padding. */
  mobile-kanban-card:has(.mobile-card-op) .mobile-card-header-title {
    padding-right: ${unsafeCSS(CARD_OPS_ROOM)}px;
  }

  ${rowThreadMarkStyles}

  /* With a discussion bubble beside them, the title also leaves its room. */
  mobile-kanban-card:has(.dv-row-thread-mark) .mobile-card-header-title {
    padding-right: ${unsafeCSS(
      CARD_OPS_ROOM + CARD_OPS_GAP + ROW_THREAD_MARK_ROOM
    )}px;
  }
  mobile-kanban-card:not(:has(.mobile-card-op)):has(.dv-row-thread-mark)
    .mobile-card-header-title {
    padding-right: ${unsafeCSS(ROW_THREAD_MARK_ROOM)}px;
  }

  .mobile-card-header-icon {
    padding: 4px;
    background-color: var(--affine-background-secondary-color);
    display: flex;
    align-items: center;
    border-radius: 4px;
    width: max-content;
    font-size: 16px;
    color: ${unsafeCSSVarV2('icon/primary')};
  }

  .mobile-card-body {
    display: flex;
    flex-direction: column;
    padding: 8px;
    gap: 4px;
  }

  mobile-kanban-card:has([data-editing='true']) .card-ops {
    visibility: hidden;
  }

  .mobile-card-ops {
    position: absolute;
    right: 8px;
    top: 8px;
    display: flex;
    gap: 20px;
  }

  .mobile-card-op {
    display: flex;
    position: relative;
    padding: 4px;
    border-radius: 4px;
    box-shadow: var(--affine-shadow-1);
    background-color: var(--affine-background-primary-color);
    font-size: 16px;
    color: ${unsafeCSSVarV2('icon/primary')};
  }

  /* A 44px touch target around the drawn 24px op (B5, ADR 0035 §1). */
  .mobile-card-op::after {
    content: '';
    position: absolute;
    inset: -10px;
  }
`;

export class MobileKanbanCard extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = styles;

  private readonly clickCenterPeek = (e: MouseEvent) => {
    e.stopPropagation();
    this.openCard();
  };

  /**
   * A tap on a phone's card opens its row, the path of the open button, as on
   * Notion's phone board (P7); its "..." keeps the card's menu.
   */
  private readonly openCard = () => {
    this.kanbanViewLogic.root.openDetailPanel({
      view: this.view,
      rowId: this.cardId,
    });
  };

  override connectedCallback() {
    super.connectedCallback();
    this.disposables.addFromEvent(this, 'click', e => {
      if (!clickFollowsLink(e)) this.openCard();
    });
  }

  private readonly clickMore = (e: MouseEvent) => {
    e.stopPropagation();
    const button = e.currentTarget as HTMLElement;
    const { root } = this.kanbanViewLogic;
    if (this.view.readonly$.value) {
      popOpenRowMenu(root, this.view, this.cardId, e, button);
      return;
    }
    popCardMenu(
      popupTargetFromElement(button),
      this.groupKey,
      this.cardId,
      this.kanbanViewLogic
    );
  };

  private renderBody(columns: KanbanColumn[]) {
    if (columns.length === 0) {
      return '';
    }
    return html` <div class="mobile-card-body">
      ${repeat(
        columns,
        v => v.id,
        column => {
          if (this.view.isInHeader(column.id)) {
            return '';
          }
          return html` <mobile-kanban-cell
            .contentOnly="${false}"
            data-column-id="${column.id}"
            .groupKey="${this.groupKey}"
            .column="${column}"
            .cardId="${this.cardId}"
            .kanbanViewLogic="${this.kanbanViewLogic}"
          ></mobile-kanban-cell>`;
        }
      )}
    </div>`;
  }

  private renderHeader(columns: KanbanColumn[]) {
    if (!this.view.hasHeader(this.cardId)) {
      return '';
    }
    const classList = classMap({
      'mobile-card-header': true,
      'mobile-has-divider': columns.length > 0,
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
    return html` <div class="mobile-card-header-icon">
      ${icon.cellGetOrCreate(this.cardId).value$.value}
    </div>`;
  }

  private renderOps() {
    // The discussion bubble stays drawn on a phone, beside the ops (there is
    // no hover), read-only included.
    const thread = renderRowThreadMark(
      this.kanbanViewLogic.root,
      this.view,
      this.cardId,
      wordingFrom(this)
    );
    const { root } = this.kanbanViewLogic;
    if (
      this.view.readonly$.value &&
      !openRowModeActions(root, this.view, this.cardId).length
    ) {
      return thread === nothing
        ? nothing
        : html`<div class="mobile-card-ops">${thread}</div>`;
    }
    return html`
      <div class="mobile-card-ops">
        ${thread}
        <div class="mobile-card-op" @click="${this.clickCenterPeek}">
          ${CenterPeekIcon()}
        </div>
        <div class="mobile-card-op" @click="${this.clickMore}">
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
    return html` <div class="mobile-card-header-title">
      <mobile-kanban-cell
        .contentOnly="${true}"
        data-column-id="${title.id}"
        .groupKey="${this.groupKey}"
        .column="${title}"
        .cardId="${this.cardId}"
        .kanbanViewLogic="${this.kanbanViewLogic}"
      ></mobile-kanban-cell>
    </div>`;
  }

  override render() {
    const columns = this.view.properties$.value.filter(
      v => !this.view.isInHeader(v.id)
    );
    paintRowColor(this, viewRowColor(this.view, this.cardId));
    return html`
      ${this.renderHeader(columns)} ${this.renderBody(columns)}
      ${this.renderOps()}
    `;
  }

  @property({ attribute: false })
  accessor cardId!: string;

  @property({ attribute: false })
  accessor groupKey!: string;

  @state()
  accessor isFocus = false;

  @property({ attribute: false })
  accessor kanbanViewLogic!: MobileKanbanViewUILogic;

  get view() {
    return this.kanbanViewLogic.view;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'mobile-kanban-card': MobileKanbanCard;
  }
}
