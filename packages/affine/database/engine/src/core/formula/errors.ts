import type { FormulaError, FormulaFailure } from './types.js';
export type Span = Pick<FormulaError, 'start' | 'end'>;
export class Fault extends Error {
  constructor(
    readonly code: FormulaError['code'],
    public span?: Span
  ) {
    super(code);
  }
}

export function fail(code: FormulaError['code'], span?: Span): never {
  throw new Fault(code, span);
}
export function failure(e: unknown): FormulaFailure {
  const fault = e instanceof Fault ? e : new Fault('unavailable');
  return {
    status: 'error',
    error: {
      code: fault.code,
      start: fault.span?.start ?? 0,
      end: fault.span?.end ?? 0,
    },
  };
}
