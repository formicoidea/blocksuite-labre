import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { IS_MOBILE } from '@labre/global/env';
import { ArrowDownSmallIcon, PlusIcon } from '@blocksuite/icons/lit';
import { type BlockStdScope, stdContext } from '@labre/std';
import { consume } from '@lit/context';
import { css, html, nothing } from 'lit';

import { type Wording, wordingOf } from '../../../../core/utils/wording.js';
import { NewRowMenuOpenerKey } from '../../../../core/view-manager/new-row-menu-opener.js';
import { WidgetBase } from '../../../../core/widget/widget-base.js';
import {
  DATA_VIEW_NEW_PAGE,
  DATA_VIEW_NEW_RECORD,
  DATA_VIEW_ROWS_LOCKED,
} from '../../../../translations.js';
import { activateOnEnterOrSpace } from '../../keyboard.js';

const styles = css`
  .new-record {
    font-weight: 500;
  }

  /* A finger needs 44px: the host's touch-target floor (P7). */
  @media (pointer: coarse) {
    .new-record {
      min-height: 44px;
    }
  }

  /* On a phone, a blue "+" as Notion draws it: 32px drawn, 44px to touch. */
  .new-record-phone {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    margin: 6px;
    padding: 0;
    border: none;
    border-radius: 8px;
    background-color: ${unsafeCSSVarV2('button/primary')};
    color: ${unsafeCSSVarV2('button/pureWhiteText')};
    font-size: 20px;
    cursor: pointer;
  }

  .new-record-phone::after {
    content: '';
    position: absolute;
    inset: -6px;
  }

  .new-record-phone svg {
    color: inherit;
  }

  .new-record svg {
    font-size: 20px;
    color: ${unsafeCSSVarV2('icon/primary')};
  }

  .new-record-locked {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: ${unsafeCSSVarV2('text/disable')};
    font-size: 14px;
    cursor: not-allowed;
  }

  .new-record-phone.new-record-locked {
    padding: 0;
    background-color: ${unsafeCSSVarV2('button/disable')};
  }

  .new-record-locked svg {
    color: inherit;
  }

  /* A split button only when the host offers a menu beside "New"
     (NewRowMenuOpenerKey): without it, the single button above. */
  .new-record-split {
    display: flex;
    align-items: stretch;
  }

  .new-record-split .new-record {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }

  .new-record-split .new-record-more {
    border-left: none;
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
    padding: 4px;
  }

  @media (pointer: coarse) {
    .new-record-split .new-record,
    .new-record-split .new-record-more {
      min-height: 44px;
    }

    .new-record-split .new-record-more {
      min-width: 44px;
      justify-content: center;
    }
  }
`;

export class DataViewHeaderToolsAddRow extends WidgetBase {
  static override styles = styles;

  private readonly onAddNewRecord = () => {
    if (this.readonly$.value || this.view.rowsLocked$.value) return;
    this.dataViewLogic.addRow?.('start');
  };

  private readonly onOpenMenu = (event: MouseEvent) => {
    event.stopPropagation();
    if (this.readonly$.value || this.view.rowsLocked$.value) return;
    this.view
      .serviceGet(NewRowMenuOpenerKey)
      ?.open(event.currentTarget as HTMLElement, this.view.id);
  };

  /** Absent outside an editor host: the wordings read English. */
  @consume({ context: stdContext })
  accessor std!: BlockStdScope;

  private get readonly$() {
    return this.view.readonly$;
  }

  /**
   * The host locked new rows of this source (ADR 0035 amendment of
   * 2026-10-29): "New" stays where it was, disabled, with the reason, and
   * its menu (the host's templates) goes, since applying one adds a row.
   */
  private renderLocked(wording: Wording) {
    const hint = wording(DATA_VIEW_ROWS_LOCKED);
    return html`<button
      class="${IS_MOBILE ? 'new-record-phone' : 'new-record'} new-record-locked"
      data-testid="dv-tools-new-row-locked"
      aria-disabled="true"
      aria-label="${hint}"
      title="${hint}"
    >
      ${PlusIcon()}${
        IS_MOBILE
          ? nothing
          : html`<span style="font-weight: 500"
            >${wording(DATA_VIEW_NEW_RECORD)}</span
          >`
      }
    </button>`;
  }

  override render() {
    if (this.readonly$.value) {
      return;
    }
    const wording = wordingOf(this.std);
    if (this.view.rowsLocked$.value) return this.renderLocked(wording);
    const button = IS_MOBILE
      ? html`<button
          class="new-record-phone"
          data-testid="dv-tools-new-row"
          aria-label="${wording(DATA_VIEW_NEW_PAGE)}"
          title="${wording(DATA_VIEW_NEW_PAGE)}"
          @click="${this.onAddNewRecord}"
        >
          ${PlusIcon()}
        </button>`
      : html` <data-view-component-button
          class="affine-database-toolbar-item new-record"
          role="button"
          tabindex="0"
          @keydown="${activateOnEnterOrSpace}"
          .onClick="${this.onAddNewRecord}"
          .icon="${PlusIcon()}"
          .text="${html`<span style="font-weight: 500"
            >${wording(DATA_VIEW_NEW_RECORD)}</span
          >`}"
        >
        </data-view-component-button>`;
    const opener = this.view.serviceGet(NewRowMenuOpenerKey);
    if (!opener || opener.canOpen?.(this.view.id) === false) return button;
    const label = opener.label();
    return html`<div class="new-record-split">
      ${button}
      <data-view-component-button
        class="affine-database-toolbar-item new-record-more"
        data-testid="database-new-record-more"
        role="button"
        tabindex="0"
        aria-haspopup="menu"
        @keydown="${activateOnEnterOrSpace}"
        aria-label="${label}"
        title="${label}"
        .onClick="${this.onOpenMenu}"
        .icon="${ArrowDownSmallIcon()}"
      >
      </data-view-component-button>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'data-view-header-tools-add-row': DataViewHeaderToolsAddRow;
  }
}
