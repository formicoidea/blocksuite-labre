// @vitest-environment node
/**
 * Dashboards use the public chart rules on the server. Importing the editor's
 * settings menu here would also load Lit through its translated labels.
 */
import {
  type ChartField,
  type ChartSettings,
  type ChartType,
  compatibleTypes,
  keepSplit,
  legendApplies,
  measureOperations,
  retarget,
  splitApplies,
  thresholdApplies,
  type ViewMeasure,
} from '@labre/affine/data-view/calculations';
import { expect, test, vi } from 'vitest';

vi.mock('lit', () => {
  throw new Error('Chart calculations must not load Lit');
});

test('a Node host can choose and configure a chart without the editor', () => {
  expect(typeof document).toBe('undefined');
  const fields: ChartField[] = [{ id: 'score', kind: 'number' }];
  const types: ChartType[] = compatibleTypes(fields, true);
  expect(types).toContain('line');
  const measure: ViewMeasure = { operation: 'sum', propertyId: 'score' };
  expect(measureOperations('sankey')).toContain(measure.operation);
  const source: ChartSettings = { type: 'number', version: 1, measure };
  const { settings } = retarget(source, 'line', fields, 'UTC', true);
  if (settings?.type !== 'line') throw new Error('Expected a readings line');
  expect(thresholdApplies(settings.type)).toBe(true);
  expect(splitApplies(settings)).toBe(true);
  const split = keepSplit({ ...settings, splitByRow: true });
  expect(legendApplies(split)).toBe(true);
});
