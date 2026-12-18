export type SeriesErrorCode =
  | 'invalid-axis'
  | 'invalid-step'
  | 'invalid-position'
  | 'invalid-source'
  | 'incomplete'
  | 'unavailable'
  | 'invalid-id'
  | 'invalid-property'
  | 'invalid-value'
  | 'invalid-window'
  | 'incompatible-version'
  | 'incompatible-schema'
  | 'disabled'
  | 'revision-conflict'
  | 'request-conflict'
  | 'period-conflict'
  | 'period-not-found'
  | 'row-not-present';

export class SeriesError extends Error {
  constructor(readonly code: SeriesErrorCode) {
    super(code);
    this.name = 'SeriesError';
  }
}
