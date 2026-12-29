import {
  BaseCellRenderer,
  createFromBaseCellRenderer,
  createIcon,
  formatTotal,
  numberLocale,
  type PropertyMetaConfig,
} from '@labre/affine-database-engine';
import { formatLocale } from '@labre/affine-shared/services';
import { html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { DATABASE_ROLLUP_DAYS } from '../../translations.js';
import {
  relationCellStyle,
  relationChipMutedStyle,
  relationChipStyle,
  rollupNumberStyle,
} from '../relation/cell-renderer-css.js';
import { relationHostOfView } from '../relation/host.js';
import {
  readRollupValue,
  type RollupValue,
  type RollupValueKind,
} from './calculations.js';
import {
  rollupPropertyModelConfig,
  type RollupPropertyData,
} from './define.js';
import { rollupSettings } from './menu.js';

/** A ratio or a count as the cell shows it: at most two decimals. */
const MAX_FRACTION_DIGITS = 2;

/**
 * The cell of a `rollup` column (ADR 0062): the value the host computed,
 * formatted in the host's locale (`Intl`), never edited (the data source
 * refuses every write, `HostedDataSourceBase.propertyReadonlyGet`). A list
 * shows its items as chips; an item that names a page opens its row
 * through the relation host when there is one.
 */
export class RollupCell extends BaseCellRenderer<
  RollupValue | undefined,
  number | string | null,
  RollupPropertyData
> {
  override beforeEnterEditMode(): boolean {
    return false;
  }

  private get locale(): string {
    return this.chromeStd ? formatLocale(this.chromeStd) : 'en-US';
  }

  private formatNumber({
    value,
    format,
    numberFormat,
  }: Extract<RollupValue, { kind: 'number' }>): string {
    if (value === null) return '';
    // Written as the Number cells it computes: bare while they are.
    if (
      numberFormat &&
      this.view.featureFlags$.value.enable_number_formatting
    ) {
      return formatTotal(value, numberFormat, numberLocale(this.view));
    }
    const number = new Intl.NumberFormat(
      this.view.featureFlags$.value.enable_number_formatting
        ? numberLocale(this.view)
        : this.locale,
      {
        maximumFractionDigits: MAX_FRACTION_DIGITS,
        ...(format === 'percent' ? { style: 'percent' } : {}),
      }
    );
    if (format === 'days') {
      return this.wording(DATABASE_ROLLUP_DAYS, {
        count: Number(value.toFixed(MAX_FRACTION_DIGITS)),
      });
    }
    return number.format(value);
  }

  private readonly openRow = (docId: string) => (event: Event) => {
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
    }
    event.stopPropagation();
    relationHostOfView(this.view)?.openRow(docId);
  };

  private renderList(items: { text: string; docId?: string }[]) {
    const host = relationHostOfView(this.view);
    return repeat(
      items,
      (_item, index) => index,
      item =>
        item.docId && host
          ? html`<span
              class="${relationChipStyle}"
              role="link"
              tabindex="0"
              data-testid="rollup-item"
              @click="${this.openRow(item.docId)}"
              @keydown="${this.openRow(item.docId)}"
              >${item.text}</span
            >`
          : html`<span
              class="${relationChipStyle} ${relationChipMutedStyle}"
              data-testid="rollup-item"
              >${item.text}</span
            >`
    );
  }

  private readonly renderers: Record<
    RollupValueKind,
    (value: RollupValue) => unknown
  > = {
    list: value => (value.kind === 'list' ? this.renderList(value.items) : ''),
    number: value => (value.kind === 'number' ? this.formatNumber(value) : ''),
    date: value =>
      value.kind === 'date' && value.value !== null
        ? new Intl.DateTimeFormat(this.locale, { dateStyle: 'medium' }).format(
            value.value
          )
        : '',
  };

  override render() {
    const value = readRollupValue(this.value);
    const number = value?.kind === 'number' ? rollupNumberStyle : '';
    return html`<div
      class="${relationCellStyle} ${number}"
      data-testid="rollup-value"
    >
      ${value ? this.renderers[value.kind](value) : nothing}
    </div>`;
  }
}

const rollupMeta = rollupPropertyModelConfig.createPropertyMeta({
  icon: createIcon('MathPanelIcon'),
  cellRenderer: {
    view: createFromBaseCellRenderer(RollupCell),
  },
});

/**
 * The `rollup` column a hosted source whose rows are documents offers
 * (ADR 0062): listed in its `getPropertyMetas`, answered from
 * `propertyMetaGet('rollup')`, its cell value computed by the host. The
 * inline database never offers it.
 */
export const hostedRollupColumnConfig = {
  ...rollupMeta,
  config: { ...rollupMeta.config, menu: rollupSettings },
} as PropertyMetaConfig;
