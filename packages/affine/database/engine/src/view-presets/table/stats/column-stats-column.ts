import {
  menu,
  type MenuConfig,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { ArrowDownSmallIcon } from '@blocksuite/icons/lit';
import { ShadowlessElement } from '@labre/std';
import { Text } from '@labre/store';
import { autoPlacement, offset } from '@floating-ui/dom';
import { computed, signal } from '@preact/signals-core';
import { css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';

import type { Group } from '../../../core/group-by/trait.js';
import { VALUES_PENDING_MARK, viewValuesStatus } from '../../../core/index.js';
import {
  columnTotal,
  statsFunctionsOf,
} from '../../../core/statistics/column-total.js';
import type { TableProperty } from '../table-view-manager.js';
import { totalFormat, totalledCells } from './totalled-cells.js';
import { sayLabel, wordingFrom } from '../../../core/utils/wording.js';
import { DATA_VIEW_STATS_CALCULATE } from '../../../translations.js';
import { LINE_STYLE_NONE } from '@labre/affine-components/translations';

// The virtual table draws the same cell under its own tag.
const styles = css`
  affine-database-column-stats-cell,
  affine-database-virtual-column-stats-cell {
    display: block;
    flex-shrink: 0;
    /* The separator the header and the rows draw after each column. */
    padding-inline-end: 1px;
  }

  .stats-cell {
    transition: opacity 230ms ease;
    font-size: 12px;
    color: var(--affine-text-secondary-color);
    display: flex;
    opacity: 0;
    justify-content: flex-end;
    height: 100%;
    align-items: center;
    user-select: none;
  }

  affine-database-column-stats:hover .stats-cell,
  affine-database-virtual-column-stats:hover .stats-cell {
    opacity: 1;
  }

  .stats-cell[data-editable] {
    cursor: pointer;
  }

  .stats-cell[data-editable]:hover {
    background-color: var(--affine-hover-color);
  }

  .stats-cell[calculated='true'] {
    opacity: 1;
  }

  .stats-cell .content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    margin-inline: 5px;
  }

  .label {
    text-transform: uppercase;
    color: var(--affine-text-secondary-color);
  }

  .value {
    color: var(--affine-text-primary-color);
  }
`;

export class DatabaseColumnStatsCell extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = styles;

  @property({ attribute: false })
  accessor column!: TableProperty;

  /** The width its column is drawn at, which the frozen one may be cut to. */
  @property({ attribute: false })
  accessor width: number | undefined;

  cellValues$ = computed(() => {
    return totalledCells(this.column, this.group).map(
      cell => cell.jsonValue$.value
    );
  });

  groups$ = computed(() => {
    return statsFunctionsOf(this.column.dataType$.value);
  });

  /**
   * Whether the calculation may be picked. The view's right, not the
   * column's: a computed column takes a total too. A fallback view stores
   * none of its settings.
   */
  private readonly editable$ = computed(() => {
    const view = this.column.view;
    return !view.readonly$.value && !view.shownAsFallback$.value;
  });

  openMenu = (ev: MouseEvent) => {
    if (!this.editable$.peek()) return;
    const wording = wordingFrom(this);
    const menus: MenuConfig[] = Object.entries(this.groups$.value).map(
      ([group, funcs]) => {
        return menu.subMenu({
          name: sayLabel(wording, group, Object.values(funcs)[0]?.groupWording),
          options: {
            items: Object.values(funcs).map(func => {
              return menu.action({
                isSelected: func.type === this.column.statCalcOp$.value,
                name: sayLabel(
                  wording,
                  func.menuName ?? func.type,
                  func.menuWording
                ),
                select: () => {
                  this.column.updateStatCalcOp(func.type);
                },
              });
            }),
          },
        });
      }
    );
    popMenu(popupTargetFromElement(ev.currentTarget as HTMLElement), {
      options: {
        items: [
          menu.action({
            isSelected: !this.column.statCalcOp$.value,
            name: wording(LINE_STYLE_NONE),
            select: () => {
              this.column.updateStatCalcOp();
            },
          }),
          ...menus,
        ],
      },
      middleware: [
        autoPlacement({ allowedPlacements: ['top', 'bottom'] }),
        offset(10),
      ],
    });
  };

  values$ = signal<unknown[]>([]);

  statsResult$ = computed(() => {
    const meta = this.column.meta$.value;
    if (!meta) {
      return null;
    }
    const operation = this.column.statCalcOp$.value;
    const type = this.column.dataType$.value;
    if (!operation || !type) {
      return null;
    }
    const inputs = operation === 'count-all' ? [] : [this.column.id];
    if (this.group) inputs.push(this.group.property.id);
    const ready = viewValuesStatus(this.column.view, inputs) === 'ready';
    const dataSource = this.column.view.manager.dataSource;
    const total = columnTotal({
      operation,
      type,
      values: ready ? this.values$.value : [],
      isEmpty: value => meta.config.jsonValue.isEmpty({ value, dataSource }),
      wording: wordingFrom(this),
      ...totalFormat(this.column, this.group),
    });
    return total && !ready ? { ...total, value: VALUES_PENDING_MARK } : total;
  });

  subscriptionMap = new Map<unknown, () => void>();

  override connectedCallback(): void {
    super.connectedCallback();
    this.disposables.addFromEvent(this, 'click', this.openMenu);
    this.disposables.add(
      this.cellValues$.subscribe(values => {
        const map = new Map<unknown, () => void>();
        values.forEach(value => {
          if (value instanceof Text) {
            const unsub = this.subscriptionMap.get(value);
            if (unsub) {
              map.set(value, unsub);
              this.subscriptionMap.delete(value);
            } else {
              const f = () => {
                this.values$.value = [...this.cellValues$.value];
              };
              value.yText.observe(f);
              map.set(value, () => {
                value.yText.unobserve(f);
              });
            }
          }
        });
        this.subscriptionMap.forEach(unsub => {
          unsub();
        });
        this.subscriptionMap = map;
        this.values$.value = this.cellValues$.value;
      })
    );
    this.disposables.add(() => {
      this.subscriptionMap.forEach(unsub => {
        unsub();
      });
      this.subscriptionMap.clear();
    });
  }

  protected override render() {
    const editable = this.editable$.value;
    const style = {
      width: `${this.width ?? this.column.width$.value}px`,
    };
    return html` <div
      calculated="${!!this.column.statCalcOp$.value}"
      ?data-editable=${editable}
      style="${styleMap(style)}"
      class="stats-cell"
    >
      <div class="content">
        ${
          this.statsResult$.value
            ? html`
              <span class="label">${this.statsResult$.value.name}</span>
              <span class="value">${this.statsResult$.value.value} </span>
            `
            : editable
              ? html`${wordingFrom(this)(DATA_VIEW_STATS_CALCULATE)}
              ${ArrowDownSmallIcon()}`
              : nothing
        }
      </div>
    </div>`;
  }

  @property({ attribute: false })
  accessor group: Group | undefined = undefined;
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-database-column-stats-cell': DatabaseColumnStatsCell;
  }
}
