import { popupTargetFromElement } from '@labre/affine-components/context-menu';
import { OPEN_LABEL } from '@labre/affine-components/translations';
import { TOOLBAR_MORE } from '@labre/affine-shared/services';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { type BlockStdScope, ShadowlessElement, stdContext } from '@labre/std';
import { MoreHorizontalIcon } from '@blocksuite/icons/lit';
import { consume } from '@lit/context';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, nothing, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { html } from 'lit/static-html.js';

import { wordingOf } from '../../../core/utils/wording.js';
import {
  paintRowColor,
  ROW_COLOR_PROPERTY,
  viewRowColor,
} from '../../../core/view/color-rules.js';
import {
  DIVIDER_WIDTH,
  drawnWidth,
  frozenColumn,
  frozenColumnStyle,
} from '../freeze.js';
import { cellDivider } from '../styles.js';
import { popMobileRowMenu } from './menu.js';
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
import type { MobileTableViewUILogic } from './table-view-ui-logic.js';

/** The "Open" chip's widest drawing. */
const OPEN_CHIP_MAX_WIDTH = 60;
/** The drawn "..." op, and the gap between the two ops. */
const MORE_OP_WIDTH = 24;
const OPS_GAP = 4;
/** The ops' inset from the row's right end, and the air left of them. */
const OPS_INSET = 8;
const OPS_AIR = 4;

/** The room the title cell reserves for its ops ("Open" and "..."). */
export const ROW_OPEN_WIDTH =
  OPEN_CHIP_MAX_WIDTH + OPS_GAP + MORE_OP_WIDTH + OPS_INSET + OPS_AIR;

/** How long a finger rests on a row before its menu opens. */
export const ROW_LONG_PRESS_MS = 500;

/** A finger that travels further is scrolling, not pressing. */
const LONG_PRESS_SLOP = 8;

/**
 * A row of the phone table (P7, "Bases éditables sur mobile", after Notion's
 * phone table). A tap on a cell edits it; the title column carries an "Open"
 * chip that opens the row through the root's detail panel, the path of the
 * desktop row's open button; its "..." and a long press open the row menu
 * (open, discuss, delete).
 *
 * Up to 0.54 the title cell carried two floating ops (open and "...") drawn
 * over the end of the title. The chip reserves its room instead, and the
 * "..." moved to the long press so deleting a row stays possible on a phone.
 * The long press went unseen (labre recette of the 4.5.0: no way to discuss
 * a row), so the "..." is back beside the chip, in the room it reserves.
 */
export class MobileTableRow extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  // Touch targets are 44px tall (B5, ADR 0035 §1): the row, and the chip
  // through an invisible hit area, so it keeps its drawn size.
  static override styles = [
    rowThreadMarkStyles,
    css`
      .mobile-table-row {
        width: 100%;
        display: flex;
        flex-direction: row;
        border-bottom: 1px solid
          ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        position: relative;
        min-height: 44px;
        background-color: var(${unsafeCSS(ROW_COLOR_PROPERTY)}, transparent);
        -webkit-touch-callout: none;
      }

      /* A long press opens the row menu, not a text selection; an edited cell
       keeps its own. */
      .mobile-table-row mobile-table-cell:not([data-editing='true']) {
        -webkit-user-select: none;
        user-select: none;
      }

      .mobile-row-ops {
        position: absolute;
        top: 10px;
        right: 8px;
        display: flex;
        gap: 4px;
      }

      /* A read-only host may hide the Open chip, or all row actions.
         Only visible controls take space inside the frozen title. */
      .mobile-row-title[data-readonly] > mobile-table-cell {
        flex: 1;
        min-width: 0;
      }

      .mobile-row-title[data-readonly] > .mobile-row-ops {
        position: static;
        flex: none;
        margin-top: 10px;
      }

      .mobile-row-title[data-readonly] > .mobile-row-ops > :last-child {
        margin-right: 8px;
      }

      .mobile-row-more {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        box-sizing: border-box;
        border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        border-radius: 4px;
        background-color: var(--affine-background-primary-color);
        color: ${unsafeCSS(cssVarV2.icon.primary)};
        font-size: 16px;
        cursor: pointer;
      }

      .mobile-row-open {
        position: relative;
        display: flex;
        align-items: center;
        height: 24px;
        max-width: 60px;
        padding: 0 6px;
        box-sizing: border-box;
        border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        border-radius: 4px;
        background-color: var(--affine-background-primary-color);
        color: ${unsafeCSS(cssVarV2.text.secondary)};
        font-size: 12px;
        font-weight: 500;
        line-height: 20px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        cursor: pointer;
      }

      .mobile-row-open::after,
      .mobile-row-more::after {
        content: '';
        position: absolute;
        inset: -10px -4px;
      }

      .mobile-row-title:has(mobile-table-cell[data-editing='true'])
        .mobile-row-ops {
        display: none;
      }

      /* The ops hide while the title is edited: their room goes back to
         the editor, which kept about 60px of a phone title (labre#1321).
         The room is an inline style, hence the priority. */
      .mobile-row-title mobile-table-cell[data-editing='true'] {
        padding-right: 0 !important;
      }
    `,
  ];

  /** Absent outside an editor host: the wordings read English. */
  @consume({ context: stdContext })
  accessor std!: BlockStdScope;

  private pressTimer: ReturnType<typeof setTimeout> | undefined;

  private pressOrigin: { x: number; y: number } | undefined;

  /** A long press fired: the click the finger's release makes is eaten. */
  private pressFired = false;

  private readonly cancelPress = () => {
    clearTimeout(this.pressTimer);
    this.pressTimer = undefined;
    this.pressOrigin = undefined;
  };

  private readonly openRow = (e: MouseEvent) => {
    e.stopPropagation();
    this.tableViewLogic.root.openDetailPanel({
      view: this.view,
      rowId: this.rowId,
    });
  };

  private readonly moreRow = (e: MouseEvent) => {
    e.stopPropagation();
    popMobileRowMenu(
      popupTargetFromElement(e.currentTarget as HTMLElement),
      this.rowId,
      this.tableViewLogic,
      this.view,
      wordingOf(this.std)
    );
  };

  get groupKey() {
    return this.closest('affine-data-view-table-group')?.group?.key;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.classList.add('mobile-table-row');
    this.disposables.add(this.cancelPress);
    this.disposables.addFromEvent(this, 'pointerdown', (e: PointerEvent) => {
      this.pressFired = false;
      this.cancelPress();
      const { root } = this.tableViewLogic;
      const readonly = this.view.readonly$.value;
      // Read now: the event has no path left when the timer fires.
      if (
        readonly &&
        (clickFollowsLink(e) ||
          !openRowModeActions(root, this.view, this.rowId).length)
      ) {
        return;
      }
      this.pressOrigin = { x: e.clientX, y: e.clientY };
      this.pressTimer = setTimeout(() => {
        this.cancelPress();
        this.pressFired = true;
        if (readonly) {
          popOpenRowMenu(root, this.view, this.rowId, e, this);
          return;
        }
        popMobileRowMenu(
          popupTargetFromElement(this),
          this.rowId,
          this.tableViewLogic,
          this.view,
          wordingOf(this.std)
        );
      }, ROW_LONG_PRESS_MS);
    });
    this.disposables.addFromEvent(this, 'pointermove', (e: PointerEvent) => {
      const origin = this.pressOrigin;
      if (!origin) return;
      const moved = Math.hypot(e.clientX - origin.x, e.clientY - origin.y);
      if (moved > LONG_PRESS_SLOP) this.cancelPress();
    });
    this.disposables.addFromEvent(this, 'pointerup', this.cancelPress);
    this.disposables.addFromEvent(this, 'pointercancel', this.cancelPress);
    // Android opens its own menu on a long press; the row's is the one, except
    // on a reader's link, where the row opens none.
    this.disposables.addFromEvent(this, 'contextmenu', (e: Event) => {
      if (this.view.readonly$.value && clickFollowsLink(e)) return;
      e.preventDefault();
    });
    this.disposables.addFromEvent(
      this,
      'click',
      (e: MouseEvent) => {
        if (!this.pressFired) return;
        this.pressFired = false;
        e.stopPropagation();
        e.preventDefault();
      },
      { capture: true }
    );
  }

  protected override render(): unknown {
    const view = this.view;
    paintRowColor(this, viewRowColor(view, this.rowId));
    const openLabel = wordingOf(this.std)(OPEN_LABEL);
    const moreLabel = wordingOf(this.std)(TOOLBAR_MORE);
    const root = this.tableViewLogic.root;
    const thread = renderRowThreadMark(
      root,
      view,
      this.rowId,
      wordingOf(this.std)
    );
    // Only editable rows overlay their actions on the title.
    const readonly = view.readonly$.value;
    const frozen = this.tableViewLogic.frozen$.value;
    const titleRoom =
      ROW_OPEN_WIDTH + (thread === nothing ? 0 : ROW_THREAD_MARK_ROOM);
    return html`
      ${repeat(
        view.properties$.value,
        v => v.id,
        (column, i) => {
          const isTitle =
            column.view.mainProperties$.value.titleColumn === column.id;
          const fitActions = isTitle && readonly;
          const isFrozen = frozen.lefts.has(column.id);
          const width = `${drawnWidth(frozen, column)}px`;
          return html`
            <div
              class="${isFrozen ? frozenColumn : ''} ${isTitle ? 'mobile-row-title' : ''}"
              ?data-frozen=${isFrozen}
              ?data-readonly=${fitActions}
              style=${styleMap({
                display: 'flex',
                // Its ops are placed in it, frozen or not.
                position: isTitle && !isFrozen ? 'relative' : undefined,
                ...frozenColumnStyle(frozen, column.id),
                width: fitActions
                  ? `calc(${width} + ${DIVIDER_WIDTH}px)`
                  : undefined,
              })}
            >
              <mobile-table-cell
                class="mobile-table-cell"
                style=${styleMap({
                  // Frozen alone, it is capped to half the table (#803).
                  width: fitActions ? undefined : width,
                  border: i === 0 ? 'none' : undefined,
                  // Room for the "Open" chip drawn over its right end.
                  paddingRight:
                    isTitle && !readonly ? `${titleRoom}px` : undefined,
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
              </mobile-table-cell>
              ${
                isTitle
                  ? html`<div class="mobile-row-ops">
                    ${thread}
                    <div
                      class="mobile-row-open"
                      data-testid="dv-row-open"
                      role="button"
                      aria-label="${openLabel}"
                      @click="${this.openRow}"
                    >
                      ${openLabel}
                    </div>
                    ${
                      readonly
                        ? nothing
                        : html`<div
                          class="mobile-row-more"
                          data-testid="dv-row-more"
                          role="button"
                          aria-label="${moreLabel}"
                          @click="${this.moreRow}"
                        >
                          ${MoreHorizontalIcon()}
                        </div>`
                    }
                  </div>`
                  : nothing
              }
              <div class="${cellDivider}"></div>
            </div>
          `;
        }
      )}
      <div class="database-cell add-column-button"></div>
    `;
  }

  @property({ attribute: false })
  accessor tableViewLogic!: MobileTableViewUILogic;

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
    'mobile-table-row': MobileTableRow;
  }
}
