/**
 * #878: the footer statistics hand a column's `jsonValue.isEmpty` the raw json
 * value of every row, and a cell never set is `undefined` there (a data-view
 * source passes an absent cell through, `BlockQueryDataSource.cellValueGet`).
 * The multi-select preset read `value.length` and threw, so "Count empty",
 * "Count not empty" and both percents broke on a data-view with one unset
 * multi-select cell.
 *
 * What it would have caught: a preset `isEmpty` that dereferences an absent
 * value; an unset cell counted as not empty.
 */
import { describe, expect, test } from 'vitest';

import { statsFunctions } from '../core/statistics/index.js';
import type { DataSource } from '../core/data-source/index.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import { propertyModelPresets } from '../property-presets/pure-index.js';

const meta =
  propertyModelPresets.multiSelectPropertyModelConfig as unknown as PropertyMetaConfig;

function run(type: string, data: unknown[]) {
  const func = statsFunctions.find(func => func.type === type);
  return func?.impl?.(data as never, { meta, dataSource: {} as DataSource });
}

describe('#878 statistics over an unset multi-select cell', () => {
  const data = [undefined, [], ['tag']];

  test('count-empty counts it as empty', () => {
    expect(run('count-empty', data)).toBe('2');
  });

  test('count-not-empty leaves it out', () => {
    expect(run('count-not-empty', data)).toBe('1');
  });

  test('percent-empty counts it as empty', () => {
    expect(run('percent-empty', data)).toBe('66.67%');
  });
});
