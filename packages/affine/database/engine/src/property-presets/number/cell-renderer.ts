import { IS_MAC } from '@labre/global/env';
import { html } from 'lit';
import { query } from 'lit/decorators.js';

import { BaseCellRenderer } from '../../core/property/index.js';
import { createFromBaseCellRenderer } from '../../core/property/renderer.js';
import { consumeTypingDraft } from '../../core/property/typing-draft.js';
import { stopPropagation } from '../../core/utils/event.js';
import { createIcon } from '../../core/utils/uni-icon.js';
import { TypingCommit } from '../typing-commit.js';
import { numberInputStyle, numberStyle } from './cell-renderer-css.js';
import { numberPropertyModelConfig } from './define.js';
import type { NumberPropertyDataType } from './types.js';
import {
  formatNumber,
  getLocaleDecimalSeparator,
  type NumberFormat,
  parseNumber,
} from './utils/formatter.js';
import { numberLocale } from './utils/locale.js';

export class NumberCell extends BaseCellRenderer<
  number,
  number,
  NumberPropertyDataType
> {
  @query('input')
  private accessor _inputEle!: HTMLInputElement;

  private _getFormattedString(value: number | undefined = this.value) {
    const enableNewFormatting =
      this.view.featureFlags$.value.enable_number_formatting;
    const decimals = this.property.data$.value.decimal ?? 0;
    const formatMode = (this.property.data$.value.format ??
      'number') as NumberFormat;

    return value != undefined
      ? enableNewFormatting
        ? formatNumber(value, formatMode, decimals, numberLocale(this.view))
        : value.toString()
      : '';
  }

  private readonly _keydown = (e: KeyboardEvent) => {
    const ctrlKey = IS_MAC ? e.metaKey : e.ctrlKey;

    if (e.key.toLowerCase() === 'z' && ctrlKey) {
      e.stopPropagation();
      return;
    }

    if (e.key === 'Enter' && !e.isComposing) {
      requestAnimationFrame(() => {
        this.selectCurrentCell(false);
      });
    }
  };

  private readonly _typing = new TypingCommit(() => {
    // Gone from the DOM, it committed as it left.
    if (this.isConnected) this.commitEdit();
  });

  /** Parsed input; `null` for text that is not a number yet. */
  private _parse(str: string): number | undefined | null {
    if (!str) return undefined;
    const enableNewFormatting =
      this.view.featureFlags$.value.enable_number_formatting;
    const value = enableNewFormatting
      ? parseNumber(str, getLocaleDecimalSeparator(numberLocale(this.view)))
      : parseFloat(str);
    return isNaN(value) ? null : value;
  }

  /**
   * The exact value as the input shows it: the format the cell is drawn with
   * rounds it, and what was not typed is not to be lost. The decimal mark is
   * the reader's, which `parseNumber` reads back.
   */
  private _exactText(value: number | null | undefined): string {
    if (value == null) return '';
    const text = value.toString();
    return this.view.featureFlags$.value.enable_number_formatting
      ? text.replace('.', getLocaleDecimalSeparator(numberLocale(this.view)))
      : text;
  }

  protected override editedValue() {
    const input = this._inputEle;
    if (!input) return undefined;
    const opened = this.openedValue;
    if (input.value === this._exactText(opened)) return { value: opened };
    const value = this._parse(input.value);
    return value === null ? undefined : { value };
  }

  focusEnd = () => {
    if (!this._inputEle) return;

    const end = this._inputEle.value.length;
    this._inputEle.focus();
    this._inputEle.setSelectionRange(end, end);
  };

  _blur() {
    this.selectCurrentCell(false);
  }

  _focus() {
    if (!this.isEditing$.value) {
      this.selectCurrentCell(true);
    }
  }

  override afterEnterEditingMode() {
    // The keys typed on the selected cell while this input mounted replace
    // the value at once, through the column's own parsing, as a first key
    // always has: a draft that is not a number ("q") clears the cell, which
    // the typing commit would leave untouched and the exit would revert
    // (#762; held by `database-toolbar-pointer.spec.ts`, recorded on
    // 4.0.0). Without an input, the table writes the draft itself. A store
    // turned readonly since the key drops the draft, as it drops any
    // deferred write (`_writeDeferred`, #797).
    const input = this._inputEle;
    const draft = input ? consumeTypingDraft(this) : undefined;
    if (input && draft !== undefined && !this.readonly$.peek()) {
      input.value = draft;
      this.property.valueSetFromString(this.cell.rowId, draft);
      this.editCommitted();
    }
    this.focusEnd();
  }

  override render() {
    if (this.isEditing$.value) {
      return html`<input
        type="text"
        autocomplete="off"
        .value="${this._exactText(this.openedValue)}"
        @keydown="${this._keydown}"
        @input="${() => this._typing.schedule()}"
        @blur="${this._blur}"
        @focus="${this._focus}"
        class="${numberInputStyle} number"
        @pointerdown="${stopPropagation}"
      />`;
    } else {
      return html` <div class="${numberStyle} number">
        ${this._getFormattedString()}
      </div>`;
    }
  }
}

export const numberPropertyConfig =
  numberPropertyModelConfig.createPropertyMeta({
    icon: createIcon('NumberIcon'),
    cellRenderer: {
      view: createFromBaseCellRenderer(NumberCell),
    },
  });
