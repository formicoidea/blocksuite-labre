import {
  BaseCellRenderer,
  createFromBaseCellRenderer,
  createIcon,
  type FormulaResult,
  type FormulaValue,
  type PropertyMetaConfig,
} from '@labre/affine-database-engine';
import { DOC_UNTITLED, formatLocale } from '@labre/affine-shared/services';
import { css } from '@labre/affine-shared/styles';
import { cssVarV2 } from '@labre/affine-shared/theme';
import { CheckBoxCheckSolidIcon, CheckBoxUnIcon } from '@blocksuite/icons/lit';
import { html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import {
  DATABASE_FORMULA_COVERAGE,
  DATABASE_FORMULA_ERROR_WORDINGS,
  DATABASE_RELATION_NO_ACCESS,
} from '../../translations.js';
import {
  relationCellStyle,
  relationChipMutedStyle,
  relationChipStyle,
  rollupNumberStyle,
} from '../relation/cell-renderer-css.js';
import { relationHostOfView } from '../relation/host.js';
import { formulaPropertyModelConfig } from './define.js';
import { formulaSettings } from './menu.js';
import {
  formatFormulaNumber,
  type FormulaJson,
  type FormulaPropertyData,
  formulaValueText,
} from './values.js';

const formulaErrorStyle = css({
  color: cssVarV2('status/error'),
  textDecoration: 'underline dotted',
  cursor: 'help',
});

/** A moving average with a reading missing: a hint, the number unchanged. */
const formulaCoverageGapStyle = css({
  textDecoration: 'underline dotted',
  textDecorationColor: 'var(--affine-warning-color)',
  cursor: 'help',
});

/** Read by a screen reader after the number, never drawn. */
const visuallyHiddenStyle = css({
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

/** The window of a moving average that missed a reading, or `undefined`. */
export function coverageGap(
  result: FormulaResult | undefined
): { measured: number; expected: number } | undefined {
  if (result?.status !== 'ready' || !result.coverage) return undefined;
  const { measured, expected } = result.coverage;
  return measured < expected ? { measured, expected } : undefined;
}

/**
 * The cell of a `formula` column: the value computed at read, formatted in
 * the host's locale, never edited (`propertyReadonlyGet`). An error is
 * named, never shown as an empty cell or a zero.
 */
export class FormulaCell extends BaseCellRenderer<
  FormulaResult | undefined,
  FormulaJson,
  FormulaPropertyData
> {
  override beforeEnterEditMode(): boolean {
    return false;
  }

  private get locale(): string {
    return this.chromeStd ? formatLocale(this.chromeStd) : 'en-US';
  }

  private renderPage(id: string) {
    const host = relationHostOfView(this.view);
    const title = host?.title$(id).value;
    if (!host || title === undefined) {
      return html`<span class="${relationChipStyle} ${relationChipMutedStyle}"
        >${host ? this.wording(DATABASE_RELATION_NO_ACCESS) : id}</span
      >`;
    }
    const open = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
      }
      event.stopPropagation();
      host.openRow(id);
    };
    return html`<span
      class="${relationChipStyle}"
      role="link"
      tabindex="0"
      @click="${open}"
      @keydown="${open}"
      >${title || this.wording(DOC_UNTITLED)}</span
    >`;
  }

  /** A list item: a page opens its row, anything else is a neutral chip. */
  private renderItem(item: FormulaValue) {
    const isPage =
      typeof item === 'object' &&
      item !== null &&
      !Array.isArray(item) &&
      item.kind === 'page';
    if (isPage) return this.renderPage(item.id);
    return html`<span class="${relationChipStyle} ${relationChipMutedStyle}"
      >${formulaValueText(item)}</span
    >`;
  }

  private renderValue(value: FormulaValue): unknown {
    if (value === null) return nothing;
    if (Array.isArray(value)) {
      return repeat(
        value,
        (_item, index) => index,
        item => this.renderItem(item)
      );
    }
    if (typeof value === 'boolean') {
      return value ? CheckBoxCheckSolidIcon() : CheckBoxUnIcon();
    }
    if (typeof value === 'number') {
      return formatFormulaNumber(value, this.locale);
    }
    if (typeof value === 'string') return value;
    if (value.kind === 'page') return this.renderPage(value.id);
    if (value.kind === 'date') {
      const format = new Intl.DateTimeFormat(this.locale, {
        dateStyle: 'medium',
      });
      return value.end === undefined
        ? format.format(value.start)
        : format.formatRange(value.start, value.end);
    }
    return formulaValueText(value);
  }

  override render() {
    const result = this.value;
    if (result?.status === 'error') {
      return html`<div class="${relationCellStyle}">
        <span class="${formulaErrorStyle}" data-testid="formula-error"
          >${this.wording(
            DATABASE_FORMULA_ERROR_WORDINGS[result.error.code]
          )}</span
        >
      </div>`;
    }
    const value = result?.value ?? null;
    const number = typeof value === 'number' ? rollupNumberStyle : '';
    const gap = coverageGap(result);
    const note = gap
      ? this.wording(DATABASE_FORMULA_COVERAGE, { ...gap })
      : undefined;
    return html`<div
      class="${relationCellStyle} ${number}"
      data-testid="formula-value"
      title="${note ?? nothing}"
    >
      ${
        note
          ? html`<span
                class="${formulaCoverageGapStyle}"
                data-testid="formula-coverage-gap"
                >${this.renderValue(value)}</span
              ><span class="${visuallyHiddenStyle}">, ${note}</span>`
          : this.renderValue(value)
      }
    </div>`;
  }
}

const formulaMeta = formulaPropertyModelConfig.createPropertyMeta({
  icon: createIcon('TeXIcon'),
  cellRenderer: {
    view: createFromBaseCellRenderer(FormulaCell),
  },
});

/**
 * The `formula` column, in the inline database's list
 * (`databaseBlockProperties`) and for a host to list in a hosted source's
 * `getPropertyMetas` and answer from `propertyMetaGet('formula')`.
 */
export const formulaColumnConfig = {
  ...formulaMeta,
  config: { ...formulaMeta.config, menu: formulaSettings },
} as PropertyMetaConfig;
