/** JSON values only. A host must remove unreadable rows and people before
 * exposing a list and omit e-mail addresses this reader cannot see. */
export type FormulaDate = { kind: 'date'; start: number; end?: number };
export type FormulaText = {
  kind: 'text';
  text: string;
  styles?: string[];
  url?: string;
};
export type FormulaValue =
  | null
  | boolean
  | number
  | string
  | FormulaDate
  | FormulaText
  | { kind: 'person'; id: string; name: string; email?: string }
  | { kind: 'page'; id: string }
  | FormulaValue[];

export type FormulaDefinition = {
  version: 1;
  /** Source text with every property reference bound by id. */
  expression: string;
  /** Direct references. Never an authorization or validation shortcut. */
  dependencies: string[];
};
export type FormulaProperty = {
  id: string;
  name: string;
  definition?: FormulaDefinition;
  /** False when the host knows this is not a tracked numeric measure. */
  temporal?: boolean;
};
/** Ordered, authorized observations through the selected period, inclusive.
 * A missing row in an earlier period is a gap, never a value to carry back. */
export type FormulaHistory = {
  readonly length: number;
  valueAt(index: number): number | null | undefined;
};
export type FormulaContext = {
  rowId: string;
  /** null is an empty cell. undefined means it cannot be read. */
  read: (propertyId: string, rowId: string) => FormulaValue | undefined;
  /** An undefined reader or value denotes unavailable history. */
  history?: (propertyId: string, rowId: string) => FormulaHistory | undefined;
  /** When supplied, authoritative for existence and dependent formulas. */
  properties?: readonly FormulaProperty[];
  now?: number;
  timeZone?: string;
  locale?: string;
  /**
   * The name a page takes in a text (`join`, `+`, `format`), as the reader
   * sees it elsewhere: a page they may not open gives the host's word for it,
   * never its title. Absent or undefined: the page's id.
   */
  pageName?: (pageId: string) => string | undefined;
};

export type FormulaError = {
  code:
    | 'syntax'
    | 'unknown-function'
    | 'unknown-variable'
    | 'missing-property'
    | 'ambiguous-property'
    | 'unavailable'
    | 'cycle'
    | 'division-by-zero'
    | 'invalid-number'
    | 'invalid-date'
    | 'invalid-pattern'
    | 'invalid-link'
    | 'invalid-style'
    | 'arity'
    | 'type'
    | 'limit'
    | 'version';
  /** Half-open UTF-16 offsets into the expression being evaluated. */
  start: number;
  end: number;
};
export type FormulaFailure = { status: 'error'; error: FormulaError };
export type FormulaCompileResult =
  | { status: 'ready'; definition: FormulaDefinition }
  | FormulaFailure;
export type FormulaResult =
  | {
      status: 'ready';
      value: FormulaValue;
      coverage?: { measured: number; expected: number };
    }
  | FormulaFailure;
export type FormulaFunction = {
  name: string;
  family: 'logic' | 'text' | 'number' | 'date' | 'identity' | 'list' | 'series';
  signature: string;
};
