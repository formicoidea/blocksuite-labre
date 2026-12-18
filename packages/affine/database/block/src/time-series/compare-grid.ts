import {
  menu,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { LoadingIcon } from '@labre/affine-components/icons';
import {
  type Property,
  renderCellStatus,
  renderUniLit,
  type SingleView,
} from '@labre/affine-database-engine';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { ShadowlessElement } from '@labre/std';
import {
  ArrowDownSmallIcon,
  HistoryIcon,
  MinusIcon,
} from '@blocksuite/icons/lit';
import { type ReadonlySignal, signal } from '@preact/signals-core';
import { css, html, nothing, unsafeCSS } from 'lit';
import { property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import { COMPARE_GRID_WORDINGS as W } from './compare-grid-wordings.js';
import { periodText } from './format.js';
import {
  type SeriesComparisonTable,
  type SeriesComparisonTableRow,
  type SeriesViewState,
  comparisonColumns,
  shownPeriod,
} from './host.js';
import { OUTCOME_WORDING, type SeriesChrome } from './new-period-panel.js';
import {
  DATABASE_SERIES_COMPARE_CHANGE,
  DATABASE_SERIES_COMPARE_NO_MEASURE,
} from './translations.js';

/** The table's own metrics (`view-presets/table/consts.ts`), by value. */
const COLUMN_WIDTH = 180;
const COLUMN_MIN_WIDTH = 100;
const HEADER_HEIGHT = 34;
const GROUP_HEIGHT = 22;
const LEFT_BAR = 24;
const ADD_COLUMN_WIDTH = 40;
/**
 * The 1px divider the table draws after each column, kept as a width but
 * never painted: the grid is read-only, and a read-only table is told from an
 * editable one by its column separators alone (PO rule of 2026-12-17; the
 * table's own side is `readonlyTableDividers`, `view-presets/table/styles.ts`).
 */
const DIVIDER = 1;
const EMPTY_MARK = '—';
/** Every event by which a renderer could write, stopped before it. */
const BLOCKED = [
  'click',
  'dblclick',
  'keydown',
  'keyup',
  'beforeinput',
  'paste',
  'cut',
  'drop',
] as const;
/**
 * The table's one-line rule (`cellWrapStyles`, `view-presets/table/wrap.ts`,
 * not exported): only what holds text clips, the rest draws as in the table.
 */
const CLIPPED = unsafeCSS(
  ':is(rich-text, affine-database-link-cell, .affine-select-cell-container)'
);

type Column = {
  readonly kind: 'cell' | 'shown' | 'compared' | 'change';
  readonly property: Property;
};

type Texts = { readonly shown: string; readonly compared: string };

/**
 * How a change reads, set on its cell as `data-change`: `up` and `down`
 * are tinted, `zero` is not, `none` is an empty measure on either side and
 * `absent` a row the compared reading does not hold, both neutral (never
 * red, never a zero).
 */
export type ChangeKind = 'up' | 'down' | 'zero' | 'none' | 'absent';

export function changeKind(
  values: SeriesComparisonTableRow | undefined
): ChangeKind {
  if (values === undefined || values.inCompared === false) return 'absent';
  const { change } = values;
  if (change === null || change === undefined) return 'none';
  if (change > 0) return 'up';
  return change < 0 ? 'down' : 'zero';
}

/** A table's column width, whatever the view: 180px where it has none. */
const widthOf = (p: Property) =>
  (p as Partial<{ width$: ReadonlySignal<number> }>).width$?.value ??
  COLUMN_WIDTH;

/** A table column's « Wrap text », off where the view has none. */
const wrapOf = (p: Property) =>
  (p as Partial<{ wrap$: ReadonlySignal<boolean> }>).wrap$?.value ?? false;

/**
 * A view column keeps its table width. The two readings grow to their whole
 * date, never under the property's width so they read as a pair, and the
 * change to its short title: the grid scrolls only when that cannot fit.
 */
const track = ({ kind, property: p }: Column) => {
  const width = widthOf(p) + DIVIDER;
  if (kind === 'cell') return `${width}px`;
  const min = kind === 'change' ? COLUMN_MIN_WIDTH + DIVIDER : width;
  return `minmax(${min}px, max-content)`;
};

const NOT_EDITING = signal(false);

/**
 * The comparison of two readings drawn as the table itself (PO recette of
 * Dashboard V3: a second, smaller grid above the table read as another
 * object). While a table view compares, the block draws this instead of the
 * table (`viewPlaceholder`), under the same header; stopping the comparison
 * in the capsule brings the table back, editable.
 *
 * One grid, read-only: the view's visible columns in its order and widths,
 * its rows as filtered, sorted and searched (`view.rows$`), each cell drawn
 * by its own renderer in the table's cell box (one 35px line unless the
 * column wraps), never in editing and out of reach of a pointer, a key or a
 * paste, so no gesture writes. The compared property takes three columns in
 * its place: the shown reading's value, the compared one, and the change,
 * shown minus compared. Their headers carry the two dates whole, the
 * property's name only when several can be compared (PO recette: « Quant…
 * Dec 15, 2… » could not be told from « Quanti… Dec 8, 20… »). An empty
 * measure is a dash, a row the compared reading does not hold says
 * « Absent », and a zero is a zero. With several variable numbers, the
 * shown column's header picks which one.
 *
 * ponytail: the rows of a grouped table are drawn flat, in the view's order;
 * the numbers use `Intl` with the host's locale, not the property's own
 * format (currency, percent), until that formatter is exported.
 */
export class DatabaseSeriesCompareGrid extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    affine-series-compare-grid {
      display: block;
      font-family: var(--affine-font-family);
    }
    affine-series-compare-grid * {
      box-sizing: border-box;
    }
    affine-series-compare-grid .scg-scroll {
      overflow-x: auto;
      padding-bottom: 4px;
    }
    /* One set of tracks for every row (subgrid): a reading's column is as
       wide as its header's date, in the header and in each row alike.
       max-content, not fit-content: a narrow page scrolls the grid
       instead of cutting the dates again. */
    affine-series-compare-grid .scg-grid {
      display: grid;
      width: max-content;
      min-width: 100%;
    }
    affine-series-compare-grid .scg-row {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
      border-bottom: 1px solid ${unsafeCSSVarV2('layer/insideBorder/border')};
    }
    affine-series-compare-grid .scg-head {
      height: ${HEADER_HEIGHT}px;
      border-top: 1px solid ${unsafeCSSVarV2('layer/insideBorder/border')};
      background-color: var(--affine-background-primary-color);
      user-select: none;
    }
    affine-series-compare-grid .scg-th,
    affine-series-compare-grid .scg-td {
      min-width: 0;
      overflow: hidden;
      border-right: ${DIVIDER}px solid transparent;
    }
    affine-series-compare-grid .scg-th {
      display: flex;
      align-items: center;
      gap: 6px;
      height: 100%;
      padding: 6px;
      font: inherit;
      font-size: 14px;
      color: var(--affine-text-secondary-color);
      background: transparent;
      border-top: none;
      border-bottom: none;
      border-left: none;
      text-align: left;
      white-space: nowrap;
    }
    affine-series-compare-grid button.scg-th {
      cursor: pointer;
    }
    affine-series-compare-grid button.scg-th:hover,
    affine-series-compare-grid button.scg-th[aria-expanded='true'] {
      background: var(--affine-hover-color);
    }
    affine-series-compare-grid button.scg-th:focus-visible {
      outline: 2px solid
        var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -2px;
    }
    affine-series-compare-grid .scg-icon {
      flex: none;
      display: flex;
      align-items: center;
      padding: 2px;
      border-radius: 4px;
      font-size: 18px;
      color: ${unsafeCSSVarV2('database/textSecondary')};
    }
    affine-series-compare-grid .scg-icon svg {
      width: 18px;
      height: 18px;
    }
    affine-series-compare-grid .scg-name,
    affine-series-compare-grid .scg-period {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    affine-series-compare-grid .scg-name {
      flex: 0 1 auto;
      font-weight: 500;
    }
    affine-series-compare-grid .scg-period {
      flex: 0 1 auto;
      font-variant-numeric: tabular-nums;
    }
    /* The shown reading is the table's own; the compared one recedes. */
    affine-series-compare-grid [data-column-kind='shown'] .scg-period {
      font-weight: 500;
      color: var(--affine-text-primary-color);
    }
    affine-series-compare-grid .scg-filler {
      min-width: ${ADD_COLUMN_WIDTH}px;
    }
    /* The table's cell (\`dv-table-view-cell-container\`): values at the top,
       a title on one line unless its column wraps. */
    affine-series-compare-grid .scg-td {
      display: flex;
      align-items: stretch;
      min-height: ${HEADER_HEIGHT}px;
    }
    affine-series-compare-grid .scg-value {
      display: flex;
      align-items: start;
      width: 100%;
      pointer-events: none;
    }
    affine-series-compare-grid .scg-value uni-lit > *:first-child {
      padding: 6px;
    }
    affine-series-compare-grid .scg-value[data-wrap='false'] uni-lit ${CLIPPED},
    affine-series-compare-grid
      .scg-value[data-wrap='false']
      uni-lit
      ${CLIPPED}
      * {
      white-space: nowrap !important;
      text-wrap: nowrap !important;
      text-overflow: ellipsis;
      overflow: hidden;
      flex-wrap: nowrap;
      min-width: 0;
      max-width: 100%;
    }
    affine-series-compare-grid .scg-value[data-wrap='false'] .select-selected {
      flex-shrink: 0;
    }
    affine-series-compare-grid
      .scg-value[data-wrap='true']
      affine-database-text-cell
      span {
      white-space: normal;
      overflow-wrap: anywhere;
    }
    affine-series-compare-grid .scg-number {
      display: flex;
      justify-content: flex-end;
      width: 100%;
      padding: 6px;
      font-size: var(--data-view-cell-text-size, 14px);
      line-height: var(--data-view-cell-text-line-height, 22px);
      color: var(--affine-text-primary-color);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    affine-series-compare-grid .scg-none {
      color: var(--affine-text-secondary-color);
    }
    /* Where to look: the compared reading's column on the secondary surface,
       from its group label down, and a tint only on a change that moved,
       its sign kept in the text (PO recette of 2026-12-17). */
    affine-series-compare-grid .scg-group {
      height: ${GROUP_HEIGHT}px;
      border-top: 1px solid ${unsafeCSSVarV2('layer/insideBorder/border')};
      border-bottom: none;
      background-color: var(--affine-background-primary-color);
      user-select: none;
    }
    affine-series-compare-grid .scg-group + .scg-head {
      border-top: none;
    }
    affine-series-compare-grid .scg-group-label {
      display: flex;
      align-items: flex-end;
      min-width: 0;
      padding: 0 6px;
      overflow: hidden;
      border-right: ${DIVIDER}px solid transparent;
      font-size: 12px;
      line-height: 18px;
      font-weight: 500;
      color: var(--affine-text-secondary-color);
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    affine-series-compare-grid [data-column-kind='compared'],
    affine-series-compare-grid [data-group-kind='compared'] {
      background-color: var(--affine-background-secondary-color);
    }
    affine-series-compare-grid .scg-td[data-change='up'] {
      background-color: ${unsafeCSSVarV2('layer/background/success')};
    }
    affine-series-compare-grid .scg-td[data-change='up'] .scg-number {
      color: ${unsafeCSSVarV2('text/highlight/fg/green')};
    }
    affine-series-compare-grid .scg-td[data-change='down'] {
      background-color: ${unsafeCSSVarV2('layer/background/error')};
    }
    affine-series-compare-grid .scg-td[data-change='down'] .scg-number {
      color: ${unsafeCSSVarV2('text/highlight/fg/red')};
    }
    affine-series-compare-grid .scg-absent {
      font-style: italic;
    }
    affine-series-compare-grid .scg-error {
      margin: 4px 0;
      font-size: 12px;
      color: var(--affine-error-color);
    }
  `;

  @property({ attribute: false })
  accessor chrome!: SeriesChrome;

  @property({ attribute: false })
  accessor series!: SeriesViewState;

  @property({ attribute: false })
  accessor view!: SingleView;

  @state()
  accessor propertyId: string | undefined = undefined;

  @state()
  accessor result: SeriesComparisonTable | 'loading' | 'failed' | null = null;

  private asked = '';

  private candidates(): Property[] {
    return comparisonColumns(this.view, this.series);
  }

  override willUpdate() {
    const candidates = this.candidates();
    if (!candidates.some(p => p.id === this.propertyId)) {
      this.propertyId = candidates[0]?.id;
    }
    const key = JSON.stringify([
      this.series.shownId,
      this.series.compareId,
      this.series.revision,
      this.series.periods,
      this.propertyId,
    ]);
    if (key === this.asked) return;
    this.asked = key;
    if (this.propertyId === undefined) return;
    void this.load(key, this.propertyId);
  }

  private async load(key: string, propertyId: string) {
    this.result = 'loading';
    try {
      const result = await this.chrome.host.compare(
        this.chrome.ref,
        propertyId
      );
      if (key === this.asked) this.result = result;
    } catch (error) {
      console.error(error);
      if (key === this.asked) this.result = 'failed';
    }
  }

  /**
   * Caught on the way down, at the grid, so a renderer's own control (a
   * row's icon, a checkbox, a formula's or a relation's chip) never sees a
   * click, a key or a paste, even focused by Tab: nothing is written while
   * comparing. The header's picker is outside the cells and keeps its own.
   */
  private readonly block = (event: Event) => {
    if (!(event.target as Element | null)?.closest?.('.scg-value')) return;
    event.stopPropagation();
    // Renderers may contain focusable controls. Keep the native way out.
    if (event instanceof KeyboardEvent && event.key === 'Tab') return;
    event.preventDefault();
  };

  override connectedCallback() {
    super.connectedCallback();
    BLOCKED.forEach(type =>
      this.disposables.addFromEvent(this, type, this.block, true)
    );
  }

  private columns(): Column[] {
    const visible = this.view.properties$.value;
    const compared = this.candidates().find(p => p.id === this.propertyId);
    if (!compared) return visible.map(p => ({ kind: 'cell', property: p }));
    const triple: Column[] = (['shown', 'compared', 'change'] as const).map(
      kind => ({ kind, property: compared })
    );
    const at = visible.findIndex(p => p.id === compared.id);
    const cells: Column[] = visible.map(p => ({ kind: 'cell', property: p }));
    return [...cells.slice(0, at), ...triple, ...cells.slice(at + 1)];
  }

  private pickProperty(anchor: HTMLElement) {
    const { t } = this.chrome;
    anchor.setAttribute('aria-expanded', 'true');
    popMenu(popupTargetFromElement(anchor), {
      options: {
        title: { text: t(W.property) },
        testId: 'series-compare-property-menu',
        onClose: () => anchor.setAttribute('aria-expanded', 'false'),
        items: this.candidates().map(p =>
          menu.action({
            name: p.name$.value,
            isSelected: p.id === this.propertyId,
            testId: `series-compare-property-${p.id}`,
            select: () => {
              this.propertyId = p.id;
            },
          })
        ),
      },
    });
  }

  private renderHeader(column: Column, texts: Texts) {
    const { t } = this.chrome;
    const { kind, property: p } = column;
    const propertyName = p.name$.value;
    const name = html`<span class="scg-name">${propertyName}</span>`;
    const period = (text: string) =>
      html`<span class="scg-period">${text}</span>`;
    const typeIcon = html`<span class="scg-icon"
      ><uni-lit .uni=${p.icon}></uni-lit
    ></span>`;
    const plain = (title: string, content: unknown) =>
      html`<div
        class="scg-th"
        role="columnheader"
        title=${title}
        data-column-kind=${kind}
      >
        ${content}
      </div>`;
    const dated = (text: string) => `${propertyName} · ${text}`;
    if (kind === 'cell') return plain(propertyName, html`${typeIcon}${name}`);
    if (kind === 'compared') {
      return plain(
        dated(texts.compared),
        html`<span class="scg-icon">${HistoryIcon()}</span>${period(
          texts.compared
        )}`
      );
    }
    if (kind === 'change') {
      return plain(
        t(W.changeTitle, texts),
        html`<span class="scg-icon"
            >${this.result === 'loading' ? LoadingIcon() : MinusIcon()}</span
          ><span class="scg-name">${t(DATABASE_SERIES_COMPARE_CHANGE)}</span>`
      );
    }
    // One property to compare: its name is the column's place, the date
    // says the rest. Several: the header names the one picked and picks.
    const pickable = this.candidates().length > 1;
    if (!pickable) {
      return plain(dated(texts.shown), html`${typeIcon}${period(texts.shown)}`);
    }
    return html`<button
      class="scg-th"
      role="columnheader"
      title=${t(W.property)}
      aria-label=${dated(texts.shown)}
      aria-haspopup="menu"
      aria-expanded="false"
      data-column-kind=${kind}
      data-testid="series-compare-property"
      @click=${(event: MouseEvent) =>
        this.pickProperty(event.currentTarget as HTMLElement)}
    >
      ${typeIcon}${name}${period(texts.shown)}${ArrowDownSmallIcon()}
    </button>`;
  }

  /**
   * The row over the headers: « Shown date » over the shown reading,
   * « Reference date » over the compared one, nothing elsewhere.
   */
  private renderGroup(columns: Column[], texts: Texts) {
    const { t } = this.chrome;
    const labels: Partial<Record<Column['kind'], [string, string]>> = {
      shown: [t(W.shownGroup), texts.shown],
      compared: [t(W.comparedGroup), texts.compared],
    };
    return html`<div class="scg-row scg-group" role="row">
      <div class="scg-gutter"></div>
      ${columns.map(({ kind }) => {
        const label = labels[kind];
        if (!label) return html`<div class="scg-group-label"></div>`;
        const [text, date] = label;
        return html`<div
          class="scg-group-label"
          role="columnheader"
          title=${`${text} · ${date}`}
          data-group-kind=${kind}
        >
          ${text}
        </div>`;
      })}
      <div class="scg-filler"></div>
    </div>`;
  }

  private renderNumber(
    value: number | null | undefined,
    format: Intl.NumberFormat,
    absent = false
  ) {
    const { t } = this.chrome;
    if (absent) {
      return html`<span
        class="scg-number scg-none scg-absent"
        title=${t(W.absentTitle)}
        >${t(W.absent)}</span
      >`;
    }
    if (value === null || value === undefined) {
      return html`<span
        class="scg-number scg-none"
        title=${t(DATABASE_SERIES_COMPARE_NO_MEASURE)}
        aria-label=${t(DATABASE_SERIES_COMPARE_NO_MEASURE)}
        >${EMPTY_MARK}</span
      >`;
    }
    return html`<span class="scg-number">${format.format(value)}</span>`;
  }

  /** The cell's own renderer, as the table draws it when not editing. */
  private renderValue(property: Property, rowId: string) {
    const renderer = property.renderer$.value;
    if (!renderer) return nothing;
    const cell = property.cellGetOrCreate(rowId);
    return html`<div class="scg-value" data-wrap=${String(wrapOf(property))}>
      ${
        renderCellStatus(cell) ??
        renderUniLit(
          renderer.view,
          { cell, isEditing$: NOT_EDITING, selectCurrentCell: () => {} },
          { style: { display: 'contents' } }
        )
      }
    </div>`;
  }

  private renderCell(
    column: Column,
    rowId: string,
    values: SeriesComparisonTableRow | undefined
  ) {
    const { locale } = this.chrome;
    const loaded = typeof this.result === 'object' && this.result !== null;
    const number = new Intl.NumberFormat(locale);
    const signed = new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' });
    const contents: Record<Column['kind'], () => unknown> = {
      cell: () => this.renderValue(column.property, rowId),
      shown: () => this.renderNumber(values?.shown, number),
      compared: () =>
        this.renderNumber(
          values?.compared,
          number,
          values === undefined || values.inCompared === false
        ),
      change: () => this.renderNumber(values?.change, signed),
    };
    const content =
      column.kind === 'cell' || loaded ? contents[column.kind]() : nothing;
    return html`<div
      class="scg-td"
      role="cell"
      data-column-kind=${column.kind}
      data-change=${
        column.kind === 'change' && loaded ? changeKind(values) : nothing
      }
    >
      ${content}
    </div>`;
  }

  override render() {
    const { t, locale } = this.chrome;
    const { axis, step, periods } = this.series;
    const texts = {
      shown: periodText(t, locale, shownPeriod(this.series), axis, step),
      compared: periodText(
        t,
        locale,
        periods.find(p => p.id === this.series.compareId),
        axis,
        step
      ),
    };
    const columns = this.columns();
    const result = this.result;
    const byRow = new Map(
      typeof result === 'object' && result !== null
        ? result.rows.map(row => [row.rowId, row])
        : []
    );
    const tracks = styleMap({
      gridTemplateColumns: [
        `${LEFT_BAR}px`,
        ...columns.map(track),
        `minmax(${ADD_COLUMN_WIDTH}px, 1fr)`,
      ].join(' '),
    });
    return html`${
      result === 'failed'
        ? html`<p class="scg-error" role="alert">
            ${t(OUTCOME_WORDING.failed)}
          </p>`
        : nothing
    }
      <div class="scg-scroll">
        <div
          class="scg-grid"
          role="table"
          style=${tracks}
          aria-label=${t(W.grid, texts)}
          aria-busy=${result === 'loading' ? 'true' : 'false'}
          data-testid="series-compare-grid"
        >
          ${this.renderGroup(columns, texts)}
          <div class="scg-row scg-head" role="row">
            <div class="scg-gutter"></div>
            ${columns.map(column => this.renderHeader(column, texts))}
            <div class="scg-filler"></div>
          </div>
          ${repeat(
            this.view.rows$.value,
            row => row.rowId,
            row => html`<div
              class="scg-row"
              role="row"
              data-row-id=${row.rowId}
            >
              <div class="scg-gutter"></div>
              ${columns.map(column =>
                this.renderCell(column, row.rowId, byRow.get(row.rowId))
              )}
              <div class="scg-filler"></div>
            </div>`
          )}
        </div>
      </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-series-compare-grid': DatabaseSeriesCompareGrid;
  }
}
