import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { PlusIcon } from '@blocksuite/icons/lit';
import { type BlockStdScope, ShadowlessElement, stdContext } from '@labre/std';
import {
  activateOnEnterOrSpace,
  keyboardOpener,
  popupTargetReturningFocus,
} from '../../../widget-presets/tools/keyboard.js';
import { consume } from '@lit/context';
import { css, nothing, type TemplateResult } from 'lit';
import { property, query } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { html } from 'lit/static-html.js';

import {
  canOpenNewPropertyMenu,
  popNewPropertyMenu,
  whenPropertyShown,
} from '../../../core/common/property-menu.js';
import { wordingOf } from '../../../core/utils/wording.js';
import {
  DATA_VIEW_NEW_PROPERTY,
  DATA_VIEW_PROPERTY_TYPE,
} from '../../../translations.js';
import { cellDivider } from '../styles.js';
import type { TableSingleView } from '../table-view-manager.js';
import type { MobileTableColumnHeader } from './column-header.js';
import {
  mobileFrozenTitleWidth,
  mobileStickyTitle,
} from './table-view-style.js';

export class MobileTableHeader extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    .mobile-table-add-column {
      font-size: 18px;
      color: ${unsafeCSSVarV2('icon/primary')};
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 44px;
      min-height: 44px;
      cursor: pointer;
    }
  `;

  /** Absent outside an editor host: the wordings read English. */
  @consume({ context: stdContext })
  accessor std!: BlockStdScope;

  /**
   * "+" opens the type picker first, as the computer header does (#706):
   * on a phone `popMenu` draws it as a sheet, and dismissing the sheet
   * creates nothing. Once a type is picked the property is added and ITS
   * "Property settings" sheet opens, with the name field. Up to 4.7 the
   * "+" added a Multi-select at once (#760); up to 0.54 the sheet opened on
   * the previous last property, and up to 4.1 too early for a host that
   * applies the add asynchronously (whenPropertyShown).
   */
  private readonly _onAddColumn = (e: MouseEvent) => {
    if (!canOpenNewPropertyMenu(this.tableViewManager)) return;
    const wording = wordingOf(this.std);
    popNewPropertyMenu(
      popupTargetReturningFocus(
        e.currentTarget as HTMLElement,
        keyboardOpener(e)
      ),
      this.tableViewManager,
      {
        includeWorkspace: true,
        title: wording(DATA_VIEW_PROPERTY_TYPE),
        wording,
        onAdd: id => {
          whenPropertyShown(this.tableViewManager, id, () => {
            Array.from(
              this.querySelectorAll<MobileTableColumnHeader>(
                'mobile-table-column-header'
              )
            )
              .find(header => header.column.id === id)
              ?.editTitle();
          });
        },
      }
    );
  };

  override render() {
    return html`
      ${this.renderGroupHeader?.()}
      <div class="mobile-table-header mobile-table-row">
        ${repeat(
          this.tableViewManager.properties$.value,
          column => column.id,
          (column, index) => {
            const isTitle =
              this.tableViewManager.mainProperties$.value.titleColumn ===
              column.id;
            // Frozen, the title is capped like its row cells (#803).
            const style = styleMap({
              width: isTitle
                ? mobileFrozenTitleWidth(column.width$.value)
                : `${column.width$.value}px`,
              border: index === 0 ? 'none' : undefined,
            });
            return html`
              <div
                class="${isTitle ? mobileStickyTitle : ''}"
                style="display: flex;"
              >
                <mobile-table-column-header
                  style="${style}"
                  data-column-id="${column.id}"
                  data-column-index="${index}"
                  class="mobile-table-cell"
                  .column="${column}"
                  .tableViewManager="${this.tableViewManager}"
                ></mobile-table-column-header>
                <div class="${cellDivider}" style="height: auto;"></div>
              </div>
            `;
          }
        )}
        ${
          !canOpenNewPropertyMenu(this.tableViewManager)
            ? nothing
            : html`<div
              @click="${this._onAddColumn}"
              @keydown="${activateOnEnterOrSpace}"
              tabindex="0"
              aria-haspopup="menu"
              class="mobile-table-add-column"
              data-testid="dv-table-add-property"
              role="button"
              aria-label="${wordingOf(this.std)(DATA_VIEW_NEW_PROPERTY)}"
            >
              ${PlusIcon()}
            </div>`
        }
        <div class="scale-div" style="width: 1px;height: 1px;"></div>
      </div>
    `;
  }

  @property({ attribute: false })
  accessor renderGroupHeader: (() => TemplateResult) | undefined;

  @query('.scale-div')
  accessor scaleDiv!: HTMLDivElement;

  @property({ attribute: false })
  accessor tableViewManager!: TableSingleView;
}

declare global {
  interface HTMLElementTagNameMap {
    'mobile-table-header': MobileTableHeader;
  }
}
