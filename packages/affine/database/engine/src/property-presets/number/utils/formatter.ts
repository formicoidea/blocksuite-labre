import zod from 'zod';

import type { NumberPropertyDataType } from '../types.js';

export const NumberFormatSchema = zod.enum([
  'number',
  'numberWithCommas',
  'percent',
  'currencyYen',
  'currencyINR',
  'currencyCNY',
  'currencyUSD',
  'currencyEUR',
  'currencyGBP',
]);
export type NumberFormat = zod.infer<typeof NumberFormatSchema>;

const currency = (currency: string): Intl.NumberFormatOptions => ({
  style: 'currency',
  currency,
  currencyDisplay: 'symbol',
});

const numberFormatDefaultConfig: Record<
  NumberFormat,
  Intl.NumberFormatOptions
> = {
  number: { style: 'decimal', useGrouping: false },
  numberWithCommas: { style: 'decimal', useGrouping: true },
  percent: { style: 'percent', useGrouping: false },
  currencyINR: currency('INR'),
  currencyYen: currency('JPY'),
  currencyCNY: currency('CNY'),
  currencyUSD: currency('USD'),
  currencyEUR: currency('EUR'),
  currencyGBP: currency('GBP'),
};

/**
 * The locale numbers are written AND read back in: the one asked for, else the
 * browser's, else English. `Intl` throws on a malformed tag (`en-US@posix` in
 * a headless Chromium).
 */
function usableLocale(asked: string = navigator.language): string {
  const usable = [asked, navigator.language].find(tag => {
    try {
      return Intl.getCanonicalLocales(tag).length > 0;
    } catch {
      return false;
    }
  });
  return usable ?? 'en-US';
}

/** Building an `Intl.NumberFormat` costs far more than using one. */
const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(
  format: NumberFormat,
  options: Intl.NumberFormatOptions,
  locale: string = navigator.language
): Intl.NumberFormat {
  const key = JSON.stringify([locale, format, options]);
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(usableLocale(locale), {
      ...numberFormatDefaultConfig[format],
      ...options,
    });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** `locale` absent: the browser's language. */
export function formatNumber(
  value: number,
  format: NumberFormat,
  decimals?: number,
  locale?: string
) {
  // for feature flag should default to 0 after release
  const digits =
    decimals === undefined
      ? {}
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
  return formatterFor(format, digits, locale).format(value);
}

/** The most decimals every engine's `Intl` takes. */
export const MAX_DECIMALS = 20;

const numberFormatSchema = zod.object({
  format: NumberFormatSchema,
  decimal: zod.number().int().min(0).max(MAX_DECIMALS).optional(),
});

/** A number format as a host or a document gives it, `undefined` if unusable. */
export const readNumberFormat = (
  value: unknown
): NumberPropertyDataType | undefined =>
  numberFormatSchema.safeParse(value).data;

/** What a total shows past the column's own decimals. */
const TOTAL_DECIMALS = 2;

/**
 * A number computed over a column (a sum, an average), in that column's format
 * and with its decimals, plus up to two when it needs them: whole euros stay
 * "1 200 €", their average reads "2,33 €", and a price never shows half its
 * cents ("1 000,50 €"). Give it the UNROUNDED number: 0.125 is 12.5 %.
 */
export function formatTotal(
  value: number,
  { format, decimal = 0 }: NumberPropertyDataType,
  locale?: string
): string {
  const most = Math.max(decimal, TOTAL_DECIMALS);
  const withDigits = (least: number) =>
    formatterFor(
      format,
      {
        minimumFractionDigits: least,
        maximumFractionDigits: most,
        // What float noise leaves of a zero sum is not "-0".
        signDisplay: 'negative',
      },
      locale
    );
  const formatter = withDigits(decimal);
  const cents = formatter
    .formatToParts(value)
    .find(part => part.type === 'fraction')?.value.length;
  return format.startsWith('currency') && (cents ?? 0) > decimal
    ? withDigits(most).format(value)
    : formatter.format(value);
}

export function getLocaleDecimalSeparator(locale?: string) {
  return (1.1).toLocaleString(usableLocale(locale)).slice(1, 2);
}

// Pasted numbers may use a different locale from both host and browser.
// In a mixed number the last mark is decimal. Check the preceding groups
// (including Indian grouping) before removing them.
const GROUPED_INTEGER = /^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})$/;

// Since we Intl does not provide a parse function we just made it ourself
export function parseNumber(value: string, decimalSeparator?: string): number {
  decimalSeparator = decimalSeparator ?? getLocaleDecimalSeparator();
  const comma = value.lastIndexOf(',');
  const point = value.lastIndexOf('.');
  if (comma >= 0 && point >= 0) {
    const last = Math.max(comma, point);
    const integer = value.slice(0, last).replace(/^[^\d.,]+/, '');
    const groups = comma > point ? integer.replaceAll('.', ',') : integer;
    if (!GROUPED_INTEGER.test(groups) || !/^\d/.test(value.slice(last + 1)))
      return NaN;
    value = value.slice(0, last).replace(/[.,]/g, '') + value.slice(last);
    decimalSeparator = comma > point ? ',' : '.';
  } else if (
    (comma >= 0 && value.indexOf(',') !== comma) ||
    (point >= 0 && value.indexOf('.') !== point)
  ) {
    const groups = value
      .replace(/^[^\d.,]+|[^\d.,]+$/g, '')
      .replaceAll('.', ',');
    if (!GROUPED_INTEGER.test(groups)) return NaN;
    value = value.replace(/[.,]/g, '');
  } else if (comma >= 0 && decimalSeparator !== ',') {
    // "1,500" in English is grouped, but "0,125" and "1 234,567" are not.
    if (
      /^[^,]*,\d/.test(value) &&
      !/^[^\d,]*[1-9]\d{0,2},\d{3}(?!\d)/.test(value)
    )
      decimalSeparator = ',';
  }

  // Normalize decimal separator to a period for consistency
  const normalizedValue = value.replace(
    new RegExp(`\\${decimalSeparator}`, 'g'),
    '.'
  );

  // Remove any leading and trailing non-numeric characters except valid signs, decimal points, and exponents
  let sanitizedValue = normalizedValue.replace(/^[^\d-+eE.]+|[^\d]+$/g, '');

  // Remove non-numeric characters except decimal points, exponents, and valid signs
  sanitizedValue = sanitizedValue.replace(/[^0-9.eE+-]/g, '');

  // Handle multiple signs: Keep only the first sign
  sanitizedValue = sanitizedValue.replace(/([-+]){2,}/g, '$1');

  // Handle misplaced signs: Keep only the leading sign and sign after 'e' or 'E'
  sanitizedValue = sanitizedValue.replace(
    /^([-+]?)[^eE]*([eE][-+]?\d+)?$/,
    (_, p1, p2) =>
      p1 +
      sanitizedValue.replace(/[eE].*/, '').replace(/[^\d.]/g, '') +
      (p2 || '')
  );

  // Handle multiple decimal points: Keep only the first one in the main part
  sanitizedValue = sanitizedValue.replace(/(\..*)\./g, '$1');

  // If there is an 'e' or 'E', handle the scientific notation
  if (/[eE]/.test(sanitizedValue)) {
    const [base, exp] = sanitizedValue.split(/[eE]/);
    if (
      !base ||
      !exp ||
      exp.includes('.') ||
      exp.includes('e') ||
      exp.includes('E')
    ) {
      return NaN; // Invalid scientific notation
    }
    return parseFloat(sanitizedValue);
  }

  return parseFloat(sanitizedValue);
}

/**
 * `parseNumber` for a column: a percent column stores 0.12 and shows "12 %",
 * so a "%" written after the number divides it by 100, and one written
 * anywhere else is no number. Without the mark the number is stored as
 * written, whatever the format. Never infinite: a cell cannot store it.
 */
export function parseColumnNumber(
  value: string,
  format: NumberFormat | undefined,
  decimalSeparator?: string
): number {
  // The minus a French spreadsheet or a web page writes (U+2212).
  const number = parseNumber(value.replaceAll('\u2212', '-'), decimalSeparator);
  if (!Number.isFinite(number)) return NaN;
  if (format !== 'percent' || !value.includes('%')) return number;
  if (!/^[^%]*%\s*$/.test(value)) return NaN;
  // 12.3 / 100 is 0.12300000000000001: move the decimal mark instead.
  const [digits, exponent = 0] = String(number).split('e');
  return Number(`${digits}e${Number(exponent) - 2}`);
}
