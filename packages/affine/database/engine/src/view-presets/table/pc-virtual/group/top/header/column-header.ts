import {
  activateOnEnterOrSpace,
  keyboardOpener,
  popupTargetReturningFocus,
} from '../../../../../../widget-presets/tools/keyboard.js';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { PlusIcon } from '@blocksuite/icons/lit';
import { ShadowlessElement } from '@labre/std';
import { nothing } from 'lit';
import { property, query } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { html } from 'lit/static-html.js';

import {
  drawnWidth,
  frozenColumn,
  frozenHeaderStyle,
  frozenSurface,
} from '../../../../freeze';
import { tableStyle } from '../../../../pc/table-view-style';
import { cellDivider } from '../../../../styles';
import type { VirtualTableViewUILogic } from '../../../table-view-ui-logic';
import * as styles from './column-header-css';
import {
  canOpenNewPropertyMenu,
  popNewPropertyMenu,
  whenPropertyShown,
} from '../../../../../../core/common/property-menu.js';
import { wordingFrom } from '../../../../../../core/utils/wording.js';
import {
  DATA_VIEW_NEW_PROPERTY,
  DATA_VIEW_PROPERTY_TYPE,
} from '../../../../../../translations.js';
export class VirtualTableHeader extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  /** "+" as the classic table draws it (`DatabaseColumnHeader`). */
  private readonly _onAddColumn = (e: MouseEvent) => {
    if (!canOpenNewPropertyMenu(this.tableViewManager)) return;
    const ele = e.currentTarget as HTMLElement;
    const wording = wordingFrom(ele);
    popNewPropertyMenu(
      popupTargetReturningFocus(ele, keyboardOpener(e)),
      this.tableViewManager,
      {
        includeWorkspace: true,
        title: wording(DATA_VIEW_PROPERTY_TYPE),
        wording,
        onAdd: id => {
          whenPropertyShown(this.tableViewManager, id, () => {
            ele.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            this.openPropertyMenuById(id);
          });
        },
      }
    );
  };

  openPropertyMenuById = (id: string) => {
    const column = this.querySelectorAll('virtual-database-header-column');
    for (const item of column) {
      if (item.dataset.columnId === id) {
        item.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        item.editTitle();
        return;
      }
    }
  };

  private get readonly() {
    return this.tableViewManager.readonly$.value;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.classList.add(styles.columnHeaderContainer);
  }

  override render() {
    const frozen = this.tableViewLogic.frozen$.value;
    return html`
      <div class="${styles.columnHeader} database-row">
        ${
          this.readonly
            ? nothing
            : html`<div
              class="${tableStyle.leftToolBarStyle} ${frozen.end ? frozenSurface : ''}"
              style="z-index: 2;"
            ></div>`
        }
        ${repeat(
          this.tableViewManager.properties$.value,
          column => column.id,
          (column, index) => {
            const style = styleMap({
              width: `${drawnWidth(frozen, column)}px`,
              border: index === 0 ? 'none' : undefined,
              scrollMarginInlineStart: frozen.lefts.has(column.id)
                ? undefined
                : `${frozen.end}px`,
            });
            return html`
              <div
                class="${frozen.lefts.has(column.id) ? frozenColumn : ''}"
                style="${styleMap(frozenHeaderStyle(frozen, column.id))}"
              >
                <virtual-database-header-column
                  style="${style}"
                  data-column-id="${column.id}"
                  data-column-index="${index}"
                  class="${styles.column} ${styles.cell}"
                  .column="${column}"
                  .tableViewLogic="${this.tableViewLogic}"
                ></virtual-database-header-column>
                <div class="${cellDivider}" style="height: auto;"></div>
              </div>
            `;
          }
        )}
        ${
          !canOpenNewPropertyMenu(this.tableViewManager)
            ? // The column keeps its place, so the header stays aligned.
              html`<div class="${styles.headerAddColumnButton}"></div>`
            : html`<div
              @click="${this._onAddColumn}"
              @keydown="${activateOnEnterOrSpace}"
              tabindex="0"
              aria-haspopup="menu"
              class="${styles.headerAddColumnButton}"
              data-testid="dv-table-add-column"
              role="button"
              aria-label="${wordingFrom(this)(DATA_VIEW_NEW_PROPERTY)}"
            >
              ${PlusIcon()}
            </div>`
        }
        <div class="scale-div" style="width: 1px;height: 1px;"></div>
      </div>
    `;
  }

  @query('.scale-div')
  accessor scaleDiv!: HTMLDivElement;

  @property({ attribute: false })
  accessor tableViewLogic!: VirtualTableViewUILogic;

  get tableViewManager() {
    return this.tableViewLogic.view;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'virtual-table-header': VirtualTableHeader;
  }
}
