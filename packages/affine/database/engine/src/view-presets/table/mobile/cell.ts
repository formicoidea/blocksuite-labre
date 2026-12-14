import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import { ShadowlessElement } from '@labre/std';
import { computed, effect, signal } from '@preact/signals-core';
import { css } from 'lit';
import { property } from 'lit/decorators.js';

import {
  type CellRenderProps,
  type DataViewCellLifeCycle,
  renderCellStatus,
  renderUniLit,
} from '../../../core/index.js';
import { TableViewAreaSelection } from '../selection';
import type { TableProperty } from '../table-view-manager.js';
import type { MobileTableViewUILogic } from './table-view-ui-logic.js';
import { cellWrapStyles } from '../wrap.js';

export class MobileTableCell extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = [
    css`
      mobile-table-cell {
        display: flex;
        align-items: start;
        width: 100%;
        height: 100%;
        border: none;
        outline: none;
      }

      mobile-table-cell * {
        box-sizing: border-box;
      }

      mobile-table-cell uni-lit > *:first-child {
        padding: 6px;
      }
    `,
    cellWrapStyles('mobile-table-cell'),
  ];

  private readonly _cell = signal<DataViewCellLifeCycle>();

  @property({ attribute: false })
  accessor column!: TableProperty;

  @property({ attribute: false })
  accessor rowId!: string;

  cell$ = computed(() => {
    return this.column.cellGetOrCreate(this.rowId);
  });

  isSelectionEditing$ = computed(() => {
    const selection = this.tableViewLogic.selection$.value;
    if (selection?.selectionType !== 'area') {
      return false;
    }
    if (selection.groupKey !== this.groupKey) {
      return false;
    }
    if (selection.focus.columnIndex !== this.columnIndex) {
      return false;
    }
    if (selection.focus.rowIndex !== this.rowIndex) {
      return false;
    }
    return selection.isEditing;
  });

  selectCurrentCell = (editing: boolean) => {
    if (this.view.readonly$.value) {
      return;
    }
    // Called on the logic, never detached: `setSelection` is a method of
    // `DataViewUILogicBase`, and up to 0.54 a detached call threw on every
    // tap, so no cell of a phone table ever entered editing.
    const logic = this.tableViewLogic;
    const viewId = logic.view.id;
    if (viewId) {
      if (editing && this.cell?.beforeEnterEditMode() === false) {
        return;
      }
      logic.setSelection({
        viewId,
        type: 'table',
        ...TableViewAreaSelection.create({
          groupKey: this.groupKey,
          focus: {
            rowIndex: this.rowIndex,
            columnIndex: this.columnIndex,
          },
          isEditing: editing,
        }),
      });
    }
  };

  get cell(): DataViewCellLifeCycle | undefined {
    return this._cell.value;
  }

  private get groupKey() {
    return this.closest('mobile-table-group')?.group?.key;
  }

  /**
   * A cell scrolled under the frozen title would be edited out of sight
   * (#803): it scrolls the table until it sits beside the title, which the
   * scroller's `scroll-padding-left` reserves. The title itself (the row's
   * `.mobile-row-title`) is frozen and never scrolls.
   *
   * A covered cell aligns to the start, never to the nearest edge: a column
   * wider than the room beside the title is larger than the scrollport, and
   * `nearest` then picks an edge from where the scroll started, which can
   * leave the cell's start under the title.
   */
  private revealBesideFrozenTitle() {
    if (!this.isConnected || this.closest('.mobile-row-title')) return;
    const title =
      this.closest('mobile-table-row')?.querySelector('.mobile-row-title');
    const covered =
      !!title &&
      this.getBoundingClientRect().left < title.getBoundingClientRect().right;
    this.scrollIntoView({
      inline: covered ? 'start' : 'nearest',
      block: 'nearest',
    });
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.column.readonly$.value) return;
    this.disposables.add(
      effect(() => {
        const isEditing = this.isSelectionEditing$.value;
        if (isEditing && !this.isEditing$.peek()) {
          this.isEditing$.value = true;
          const cell = this._cell.value;
          requestAnimationFrame(() => {
            this.revealBesideFrozenTitle();
            cell?.afterEnterEditingMode();
          });
        } else if (!isEditing && this.isEditing$.peek()) {
          this._cell.value?.beforeExitEditingMode();
          this.isEditing$.value = false;
        }
      })
    );
    this.disposables.addFromEvent(this, 'click', () => {
      if (!this.isEditing$.value) {
        this.selectCurrentCell(!this.column.readonly$.value);
        return;
      }
      // A cell left editing without the focus (Escape, a tap elsewhere, the
      // keyboard dismissed) takes it back on a tap, wherever the finger
      // lands in it: up to 5.3 the tap did nothing and what was typed next
      // was lost (labre#1321). A tap already in the editor keeps its caret.
      // Entering again is safe: every picker cell opens its picker once.
      if (!this.contains(document.activeElement)) {
        this._cell.value?.afterEnterEditingMode();
      }
    });
  }

  override render() {
    const renderer = this.column.renderer$.value;
    if (!renderer) {
      return;
    }
    const { view } = renderer;
    const status = renderCellStatus(this.cell$.value);
    if (status) return status;
    this.view.lockRows(this.isEditing$.value);
    this.dataset['editing'] = `${this.isEditing$.value}`;
    this.dataset['wrap'] = `${this.column.wrap$.value}`;
    const props: CellRenderProps = {
      cell: this.cell$.value,
      isEditing$: this.isEditing$,
      selectCurrentCell: this.selectCurrentCell,
    };

    return renderUniLit(view, props, {
      ref: this._cell,
      style: {
        display: 'contents',
      },
    });
  }

  @property({ attribute: false })
  accessor columnId!: string;

  @property({ attribute: false })
  accessor columnIndex!: number;

  isEditing$ = signal(false);

  @property({ attribute: false })
  accessor rowIndex!: number;

  @property({ attribute: false })
  accessor tableViewLogic!: MobileTableViewUILogic;

  get view() {
    return this.tableViewLogic.view;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'mobile-table-cell': MobileTableCell;
  }
}
