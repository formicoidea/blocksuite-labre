import type { DataSource } from '../../../core/data-source/base.js';
import type { NumberPropertyDataType } from '../types.js';
import {
  formatNumber,
  getLocaleDecimalSeparator,
  MAX_DECIMALS,
  parseColumnNumber,
  readNumberFormat,
} from './formatter.js';
import { numberLocale } from './locale.js';

/** How the numbers of one column are typed and written, for its reader. */
export interface ColumnNumberText {
  /** `undefined` for no text, `null` for text that is not a number yet. */
  read(text: string): number | null | undefined;
  /**
   * The exact value, bare: the format a cell is drawn with rounds it, and what
   * was not typed is not to be lost. `read` gives it back.
   */
  exact(value: number): string;
  /**
   * The value as the column writes it, with the decimals it needs: 0.125 is
   * "12.5 %" where the column rounds to "13 %". `read` gives it back too.
   */
  show(value: number): string;
}

/**
 * The one reading of a number typed for a column: its cell's input, and the
 * value of a condition on it (filter, advanced filter, colour rule).
 */
export function columnNumberText(
  source: Pick<DataSource, 'featureFlags$'> &
    Partial<Pick<DataSource, 'serviceGet'>>,
  numberFormat: Partial<NumberPropertyDataType> | undefined
): ColumnNumberText {
  const formatted = source.featureFlags$.value.enable_number_formatting;
  const locale = numberLocale(source);
  const mark = getLocaleDecimalSeparator(locale);
  const format = numberFormat?.format;

  const read = (text: string) => {
    if (!text) return undefined;
    // An explicit percentage reads as it does pasted, formatted or not.
    const value =
      formatted || (format === 'percent' && text.includes('%'))
        ? parseColumnNumber(text, format, mark)
        : parseFloat(text);
    return isNaN(value) ? null : value;
  };
  const exact = (value: number) =>
    formatted ? value.toString().replace('.', mark) : value.toString();
  const show = (value: number) => {
    const written = formatted ? readNumberFormat(numberFormat) : undefined;
    if (!written) return exact(value);
    const least = written.decimal ?? 0;
    for (let decimals = least; decimals <= MAX_DECIMALS; decimals++) {
      // A price never shows half its cents, as in a total.
      if (
        decimals === 1 &&
        least === 0 &&
        written.format.startsWith('currency')
      )
        continue;
      const text = formatNumber(value, written.format, decimals, locale);
      if (read(text) === value) return text;
    }
    return exact(value);
  };
  return { read, exact, show };
}
