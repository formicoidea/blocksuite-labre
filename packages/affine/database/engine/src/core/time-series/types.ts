/** Milliseconds on both axes. Calendar intervals run in the source zone. */
export type SeriesAxis =
  | { readonly kind: 'absolute'; readonly timeZone: string }
  | { readonly kind: 'relative' };
export type SeriesStep = {
  readonly amount: number;
  readonly unit:
    | 'millisecond'
    | 'second'
    | 'minute'
    | 'hour'
    | 'day'
    | 'week'
    | 'month'
    | 'year';
};

export type SeriesValue =
  | null
  | boolean
  | number
  | string
  | readonly SeriesValue[]
  | { readonly [key: string]: SeriesValue };

export type SeriesProperty = {
  readonly id: string;
  readonly type: string;
  readonly unit?: string;
};
export type SeriesRow = {
  readonly rowId: string;
  readonly values: Readonly<Record<string, SeriesValue>>;
};

/** Taken by the host at the source, BEFORE filtering, paging or sorting a view. */
export type SeriesSource = {
  readonly id: string;
  readonly status: 'ready' | 'incomplete' | 'unavailable';
  readonly properties: readonly SeriesProperty[];
  readonly rows: readonly SeriesRow[];
};

export type SeriesPeriod = {
  readonly id: string;
  readonly position: number;
  readonly label?: string;
};

export type SeriesReader = {
  /** No property id means access to the row itself. */
  canRead(rowId: string, propertyId?: string): boolean;
};

export type SeriesWriter = {
  readonly actorId: string;
  readonly at: number;
  readonly expectedRevision: number;
  /** No arguments means permission to manage the source. */
  canWrite(rowId?: string, propertyId?: string): boolean;
};

export type SeriesConfiguration = {
  readonly axis: SeriesAxis;
  readonly step: SeriesStep;
  readonly propertyIds: readonly string[];
  readonly first: SeriesPeriod;
};

export type SeriesPeriodRequest = {
  readonly requestId: string;
  /** The proposed id is used only when a new period is actually created. */
  readonly id: string;
  readonly position?: number;
  readonly label?: string;
};

export type SeriesCorrection = {
  readonly requestId: string;
  readonly periodId: string;
  readonly rowId: string;
  readonly propertyId: string;
  readonly value: SeriesValue;
};

export type SeriesReceipt = {
  readonly actorId: string;
  readonly requestId: string;
  readonly periodId: string;
  readonly intent: string;
  readonly suggestedAt?: number;
};
export type SeriesEdit = {
  readonly actorId: string;
  readonly at: number;
  readonly revision: number;
};
export type SeriesObservation = SeriesRow & {
  readonly edits?: Readonly<Record<string, SeriesEdit>>;
};
export type SeriesSnapshot = SeriesPeriod & {
  readonly rowIds: readonly string[];
  /** A blank row does not require an observation. */
  readonly observations: readonly SeriesObservation[];
};

/** Immutable working state for an authoritative host, never a reader payload.
 * The host owns storage and commits state with a compare-and-swap on revision. */
export type TimeSeries = {
  readonly version: 1;
  readonly sourceId: string;
  readonly revision: number;
  readonly enabled: boolean;
  readonly axis: SeriesAxis;
  readonly step: SeriesStep;
  readonly properties: readonly SeriesProperty[];
  readonly periods: readonly SeriesSnapshot[];
  readonly receipts: readonly SeriesReceipt[];
};

export type SeriesPoint = {
  readonly periodId: string;
  readonly position: number;
  readonly value: number | null;
};

export type SeriesMetrics = {
  readonly value: number | null;
  readonly previous: number | null;
  readonly change: number | null;
  readonly relativeChange: number | null;
  readonly movingAverage: number | null;
  readonly measured: number;
  readonly expected: number;
  readonly cumulative: number | null;
};
