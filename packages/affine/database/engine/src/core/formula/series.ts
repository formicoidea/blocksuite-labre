import { seriesMetrics } from '../time-series/metrics.js';
import { seriesPoints } from '../time-series/read.js';
import type {
  SeriesMetrics,
  SeriesReader,
  TimeSeries,
} from '../time-series/types.js';
import type { FormulaProperty } from './types.js';

/** These ids are independent of labels, row order and the reader's selected
 * period. They can be offered like any other numeric property to the editor. */
export type FormulaSeriesMetric = Exclude<keyof SeriesMetrics, 'value'>;
export type FormulaSeriesBinding = {
  sourceId: string;
  propertyId: string;
  kind: 'stock' | 'flow';
  windowSize: number;
  metric: FormulaSeriesMetric;
};
export function formulaSeriesProperty(
  binding: FormulaSeriesBinding,
  name: string
): FormulaProperty {
  const { sourceId, propertyId, kind, windowSize, metric } = binding;
  return {
    id:
      'series:' +
      JSON.stringify([sourceId, propertyId, kind, windowSize, metric]),
    name,
  };
}

/** For use in FormulaContext.read. Never retain a row's metrics across
 * evaluations. undefined denotes no access or no cell in this period, while
 * null is a gap in an authorized series. Coverage is available via the
 * measured and expected properties for the same window. */
export function readFormulaSeriesMetric(
  state: TimeSeries,
  reader: SeriesReader,
  binding: FormulaSeriesBinding,
  rowId: string,
  periodId: string
): number | null | undefined {
  if (
    binding.sourceId !== state.sourceId ||
    !reader.canRead(rowId) ||
    !reader.canRead(rowId, binding.propertyId)
  )
    return undefined;
  const selected = state.periods.find(p => p.id === periodId);
  if (!selected?.rowIds.includes(rowId)) return undefined;
  const points = seriesPoints(state, reader, rowId, binding.propertyId);
  const index = points.findIndex(p => p.periodId === periodId);
  if (index < 0) return undefined;
  const metrics = seriesMetrics(
    points.slice(0, index + 1).map(p => p.value),
    binding.windowSize,
    binding.kind
  );
  const point = metrics[index];
  if (!point || !Object.hasOwn(point, binding.metric)) return undefined;
  return point[binding.metric];
}
