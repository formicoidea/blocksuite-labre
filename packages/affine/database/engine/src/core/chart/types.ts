import type { CalculationStatus } from '../data-source/hydration.js';
import type {
  ViewCalculation,
  ViewMeasure,
} from '../statistics/view-calculation.js';

export type ChartThreshold = {
  value: number;
  label: string;
  /** A host palette key, never a CSS expression. */
  accent: string;
};

export type ChartAxis =
  | {
      kind: 'date';
      propertyId: string;
      period: 'day' | 'week' | 'month';
      timeZone: string;
    }
  | { kind: 'readings' };

type Categories = {
  groupBy: string;
  sort?: 'source' | 'ascending' | 'descending';
};
type Measure = { measure: ViewMeasure };
type NumericAxis = { threshold?: ChartThreshold };

/** Serializable intent only. No observation, row id, cached label or chart-library option. */
export type ChartQuery = Pick<
  ViewCalculation,
  'viewId' | 'sourceId' | 'databaseId'
> & {
  version: 1;
  maxGroups?: number;
  labels?: boolean;
  legend?: boolean;
  accent?: string;
} & (
    | ({ type: 'number' } & Measure)
    | ({ type: 'bar'; orientation?: 'horizontal' | 'vertical' } & Measure &
        Categories &
        NumericAxis)
    | ({ type: 'donut' } & Measure & Categories)
    | ({ type: 'line'; axis: ChartAxis; splitByRow?: boolean } & Measure &
        NumericAxis)
    | { type: 'map'; latitudeId: string; longitudeId: string }
  );

export type ChartPoint = {
  /** Stable within a query. Re-resolve on activation, never use a display index. */
  key: string;
  label: string | null;
  category?: string | boolean | null;
  value: number | null;
  rowIds: string[];
  /** A blank input is different from zero or incomplete hydration. */
  missing: number;
  /** Date bucket start or absolute/relative reading position, in milliseconds. */
  x?: number;
  readingId?: string;
  /** Row identity for a split reading line, even at gaps in membership. */
  seriesId?: string;
  coordinates?: [longitude: number, latitude: number];
};

export type ChartExclusion = {
  rowId: string;
  reason:
    | 'missing-date'
    | 'invalid-date'
    | 'missing-latitude'
    | 'invalid-latitude'
    | 'missing-longitude'
    | 'invalid-longitude';
};

export type ChartResult =
  | { status: Exclude<CalculationStatus, 'ready'> }
  | {
      status: 'invalid';
      reason:
        | 'configuration'
        | 'threshold'
        | 'donut'
        | 'too-many-groups'
        | 'incompatible-property';
    }
  | {
      status: 'ready' | 'empty';
      type: ChartQuery['type'];
      rowIds: string[];
      points: ChartPoint[];
      excluded: ChartExclusion[];
      threshold?: ChartThreshold;
      axisKind?: 'absolute' | 'relative';
      timeZone?: string;
      revision?: number;
    };

/** Complete authorized, filtered membership. Never pass a viewport slice. */
export type ChartRows =
  | { status: Exclude<CalculationStatus, 'ready'> }
  | {
      status: 'ready';
      rowIds: readonly string[];
      kind: (
        propertyId: string
      ) => 'number' | 'date' | 'boolean' | 'tag' | undefined;
      cell: (rowId: string, propertyId: string) => unknown;
      label?: (propertyId: string, tag: string) => string | undefined;
    };

/** Observations are requested only for the rows admitted by the current view. */
export type ChartReadings =
  | { status: Exclude<CalculationStatus, 'ready'> }
  | {
      status: 'ready';
      sourceId: string;
      revision: number;
      axis: { kind: 'absolute'; timeZone: string } | { kind: 'relative' };
      periods: readonly { id: string; position: number; label?: string }[];
      /** undefined = outside this reading, null = member with no measurement. */
      value: (
        readingId: string,
        rowId: string,
        propertyId?: string
      ) => number | null | undefined;
    };
