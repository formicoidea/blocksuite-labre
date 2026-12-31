import {
  menu,
  popFilterableSimpleMenu,
  type PopupTarget,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { TOOLBAR_MORE, translateKey } from '@labre/affine-shared/services';
import { OPEN_LABEL } from '@labre/affine-components/translations';
import type { ChromeWording } from '@labre/affine-shared/services';
import type { UniComponent } from '@labre/affine-shared/types';
import type { InsertToPosition } from '@labre/affine-shared/utils';
import { IS_MOBILE } from '@labre/global/env';
import {
  CenterPeekIcon,
  DeleteIcon,
  ExpandFullIcon,
  MoreHorizontalIcon,
  MoveLeftIcon,
  MoveRightIcon,
} from '@blocksuite/icons/lit';
import type { BlockStdScope } from '@labre/std';
import { stdContext } from '@labre/std';
import { consume } from '@lit/context';
import { signal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, unsafeCSS } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { renderCellStatus } from '../../core/component/cell-status/cell-status.js';
import { GroupTitle } from '../../core/group-by/group-title.js';
import { firstDrawnRow } from '../../core/group-by/locate-row.js';
import {
  hideGroupAction,
  renderGroupToggle,
} from '../../core/group-by/group-visibility.js';
import type { Group } from '../../core/group-by/trait.js';
import { deleteRowsAsked } from '../../core/utils/delete-rows.js';
import { isNewTabClick } from '../../core/utils/new-tab-click.js';
import type { Wording } from '../../core/utils/wording.js';
import { discussRowAction } from '../../core/view/discuss-row.js';
import {
  clickFollowsLink,
  middleClickRow,
  openRowEntries,
  openRowModeActions,
  popOpenRowMenu,
} from '../../core/view/open-row-modes.js';
import {
  DATA_VIEW_CARD_DELETE,
  DATA_VIEW_CARD_EXPAND,
  DATA_VIEW_ROW_DELETE,
  DATA_VIEW_ROW_EXPAND,
  DATA_VIEW_ROW_INSERT_AFTER,
  DATA_VIEW_ROW_INSERT_BEFORE,
} from '../../translations.js';
import { renderUniLit } from '../../core/utils/uni-component/uni-component.js';
import {
  DataViewUIBase,
  DataViewUILogicBase,
} from '../../core/view/data-view-base.js';
import type { Property } from '../../core/view-manager/property.js';
import type { Row } from '../../core/view-manager/row.js';
import type { FlatSingleView } from './flat-view-manager.js';
import {
  renderRowThreadMark,
  ROW_THREAD_MARK_ROOM,
  rowThreadMarkStyles,
} from '../../core/view/row-thread-mark.js';

/** How far the bubble slides when the pair shows: two 24px ops, 4px gaps. */
const FLAT_OPS_SHIFT = 56;

/**
 * The UI logic both ungrouped presets share. Neither has a selection model of
 * its own: a cell edits through the cell host (`dv-standalone-cell`), with the
 * very renderer and popups a table cell mounts, and a click anywhere else on
 * a card or a row opens the row through the root's detail panel, the path
 * the table's and the kanban's open buttons take. Grouped (B8), each group
 * draws under the table's group header; drag and drop of rows between groups
 * is not offered: a row changes group by editing its value.
 *
 * The title is drawn read-only, so a click on it opens the row; the one row
 * named by `editingTitleimport {
  popFilterableSimpleMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { translateKey } from '@labre/affine-shared/services';
import { OPEN_LABEL } from '@labre/affine-components/translations';
import type { ChromeWording } from '@labre/affine-shared/services';
import type { UniComponent } from '@labre/affine-shared/types';
import type { InsertToPosition } from '@labre/affine-shared/utils';
import { IS_MOBILE } from '@labre/global/env';
import { CenterPeekIcon } from '@blocksuite/icons/lit';
import type { BlockStdScope } from '@labre/std';
import { stdContext } from '@labre/std';
import { consume } from '@lit/context';
import { signal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, unsafeCSS } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { renderCellStatus } from '../../core/component/cell-status/cell-status.js';
import { GroupTitle } from '../../core/group-by/group-title.js';
import { firstDrawnRow } from '../../core/group-by/locate-row.js';
import {
  hideGroupAction,
  renderGroupToggle,
} from '../../core/group-by/group-visibility.js';
import type { Group } from '../../core/group-by/trait.js';
import { isNewTabClick } from '../../core/utils/new-tab-click.js';
import { renderUniLit } from '../../core/utils/uni-component/uni-component.js';
import {
  DataViewUIBase,
  DataViewUILogicBase,
} from '../../core/view/data-view-base.js';
import type { Property } from '../../core/view-manager/property.js';
import type { Row } from '../../core/view-manager/row.js';
import type { FlatSingleView } from './flat-view-manager.js';

 draws it editable, which is how "New" and the
 * page title's Enter put a title in editing (`editTitle`).
 */
export abstract class FlatViewUILogic<
  View extends FlatSingleView = FlatSingleView,
> extends DataViewUILogicBase<View> {
  ui$ = signal<FlatViewUI | undefined>(undefined);

  /** The row whose title is drawn editable, while it edits. */
  readonly editingTitle$ = signal<string | undefined>(undefined);

  clearSelection = () => {};

  /**
   * The page title's Enter (ADR 0035 B13): the first card's or row's title
   * in editing, top of the first unfolded group. Writes nothing.
   */
  focusFirstCell = () => {
    const view = this.view;
    const first = firstDrawnRow(view.groupTrait, view.rows$.peek());
    if (first) this.editTitle(first.rowId);
  };

  showIndicator = (_evt: MouseEvent) => false;

  hideIndicator = () => {};

  moveTo = (_id: string, _evt: MouseEvent) => {};

  /**
   * "New" adds the row and puts its title in editing, as a table's "New
   * record" does: it no longer opens the row (product owner, recette
   * P3-15). On a phone, where a card's values are edited in the row page
   * (P7), it still opens it.
   */
  addRow = (position: InsertToPosition, groupKey?: string) => {
    if (this.view.readonly$.value) return;
    const rowId = this.view.rowAdd(position, groupKey);
    if (!rowId) return rowId;
    if (IS_MOBILE) this.openRow(rowId);
    else this.editTitle(rowId);
    return rowId;
  };

  /** Draws the title of `rowId` editable and opens its editor. */
  editTitle(rowId: string) {
    if (IS_MOBILE || this.view.readonly$.peek()) return;
    const titleId = this.view.titleProperty$.peek()?.id;
    if (!titleId) return;
    this.editingTitle$.value = rowId;
    // Once the row is drawn and its title re-rendered editable.
    requestAnimationFrame(() => {
      const ui = this.ui$.peek();
      ui?.updateComplete
        .then(() => {
          const row = [
            ...ui.querySelectorAll<HTMLElement>('[data-row-id]'),
          ].find(element => element.dataset.rowId === rowId);
          const cell = [
            ...(row?.querySelectorAll('dv-standalone-cell') ?? []),
          ].find(element => element.dataset.propertyId === titleId);
          if (cell) cell.edit();
          else this.editingTitle$.value = undefined;
        })
        .catch(console.error);
    });
  }

  abstract override renderer: UniComponent<unknown>;

  /** A Ctrl/Cmd click asks the host for a new tab (ADR 0035 §9a). */
  openRow = (rowId: string, newTab = false) => {
    this.root.openDetailPanel({ view: this.view, rowId, newTab });
  };
}

export abstract class FlatViewUI<
  Logic extends FlatViewUILogic = FlatViewUILogic,
> extends DataViewUIBase<Logic> {
  override connectedCallback() {
    super.connectedCallback();
    this.logic.ui$.value = this;
    this.disposables.add(() => {
      if (this.logic.ui$.peek() === this) this.logic.ui$.value = undefined;
    });
  }

  /** Absent outside an editor (a unit test): the wordings read English. */
  @consume({ context: stdContext })
  accessor std!: BlockStdScope;

  protected wording([key, fallback]: ChromeWording) {
    return this.std ? translateKey(this.std, key, fallback) : fallback;
  }

  protected get view() {
    return this.logic.view;
  }

  /**
   * One property's value, drawn and edited by the cell renderer a table cell
   * mounts. `readonly` draws the value only and lets a click through to the
   * card or row, which is how the title opens its row. On a phone every value
   * is drawn so: a tap on a card or a row opens it, its values are edited in
   * the row page (P7, after Notion's phone gallery and list).
   */
  protected renderCell(property: Property, rowId: string, readonly = false) {
    const view = this.view;
    const logic = this.logic;
    const titleEditing =
      readonly &&
      logic.editingTitle$.value === rowId &&
      view.titleProperty$.value?.id === property.id;
    const cell = property.cellGetOrCreate(rowId);
    // As a table cell: a value not yet hydrated mounts no renderer, so nothing
    // can be edited over it (ADR 0035 §9e).
    const status = renderCellStatus(cell);
    if (status) {
      return html`<span data-property-id="${property.id}">${status}</span>`;
    }
    return html`<dv-standalone-cell
      data-property-id="${property.id}"
      .cell="${cell}"
      .readonly="${
        (readonly && !titleEditing) ||
        IS_MOBILE ||
        view.readonly$.value ||
        property.readonly$.value
      }"
      .onEditingChange="${(editing: boolean) => {
        view.lockRows(editing);
        if (!editing && logic.editingTitle$.peek() === rowId) {
          logic.editingTitle$.value = undefined;
        }
      }}"
    ></dv-standalone-cell>`;
  }

  /** How the menu names what it acts on: a gallery's card, a list's row. */
  protected readonly rowNoun: FlatRowNoun = 'row';

  /**
   * The pair a table row and a kanban card show on hover, open and "⋯"
   * (labre recette of 2026-11-25: one access whatever the view). "⋯" opens
   * {@link popFlatRowMenu}; read-only, it is drawn for the ways to open the
   * row the host lists, and offers them alone.
   */
  protected renderRowOps(rowId: string, groupKey?: string) {
    const openLabel = this.wording(OPEN_LABEL);
    const moreLabel = this.wording(TOOLBAR_MORE);
    const { root } = this.logic;
    const readonly = this.view.readonly$.value;
    return html`<div class="dv-flat-ops">
        <button
          class="dv-flat-op dv-flat-open"
          data-testid="dv-flat-open"
          aria-label="${openLabel}"
          title="${openLabel}"
          @click="${(event: MouseEvent) => {
            event.stopPropagation();
            this.logic.openRow(rowId, isNewTabClick(event));
          }}"
        >
          ${CenterPeekIcon()}
        </button>
        ${
          readonly && !openRowModeActions(root, this.view, rowId).length
            ? nothing
            : html`<button
              class="dv-flat-op"
              data-testid="dv-flat-row-menu"
              aria-label="${moreLabel}"
              title="${moreLabel}"
              aria-haspopup="menu"
              @click="${(event: MouseEvent) => {
                event.stopPropagation();
                const button = event.currentTarget as HTMLElement;
                if (readonly) {
                  popOpenRowMenu(root, this.view, rowId, event, button);
                  return;
                }
                popFlatRowMenu(
                  this.logic,
                  popupTargetFromElement(button),
                  rowId,
                  groupKey,
                  pair => this.wording(pair),
                  this.rowNoun
                );
              }}"
            >
              ${MoreHorizontalIcon()}
            </button>`
        }
      </div>
      <div class="dv-flat-thread">
        ${renderRowThreadMark(this.logic.root, this.view, rowId, pair =>
          this.wording(pair)
        )}
      </div>`;
  }

  protected renderHeaderWidget() {
    const headerWidget = this.logic.headerWidget;
    if (!headerWidget) return nothing;
    return renderUniLit(headerWidget, { dataViewLogic: this.logic });
  }

  /**
   * The view's rows through `renderBody`: once, or once per visible group
   * under its header, then the hidden groups (B8, PRD REQ-DB-13 and 16). A
   * folded group keeps its header only.
   */
  protected renderGrouped(renderBody: (rows: Row[], group?: Group) => unknown) {
    const trait = this.view.groupTrait;
    const groups = trait.visibleGroups$.value;
    if (!groups) return renderBody(this.view.rows$.value);
    return html`${repeat(
      groups,
      group => group.key,
      group => this.renderGroup(group, renderBody)
    )} <dv-hidden-groups .groupTrait="${trait}"></dv-hidden-groups>`;
  }

  private renderGroup(
    group: Group,
    renderBody: (rows: Row[], group?: Group) => unknown
  ) {
    const collapsed = group.manager.collapsed$(group.key).value;
    const wording = (pair: ChromeWording) => this.wording(pair);
    return html`<section
      class="dv-flat-group"
      data-testid="dv-flat-group"
      data-group-key="${group.key}"
    >
      <div class="dv-flat-group-header">
        ${renderGroupToggle(group, wording)}
        <div class="dv-flat-group-title">
          ${GroupTitle(group, {
            readonly: this.view.readonly$.value,
            clickAdd: () => this.logic.addRow('start', group.key),
            clickOps: (event: MouseEvent) => {
              popFilterableSimpleMenu(
                popupTargetFromElement(event.currentTarget as HTMLElement),
                [hideGroupAction(group, wording)]
              );
            },
          })}
        </div>
      </div>
      ${collapsed ? nothing : renderBody(group.rows, group)}
    </section>`;
  }

  protected readonly onRowClick = (event: MouseEvent) => {
    const rowId = (event.currentTarget as HTMLElement).dataset.rowId;
    if (!rowId || clickFollowsLink(event)) return;
    this.logic.openRow(rowId, isNewTabClick(event));
  };

  protected readonly onRowMiddleClick = (event: MouseEvent) => {
    const row = (event.currentTarget as HTMLElement).closest<HTMLElement>(
      '[data-row-id]'
    );
    if (!row?.dataset.rowId) return;
    middleClickRow(this.logic.root, this.view, row.dataset.rowId, event);
  };
}

export type FlatRowNoun = 'row' | 'card';

/**
 * A gallery card's or a list row's menu, the table row's and the kanban
 * card's entries: open, discuss, insert before and after (in the row's
 * group, the new row's title in editing, as "New" does), delete.
 */
export const popFlatRowMenu = (
  logic: FlatViewUILogic,
  target: PopupTarget,
  rowId: string,
  groupKey: string | undefined,
  wording: Wording,
  noun: FlatRowNoun = 'row'
) => {
  const view = logic.view;
  const rotated = (icon: unknown) =>
    html`<div style="transform: rotate(90deg);display:flex;align-items:center;">
      ${icon}
    </div>`;
  popFilterableSimpleMenu(target, [
    ...openRowEntries(
      logic.root,
      view,
      rowId,
      menu.action({
        name: wording(
          noun === 'card' ? DATA_VIEW_CARD_EXPAND : DATA_VIEW_ROW_EXPAND
        ),
        prefix: ExpandFullIcon(),
        select: () => {
          logic.openRow(rowId);
        },
      })
    ),
    discussRowAction(logic.root, view, rowId, wording),
    menu.group({
      name: '',
      items: [
        menu.action({
          name: wording(DATA_VIEW_ROW_INSERT_BEFORE),
          hide: () => view.rowsLocked$.value,
          prefix: rotated(MoveLeftIcon()),
          select: () => {
            logic.addRow({ id: rowId, before: true }, groupKey);
          },
        }),
        menu.action({
          name: wording(DATA_VIEW_ROW_INSERT_AFTER),
          hide: () => view.rowsLocked$.value,
          prefix: rotated(MoveRightIcon()),
          select: () => {
            logic.addRow({ id: rowId, before: false }, groupKey);
          },
        }),
      ],
    }),
    menu.group({
      name: '',
      items: [
        menu.action({
          name: wording(
            noun === 'card' ? DATA_VIEW_CARD_DELETE : DATA_VIEW_ROW_DELETE
          ),
          hide: () => view.rowsDeleteLocked$.value,
          class: { 'delete-item': true },
          prefix: DeleteIcon(),
          select: () => {
            deleteRowsAsked(view, [rowId]);
          },
        }),
      ],
    }),
  ]);
};

/** The group header both presets draw, the table's title and count. */
export const flatGroupStyles = css`
  .dv-flat-group {
    display: flex;
    flex-direction: column;
    padding-top: 8px;
  }

  .dv-flat-group-header {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 32px;
  }

  .dv-flat-group-title {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 8px;
    min-width: 0;
    overflow: hidden;
  }

  .dv-flat-group-header:hover .group-header-op,
  .dv-flat-group-header:focus-within .group-header-op {
    visibility: visible;
    opacity: 1;
  }

  @media (pointer: coarse) {
    .dv-flat-group-header {
      min-height: 44px;
    }
  }
`;

/**
 * The open and "⋯" pair both presets draw, shown on hover or keyboard focus.
 */
export const flatOpenButtonStyles = css`
  ${rowThreadMarkStyles}

  /* The discussion bubble (renderRowThreadMark): at rest where the pair
     shows, and slid left by the pair's width when it shows. */
  .dv-flat-thread {
    position: absolute;
    top: 6px;
    right: 6px;
  }

  :is(:hover, :focus-within) > .dv-flat-thread {
    --dv-row-ops-shift: ${unsafeCSS(FLAT_OPS_SHIFT)}px;
  }

  /* The title stops before the bubble. */
  :has(> .dv-flat-thread .dv-row-thread-mark) > .dv-gallery-card-title {
    padding-right: ${unsafeCSS(ROW_THREAD_MARK_ROOM)}px;
  }

  .dv-flat-ops {
    position: absolute;
    top: 6px;
    right: 6px;
    display: flex;
    gap: 4px;
    visibility: hidden;
  }

  .dv-flat-op {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
    border-radius: 4px;
    background-color: var(--affine-background-primary-color);
    color: var(--affine-icon-color);
    cursor: pointer;
  }

  .dv-flat-op svg {
    width: 16px;
    height: 16px;
  }

  /* Its menu is open: hidden, the button could not take the focus back. */
  .dv-flat-op.active {
    visibility: visible;
  }

  .dv-flat-op:focus-visible {
    visibility: visible;
    outline: 2px solid
      var(--affine-focus-ring-color, var(--affine-primary-color));
    outline-offset: 1px;
  }

  @media (hover: hover) {
    .dv-flat-op:hover {
      background-color: var(--affine-hover-color);
    }
  }
`;
