/**
 * A rollup over a number property shows, and totals, its format (ADR 0062,
 * amendment of 2026-12-29).
 *
 * What it would have caught:
 * - a grouped table's footer over a rollup column throwing (`toFixed is not a
 *   function`): it totalled the raw values, objects, where the ungrouped
 *   footer totals their numbers;
 * - a rollup over euros, or the total under it, written as a bare number;
 * - one of two currencies picked for a total that mixes them;
 * - a condition on a rollup over euros or shares reading and showing bare
 *   numbers, or losing its unit once it matches no row;
 * - a format this build does not know taking the value down with it;
 * - `RollupValue` narrowed under a host that computes it.
 */
import {
  EditorHostKey,
  type PropertyMetaConfig,
} from '@labre/affine-database-engine';
import { TableSingleView } from '@labre/affine-database-engine/view-presets';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, test } from 'vitest';

import {
  hostedRollupColumnConfig,
  readRollupValue,
  type RollupValue,
} from '../properties/index.js';
import { RollupCell } from '../properties/rollup/cell-renderer.js';
import { rollupValueSchema } from '../properties/rollup/define.js';
import { registerEngineElements } from './engine-elements.js';

const ROLLUP_TAG = 'affine-database-rollup-cell';

beforeAll(() => {
  registerEngineElements();
  if (!customElements.get(ROLLUP_TAG)) {
    customElements.define(ROLLUP_TAG, RollupCell);
  }
});

afterEach(() => document.body.replaceChildren());

/** French spaces its thousands and units with U+202F and U+00A0. */
const plain = (text: string | null | undefined) =>
  text?.replace(/[\u202f\u00a0]/g, ' ').trim();

const euros = (value: number | null): RollupValue => ({
  kind: 'number',
  value,
  numberFormat: { format: 'currencyEUR', decimal: 0 },
});
const dollars = (value: number): RollupValue => ({
  kind: 'number',
  value,
  numberFormat: { format: 'currencyUSD', decimal: 0 },
});
const bare = (value: number): RollupValue => ({ kind: 'number', value });

/** A hosted table with one rollup column, summed, under a host in French. */
function table(values: unknown[], formatting = true, language = 'fr') {
  const rows = values.map((_, index) => `r${index}`);
  const viewDataGet = () => ({
    id: 'v',
    mode: 'table',
    columns: [{ id: 'roll', statCalcType: 'sum' }],
    filter: { type: 'group', op: 'and', conditions: [] },
  });
  const std = { getOptional: () => ({ t: () => '', language }) };
  const dataSource = {
    rows$: signal(rows),
    properties$: signal(['roll']),
    readonly$: signal(false),
    featureFlags$: signal({ enable_number_formatting: formatting }),
    propertyTypeGet: () => 'rollup',
    propertyNameGet: () => 'Rollup',
    propertyDataGet: () => ({ calculation: 'sum' }),
    propertyReadonlyGet: () => true,
    propertyMetaGet: () => hostedRollupColumnConfig as PropertyMetaConfig,
    viewDataGet,
    viewMetaGet: () => ({ type: 'table' }),
    cellValueGet: (rowId: string) => values[rows.indexOf(rowId)],
    serviceGet: (key: unknown) => (key === EditorHostKey ? { std } : null),
  };
  const manager = { dataSource, readonly$: signal(false), viewDataGet };
  const view = new TableSingleView(manager as never, 'v');
  return { view, column: view.propertyGetOrCreate('roll'), rows };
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
])('the footer %s over a rollup', tag => {
  const footer = async (
    values: unknown[],
    { grouped = false, formatting = true } = {}
  ) => {
    const { column, rows } = table(values, formatting);
    const element = await mounted(tag, {
      column,
      ...(grouped && {
        group: {
          rows: rows.map(rowId => ({ rowId })),
          property: { id: 'roll' },
        },
      }),
    });
    return plain(element.querySelector('.value')?.textContent);
  };

  it('totals a group as it totals the view', async () => {
    const values = [bare(3), bare(4.5), undefined];
    expect(await footer(values)).toBe('7.5');
    expect(await footer(values, { grouped: true })).toBe('7.5');
  });

  it('keeps the one format of its cells, the empty ones aside', async () => {
    const values = [euros(1000), euros(200.5), euros(null), undefined];
    expect(await footer(values)).toBe('1 200,50 €');
    expect(await footer(values, { grouped: true })).toBe('1 200,50 €');
    expect(await footer(values, { formatting: false })).toBe('1200.5');
  });

  it('writes the total of shares as the cells write them', async () => {
    const share = (value: number | null): RollupValue => ({
      kind: 'number',
      value,
      format: 'percent',
    });
    const days: RollupValue = { kind: 'number', value: 3, format: 'days' };
    expect(await footer([share(0.25), share(0.25), share(null)])).toBe('50 %');
    expect(await footer([share(0.125)], { grouped: true })).toBe('12,5 %');
    expect(await footer([share(0.5)], { formatting: false })).toBe('0.5');
    // Not all shares, or no share at all: no format to keep.
    expect(await footer([share(0.5), bare(3)])).toBe('3.5');
    expect(await footer([days, days])).toBe('6');
  });

  it('is a bare number over two formats', async () => {
    expect(await footer([euros(1000), dollars(200.5)])).toBe('1200.5');
    expect(await footer([euros(1000), bare(200.5)])).toBe('1200.5');
  });
});

describe('a condition on a rollup', () => {
  const text = (values: unknown[]) => {
    const { view } = table(values);
    // No row left on screen: the unit is the column's, not theirs.
    view.setSearch('nowhere');
    expect(view.rows$.value).toEqual([]);
    return view.vars$.value[0]!.numberText!();
  };

  it('is typed and shown as its cells are', () => {
    const share: RollupValue = { kind: 'number', value: 1, format: 'percent' };
    expect(text([share]).read('12,5 %')).toBe(0.125);
    expect(plain(text([share]).show(0.125))).toBe('12,5 %');
    expect(text([euros(1)]).read('1 234,56 €')).toBe(1234.56);
    expect(plain(text([euros(1)]).show(1000.5))).toBe('1 000,50 €');
    // Two formats, or none: the bare number, with the reader's mark.
    expect(text([euros(1), dollars(1)]).show(7.5)).toBe('7,5');
    expect(text([bare(1)]).read('7,5')).toBe(7.5);
  });
});

describe('the rollup value', () => {
  it.each([
    [euros(1200.5), '1 200,50 €'],
    [{ kind: 'number', value: 0.125, format: 'percent' }, '12,5 %'],
  ])(
    'uses the footer locale without a chrome provider for %o',
    async (value, expected) => {
      const { view } = table([value], true, 'fr');
      const cell = await mounted(ROLLUP_TAG, {
        cell: view.cellGetOrCreate('r0', 'roll'),
        isEditing$: signal(false),
        selectCurrentCell: () => {},
      });
      expect(plain(cell.textContent)).toBe(expected);
    }
  );

  const written = async (value: unknown, formatting = true) => {
    const { view } = table([value], formatting);
    const element = await mounted(ROLLUP_TAG, {
      cell: view.cellGetOrCreate('r0', 'roll'),
      chromeStd: { getOptional: () => ({ language: 'fr' }) },
      isEditing$: signal(false),
      selectCurrentCell: () => {},
    });
    return plain(element.textContent);
  };

  it('is written in the format of the property it computes', async () => {
    expect(await written(euros(1200))).toBe('1 200 €');
    expect(await written(euros(7 / 3))).toBe('2,33 €');
    expect(await written(euros(null))).toBe('');
    // A share, which the total under it writes the same.
    expect(
      await written({ kind: 'number', value: 0.5, format: 'percent' })
    ).toBe('50 %');
    // As a Number cell, bare while the flag is off.
    expect(await written(euros(1200), false)).toBe('1 200');
  });

  test.each([
    { format: 'currencyXXX' },
    { format: 'currencyEUR', decimal: -1 },
    { format: 'currencyEUR', decimal: 'two' },
    'currencyEUR',
  ])('drops the format %o, not the number', async numberFormat => {
    const value = { kind: 'number', value: 3, numberFormat };
    expect(readRollupValue(value)).toEqual({ kind: 'number', value: 3 });
    expect(rollupValueSchema.safeParse(value).success).toBe(true);
    expect(await written(value)).toBe('3');
  });

  it('reads no property format beside a share or a duration', () => {
    expect(
      readRollupValue({ ...euros(0.5), format: 'percent' } as RollupValue)
    ).toEqual({ kind: 'number', value: 0.5, format: 'percent' });
  });

  it('copies as the bare number it always did', () => {
    const { toString } = hostedRollupColumnConfig.config.rawValue;
    expect(toString({ value: euros(1200.5), data: {} })).toBe('1200.5');
  });

  it('still takes every value a 5.7 host computes', () => {
    type RollupValue57 =
      | { kind: 'number'; value: number | null; format?: 'percent' | 'days' }
      | { kind: 'date'; value: number | null }
      | { kind: 'list'; items: { text: string; docId?: string }[] };
    const old: RollupValue57 = { kind: 'number', value: 1, format: 'days' };
    const value: RollupValue = old;
    expect(readRollupValue(value)).toEqual(old);
  });
});
