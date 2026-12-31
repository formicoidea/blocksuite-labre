import { effects as menuEffects } from '@labre/affine-components/context-menu';
import { TranslationProvider } from '@labre/affine-shared/services';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { coreEffects } from '../core/effect.js';
import type { FilterGroup } from '../core/filter/types.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresets } from '../property-presets/index.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';
import { viewPresets } from '../view-presets/index.js';
import { FilterConditionView } from '../widget-presets/quick-setting-bar/filter/condition-view.js';

/**
 * The value of a condition on a number, typed and shown as its column does.
 *
 * What it would have caught: "12,5 %" typed in the filter of a percent column
 * read by `parseFloat` as 12, and "1234,56 €" as 1234, so no row matched; the
 * chip saying "= 0.125" over cells that show "12,5 %"; a display rounded as
 * the cell is ("= 13 %") for a filter that compares 0.125.
 */

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('filter-condition-view')) {
    customElements.define('filter-condition-view', FilterConditionView);
  }
  if (!customElements.get('affine-menu')) menuEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

async function settle() {
  for (let pass = 0; pass < 4; pass++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
}

type Setup = {
  language?: string;
  data?: Record<string, unknown>;
  value?: number;
  formatting?: boolean;
};

async function open({
  language = 'fr',
  data = { format: 'percent' },
  value,
  formatting = true,
}: Setup) {
  const conditions = [
    {
      type: 'filter' as const,
      left: { type: 'ref' as const, name: 'n' },
      function: 'equal',
      args: value === undefined ? [] : [{ type: 'literal' as const, value }],
    },
  ];
  const viewData = signal<Record<string, unknown>>({
    id: 'view',
    name: 'View',
    mode: 'table',
    columns: [{ id: 'n' }],
    filter: { type: 'group', op: 'and', conditions },
  });
  const cells: Record<string, number> = { a: 0.125, b: 12, c: 1234.56 };
  const dataSource = {
    rows$: signal(Object.keys(cells)),
    properties$: signal(['n']),
    readonly$: signal(false),
    featureFlags$: signal({ enable_number_formatting: formatting }),
    provider: { getAll: () => new Map() },
    viewDataGet: () => viewData.value,
    viewDataUpdate: (
      _id: string,
      updater: (data: Record<string, unknown>) => Record<string, unknown>
    ) => {
      viewData.value = { ...viewData.value, ...updater(viewData.value) };
    },
    cellValueGet: (row: string) => cells[row],
    propertyTypeGet: () => 'number',
    propertyNameGet: () => 'Rate',
    propertyDataGet: () => data,
    propertyReadonlyGet: () => false,
    propertyMetaGet: () => propertyPresets.numberPropertyConfig,
    serviceGet: (key: unknown) =>
      key === TranslationProvider
        ? { language, t: (_key: string, fallback: string) => fallback }
        : null,
    viewMetaGet: () => viewPresets.tableViewMeta,
  };
  const view = new TableSingleView(
    { dataSource, readonly$: signal(false) } as unknown as ViewManager,
    'view'
  );
  const chip = document.createElement('filter-condition-view');
  chip.index = 0;
  chip.vars = view.vars$;
  const filter = () => viewData.value.filter as FilterGroup;
  const list$ = signal(filter().conditions);
  chip.value = list$;
  chip.onChange = next => {
    viewData.value = {
      ...viewData.value,
      filter: { type: 'group', op: 'and', conditions: next },
    };
    list$.value = next;
  };
  document.body.append(chip);
  await settle();
  chip
    .querySelector<HTMLElement>('[data-testid="dv-filter-condition"]')!
    .click();
  await settle();
  const input = document.body.querySelector<HTMLInputElement>(
    'input.affine-menu-input'
  )!;
  return {
    input,
    label: () => chip.text$.value?.replace(/\s/g, ' '),
    stored: () => {
      const [condition] = filter().conditions;
      return condition?.type === 'filter'
        ? condition.args[0]?.value
        : undefined;
    },
    rows: () => view.rows$.value.map(row => row.rowId),
    type: async (text: string) => {
      // One key at a time: the filter is written at each.
      for (let end = 1; end <= text.length; end++) {
        input.value = text.slice(0, end);
        input.dispatchEvent(new InputEvent('input', { bubbles: true }));
        await settle();
      }
    },
  };
}

const euros = { format: 'currencyEUR', decimal: 2 };

describe('a condition on a formatted number', () => {
  it.each<[string, Setup, string, number, string[]]>([
    ['French percent', {}, '12,5 %', 0.125, ['a']],
    ['the bare number a percent stores', {}, '0,125', 0.125, ['a']],
    ['its form with a point', {}, '0.125', 0.125, ['a']],
    // As in the cell: without the sign, the number is stored as written.
    ['a bare 12 in a percent column', {}, '12', 12, ['b']],
    ['French euros', { data: euros }, '1234,56 €', 1234.56, ['c']],
    ['grouped euros', { data: euros }, '1 234,56 €', 1234.56, ['c']],
    ['English percent', { language: 'en' }, '12.5 %', 0.125, ['a']],
    [
      'grouped English dollars',
      { language: 'en', data: { format: 'currencyUSD' } },
      '$1,234.56',
      1234.56,
      ['c'],
    ],
    [
      'a percent while unformatted',
      { formatting: false },
      '12.5%',
      0.125,
      ['a'],
    ],
  ])('reads %s as the cell does', async (_name, setup, text, value, rows) => {
    const filter = await open(setup);
    await filter.type(text);
    expect(filter.stored()).toBe(value);
    expect(filter.rows()).toEqual(rows);
    // What was typed is not rewritten under the caret.
    expect(filter.input.value).toBe(text);
  });

  it.each<[string, Setup, string]>([
    ['the decimals the value needs', { value: 0.125 }, '12,5 %'],
    ['a whole percent', { value: 0.12 }, '12 %'],
    ['a column decimals', { value: 12, data: euros }, '12,00 €'],
    [
      'no half of its cents',
      { value: 1000.5, data: { format: 'currencyEUR' } },
      '1 000,50 €',
    ],
    ['English', { value: 0.125, language: 'en' }, '12.5%'],
    ['a column never formatted', { value: 1.5, data: {} }, '1,5'],
    ['no unit while unformatted', { value: 0.125, formatting: false }, '0.125'],
  ])('shows a stored value with %s', async (_name, setup, text) => {
    const filter = await open(setup);
    expect(filter.label()).toBe(`Rate = ${text}`);
    expect(filter.input.value.replace(/\s/g, ' ')).toBe(text);
    // Reading what is shown back changes nothing in the document.
    const shown = filter.input.value;
    filter.input.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await settle();
    expect(filter.input.value).toBe(shown);
    expect(filter.stored()).toBe(setup.value);
  });

  it('keeps the last value while the text is no number', async () => {
    const filter = await open({ value: 0.125 });
    await filter.type('abc');
    expect(filter.stored()).toBe(0.125);
  });
});
