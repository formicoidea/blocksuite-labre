/**
 * A total keeps the format of the numbers it computes, in the host's language.
 *
 * What it would have caught:
 * - "14545.5" under a column of euros;
 * - a percent total rounded before it is written (0.125 read as 13 %);
 * - a price with half its cents, or whole euros with needless ones;
 * - a count or a share of rows taking the column's currency;
 * - a caller of `columnTotal` that gives no format reading another text than
 *   before 5.8;
 * - a number shown in one language and read back in another: a French "1,5"
 *   pasted under an English browser stored as 15.
 */
import { signal } from '@preact/signals-core';
import {
  afterEach,
  beforeAll,
  describe,
  expect,
  expectTypeOf,
  it,
  test,
} from 'vitest';

import { formatTotal, readNumberFormat } from '../calculations.js';
import { coreEffects } from '../core/effect.js';
import { EditorHostKey } from '../core/data-source/host.js';
import { t } from '../core/logical/type-presets.js';
import type { PropertyConfig } from '../core/property/types.js';
import {
  columnTotal,
  type ColumnTotalInput,
} from '../core/statistics/column-total.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import {
  formatNumber,
  getLocaleDecimalSeparator,
  type NumberFormat,
} from '../property-presets/number/utils/formatter.js';
import { tableEffects } from '../view-presets/table/effect.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-number-cell')) {
    propertyPresetsEffects();
  }
  if (!customElements.get('affine-database-column-stats-cell')) tableEffects();
});

afterEach(() => document.body.replaceChildren());

/** French spaces its thousands and units with U+202F and U+00A0. */
const plain = (text: string | null | undefined) =>
  text?.replace(/[\u202f\u00a0]/g, ' ').trim();

const OPERATIONS = ['sum', 'average', 'median', 'min', 'max', 'range'];
const total = (
  operation: string,
  values: readonly unknown[],
  rest: Partial<ColumnTotalInput> = {}
) => columnTotal({ operation, type: t.number.instance(), values, ...rest });
const totals = (
  values: number[],
  format: NumberFormat,
  decimal: number,
  locale: string
) =>
  OPERATIONS.map(operation =>
    plain(
      total(operation, values, { numberFormat: { format, decimal }, locale })
        ?.value
    )
  );

describe('formatTotal', () => {
  test.each([
    [1200, 'currencyEUR', 0, '1 200 €', '€1,200'],
    [1000.5, 'currencyEUR', 0, '1 000,50 €', '€1,000.50'],
    [7 / 3, 'currencyEUR', 0, '2,33 €', '€2.33'],
    [5, 'currencyEUR', 1, '5,0 €', '€5.0'],
    [5.25, 'currencyEUR', 1, '5,25 €', '€5.25'],
    [1.2345, 'currencyEUR', 3, '1,235 €', '€1.235'],
    [0.125, 'percent', 0, '12,5 %', '12.5%'],
    [0.5, 'percent', 0, '50 %', '50%'],
    [2 / 3, 'percent', 0, '66,67 %', '66.67%'],
    [1234.5, 'number', 0, '1234,5', '1234.5'],
    [1234.5, 'numberWithCommas', 0, '1 234,5', '1,234.5'],
    [3, 'number', 2, '3,00', '3.00'],
    // A sum that is zero, whatever the floats left of it.
    [0.3 - 0.1 - 0.2, 'currencyEUR', 0, '0 €', '€0'],
    [-3, 'currencyEUR', 0, '-3 €', '-€3'],
  ] as const)('%s as %s with %s decimals', (value, format, decimal, fr, en) => {
    expect(plain(formatTotal(value, { format, decimal }, 'fr-FR'))).toBe(fr);
    expect(formatTotal(value, { format, decimal }, 'en-US')).toBe(en);
  });

  it('falls back on the browser for a tag Intl refuses', () => {
    const locale = 'en-US@posix';
    const format = { format: 'number' } as const;
    expect(formatTotal(1.5, format, locale)).toBe(formatTotal(1.5, format));
    expect(formatNumber(1.5, 'number', 1, locale)).toBe(
      formatNumber(1.5, 'number', 1)
    );
    expect(getLocaleDecimalSeparator(locale)).toBe(getLocaleDecimalSeparator());
  });

  it('refuses what is not a number format', () => {
    expect(readNumberFormat({ format: 'percent', decimal: 1, x: 1 })).toEqual({
      format: 'percent',
      decimal: 1,
    });
    for (const bad of [
      undefined,
      {},
      { format: 'currencyXXX' },
      { format: 'percent', decimal: -1 },
      { format: 'percent', decimal: 1.5 },
      { format: 'percent', decimal: 500 },
    ]) {
      expect(readNumberFormat(bad)).toBeUndefined();
    }
  });
});

describe('columnTotal', () => {
  it('writes every statistic in the format of the column', () => {
    expect(totals([1000, 200.5, 2], 'currencyEUR', 0, 'fr')).toEqual([
      '1 202,50 €',
      '400,83 €',
      '200,50 €',
      '2 €',
      '1 000 €',
      '998 €',
    ]);
    expect(totals([1000, 200.5, 2], 'currencyEUR', 0, 'en')).toEqual([
      '€1,202.50',
      '€400.83',
      '€200.50',
      '€2',
      '€1,000',
      '€998',
    ]);
    expect(totals([0.125, 0.25], 'percent', 0, 'fr')).toEqual([
      '37,5 %',
      '18,75 %',
      '18,75 %',
      '12,5 %',
      '25 %',
      '12,5 %',
    ]);
    expect(totals([0.125, 0.25], 'percent', 0, 'en')[1]).toBe('18.75%');
    expect(totals([1.5, 2], 'number', 3, 'fr')[0]).toBe('3,500');
    expect(totals([1.5, 2], 'number', 3, 'en')[0]).toBe('3.500');
  });

  it('never gives a count or a share of rows the unit', () => {
    const numberFormat = { format: 'currencyEUR', decimal: 2 } as const;
    for (const operation of [
      'count-all',
      'count-values',
      'count-unique-values',
      'count-empty',
      'count-not-empty',
      'percent-empty',
      'percent-not-empty',
    ]) {
      const values = [1, 1, null];
      const formatted = total(operation, values, {
        numberFormat,
        locale: 'fr',
      });
      expect(formatted?.value, operation).toMatch(/^[\d.]+%?$/);
      expect(formatted).toEqual(total(operation, values));
    }
    expect(total('sum', [null], { numberFormat })?.value).toBe('None');
  });

  it('writes the text it always did without a format', () => {
    const bare = (values: number[]) =>
      OPERATIONS.map(op => total(op, values, { locale: 'fr' })?.value);
    expect(bare([14545.5, 1.2345, 7])).toEqual([
      '14553.73',
      '4851.24',
      '7',
      '1.2345',
      '14545.5',
      '14544.27',
    ]);
    expect(bare([1.2345, 2])[2]).toBe('1.62');
    expect(bare([1.2345])[2]).toBe('1.2345');
    const numberFormat = { format: 'number', decimal: 500 } as const;
    expect(total('sum', [1.5], { numberFormat })?.value).toBe('1.5');
  });

  it('still takes the input and the property type of 5.7', () => {
    type Input57 = {
      operation: string;
      type: ColumnTotalInput['type'];
      values: readonly unknown[];
    };
    expectTypeOf<Input57>().toMatchTypeOf<ColumnTotalInput>();
    type Config = PropertyConfig<{ unit: string }, number, number>;
    expectTypeOf<Omit<Config, 'numberFormat'>>().toMatchTypeOf<Config>();
  });
});

const EUROS = { format: 'currencyEUR', decimal: 0 };

/** A table of two prices in euros, its footer a sum, under a host in French. */
function table({ formatting = true, language = 'fr' as string | null } = {}) {
  const values = signal<Record<string, unknown>>({ r1: 1000, r2: 200.5 });
  const translation = language === null ? null : { t: () => '', language };
  const viewDataGet = () => ({
    id: 'v',
    mode: 'table',
    columns: [{ id: 'price', statCalcType: 'sum' }],
    filter: { type: 'group', op: 'and', conditions: [] },
  });
  const dataSource = {
    rows$: signal(['r1', 'r2']),
    properties$: signal(['price']),
    readonly$: signal(false),
    featureFlags$: signal({ enable_number_formatting: formatting }),
    propertyTypeGet: () => 'number',
    propertyDataGet: () => EUROS,
    propertyReadonlyGet: () => false,
    propertyMetaGet: () => propertyPresets.numberPropertyConfig,
    viewDataGet,
    viewMetaGet: () => ({ type: 'table' }),
    cellValueGet: (rowId: string) => values.value[rowId],
    cellValueChange: (rowId: string, _id: string, value: unknown) => {
      values.value = { ...values.value, [rowId]: value };
    },
    serviceGet: (key: unknown) =>
      key === EditorHostKey
        ? { std: { getOptional: () => translation } }
        : null,
  };
  const view = new TableSingleView(
    {
      dataSource,
      readonly$: signal(false),
      viewDataGet,
    } as unknown as ViewManager,
    'v'
  );
  return { view, column: view.propertyGetOrCreate('price'), values };
}

async function mounted(tag: string, props: object) {
  const element = Object.assign(document.createElement(tag), props);
  document.body.append(element);
  await (element as unknown as { updateComplete: Promise<unknown> })
    .updateComplete;
  return element;
}

describe.each([
  'affine-database-column-stats-cell',
  'affine-database-virtual-column-stats-cell',
])('the footer %s', tag => {
  const footer = async (options?: object, rows?: string[]) => {
    const { column } = table(options);
    const element = await mounted(tag, {
      column,
      ...(rows && {
        group: {
          rows: rows.map(rowId => ({ rowId })),
          property: { id: 'price' },
        },
      }),
    });
    return plain(element.querySelector('.value')?.textContent);
  };

  it('writes the total as the cells are, whole view or group', async () => {
    expect(await footer()).toBe('1 200,50 €');
    expect(await footer(undefined, ['r1'])).toBe('1 000 €');
    expect(await footer({ language: 'en' })).toBe('€1,200.50');
  });

  it('is unchanged with the flag off', async () => {
    expect(await footer({ formatting: false })).toBe('1200.5');
  });
});

describe('a number cell reads what it writes, in the host language', () => {
  const cellOf = async (options?: object) => {
    const { view, column, values } = table(options);
    const element = await mounted('affine-database-number-cell', {
      cell: view.cellGetOrCreate('r2', 'price'),
      isEditing$: signal(false),
      selectCurrentCell: () => {},
    });
    return { element, column, values };
  };
  const HOSTS = [
    ['fr', ',', '201 €'],
    ['en', '.', '€201'],
  ] as const;

  test.each(HOSTS)(
    '%s: shown, opened and typed',
    async (language, mark, text) => {
      const { element, values } = await cellOf({ language });
      expect(plain(element.textContent)).toBe(text);
      const editing = element as unknown as {
        isEditing$: { value: boolean };
        updateComplete: Promise<unknown>;
        beforeExitEditingMode(): void;
      };
      editing.isEditing$.value = true;
      await editing.updateComplete;
      const input = element.querySelector('input')!;
      expect(input.value).toBe(`200${mark}5`);
      input.value = `1${mark}5`;
      editing.beforeExitEditingMode();
      element.remove();
      expect(values.value.r2).toBe(1.5);
    }
  );

  test.each(HOSTS)(
    '%s: pasted or typed on the cell',
    async (language, mark) => {
      const { column, values } = await cellOf({ language });
      column.valueSetFromString('r2', `1${mark}5`);
      expect(values.value.r2).toBe(1.5);
      // What a cell copies, whatever the language.
      column.valueSetFromString('r2', '2.5');
      expect(values.value.r2).toBe(2.5);
    }
  );

  it('keeps the browser’s mark when no host said, or with the flag off', async () => {
    for (const options of [
      { language: null },
      { language: 'fr', formatting: false },
    ]) {
      const { column, values } = await cellOf(options);
      column.valueSetFromString('r2', `1${getLocaleDecimalSeparator()}5`);
      expect(values.value.r2).toBe(1.5);
    }
  });
});
