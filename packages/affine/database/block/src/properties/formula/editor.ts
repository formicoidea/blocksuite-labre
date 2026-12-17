import { CloseIcon, DoneIcon, SearchIcon } from '@blocksuite/icons/lit';
import {
  foldForSearch,
  WINDOW_PADDING,
} from '@labre/affine-components/context-menu';
import {
  CANCEL_LABEL,
  DATE_PICKER_CLEAR,
  SAVE_LABEL,
} from '@labre/affine-components/translations';
import {
  compileFormula,
  type FormulaCompileResult,
  type FormulaDefinition,
  type FormulaError,
  type FormulaFunction,
  FORMULA_FUNCTIONS,
  FORMULA_SERIES_FUNCTIONS,
  formatFormula,
  type FormulaResult,
  type FormulaValue,
  type Property,
  type Wording,
} from '@labre/affine-database-engine';
import {
  DATA_VIEW_PROPERTIES,
  FEED_LOAD_MORE,
} from '@labre/affine-database-engine/translations';
import { formatLocale } from '@labre/affine-shared/services';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import { ShadowlessElement } from '@labre/std';
import {
  autoUpdate,
  computePosition,
  flip,
  offset,
  size,
} from '@floating-ui/dom';
import { computed, signal } from '@preact/signals-core';
import { css, html, nothing } from 'lit';
import { property as litProperty } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';

import { EditorHostKey } from '../../context/host-context.js';
import {
  DATABASE_FORMULA_COVERAGE,
  DATABASE_FORMULA_COVERAGE_GAP,
  DATABASE_FORMULA_DEBUG,
  DATABASE_FORMULA_DEBUG_EXPRESSION,
  DATABASE_FORMULA_DEBUG_VALUE,
  DATABASE_FORMULA_DEBUG_VALUES,
  DATABASE_FORMULA_EDIT,
  DATABASE_FORMULA_ERROR_WORDINGS,
  DATABASE_FORMULA_FAMILY_WORDINGS,
  DATABASE_FORMULA_HINT,
  DATABASE_FORMULA_INPUT_LABEL,
  DATABASE_FORMULA_KIND_WORDINGS,
  DATABASE_FORMULA_NO_MATCH,
  DATABASE_FORMULA_NO_ROWS,
  DATABASE_FORMULA_PLACEHOLDER,
  DATABASE_FORMULA_PREVIEW,
  DATABASE_FORMULA_PROPERTY_VALUE,
  DATABASE_FORMULA_RESULT_TYPE,
  DATABASE_FORMULA_ROW_NO_MATCH,
  DATABASE_FORMULA_ROW_NUMBER,
  DATABASE_FORMULA_ROW_SEARCH,
  DATABASE_FORMULA_SEARCH,
  DATABASE_FORMULA_SERIES_HELP,
  DATABASE_FORMULA_SHORTCUTS,
  DATABASE_FORMULA_UNREADABLE,
} from '../../translations.js';
import {
  cellAsFormulaValue,
  evaluateDefinition,
  formatFormulaNumber,
  formulaPropertiesOf,
  type FormulaPropertyData,
  formulaSeriesAvailable,
  formulaValueKind,
  formulaValueText,
  readFormulaDefinition,
} from './values.js';

/** What an empty error span marks: a no-break space, so the mark shows. */
const MARK_PLACEHOLDER = ' ';

/** Rows the preview field lists at a time: « Load more » adds as many. */
export const ROW_PAGE = 10;

/** The list's height at most: a page of rows and « Load more », padded. */
const ROW_LIST_MAX_HEIGHT = 324;

/** Characters of the draft shown on each side of an error's span. */
const EXCERPT_RADIUS = 16;

/** The id the formula field names its status line by. */
const STATUS_ID = 'formula-editor-status';

/** The preview field's label (« Preview on ») and the list it controls. */
const PREVIEW_LABEL_ID = 'formula-editor-preview-label';
const ROW_LIST_ID = 'formula-editor-row-list';
const rowOptionId = (index: number) => `formula-editor-row-option-${index}`;

/**
 * The identifier ending the text, spaces after it allowed: `"1 + round "`
 * gives `round`; `"1 + "` and `"x."` give none.
 * https://regex101.com/?regex=%28%5BA-Za-z_%5D%5Cw*%29%5Cs*%24&testString=1+%2B+round+
 */
const TRAILING_NAME = /([A-Za-z_]\w*)\s*$/;

/**
 * The function whose arguments the caret sits in: the name before the
 * innermost `(` left open before `caret`. ponytail: parentheses inside a
 * string literal count; skip strings when a help line points wrong.
 */
export function callAt(expression: string, caret: number): string | undefined {
  const before = expression.slice(0, caret);
  const open = [...before].reduce<number[]>((stack, char, index) => {
    if (char === '(') return [...stack, index];
    if (char === ')') return stack.slice(0, -1);
    return stack;
  }, []);
  const at = open.at(-1);
  if (at === undefined) return undefined;
  return TRAILING_NAME.exec(before.slice(0, at))?.[1];
}

/** `text` put over the selection `[start, end)`, and where the caret goes. */
export function insertAt(
  expression: string,
  start: number,
  end: number,
  text: string
): { expression: string; caret: number } {
  return {
    expression: expression.slice(0, start) + text + expression.slice(end),
    caret: start + text.length,
  };
}

/** The reference a property inserts: by name, the way a reader writes it. */
export const propertyReference = (name: string) =>
  `prop(${JSON.stringify(name)})`;

/**
 * What a function inserts: its name and `(`, the caret left on the first
 * argument; a function without arguments comes closed.
 */
export const functionInsertion = (fn: FormulaFunction) =>
  fn.signature.startsWith(`${fn.name}()`) ? `${fn.name}()` : `${fn.name}(`;

/**
 * Whether every word of `query` is in `text`, in any order, case and
 * accents ignored: « cafe paris » finds « Café de Paris ». An empty query
 * matches everything.
 */
export function matchesWords(text: string, query: string): boolean {
  const folded = foldForSearch(text);
  // Runs of whitespace between words: `'cafe  paris'` splits in two words,
  // `'cafe'` stays one. https://regex101.com/?regex=%5Cs%2B&testString=cafe++paris
  return foldForSearch(query)
    .split(/\s+/)
    .filter(Boolean)
    .every(word => folded.includes(word));
}

/**
 * The first `limit` rows whose label matches `query`, in the source's
 * order, and whether more follow: labels are read only as far as needed.
 * ponytail: each page rescans from the first row; keep the cursor of the
 * last match if a base of tens of thousands of rows makes typing lag.
 */
export function findRows(
  ids: readonly string[],
  labelOf: (id: string, index: number) => string,
  query: string,
  limit: number
): { rows: { id: string; label: string }[]; more: boolean } {
  const rows: { id: string; label: string }[] = [];
  // `some` stops at the first match past the page.
  const more = ids.some((id, index) => {
    const label = labelOf(id, index);
    if (!matchesWords(label, query)) return false;
    if (rows.length === limit) return true;
    rows.push({ id, label });
    return false;
  });
  return { rows, more };
}

/** The readings a windowed reading spans when it is inserted. */
const READING_WINDOW = 3;

/**
 * What a reading inserts: a complete call on a tracked measure, and the
 * window when it takes one, `movingAverage(prop("Sales"), 3)`. It reads
 * before the reader edits it.
 */
export const readingInsertion = (fn: FormulaFunction, measure: string) =>
  `${fn.name}(${propertyReference(measure)}${
    fn.signature.includes(',') ? `, ${READING_WINDOW}` : ''
  })`;

/** Every function the help can name, the readings included. */
const ALL_FUNCTIONS = [...FORMULA_FUNCTIONS, ...FORMULA_SERIES_FUNCTIONS];

/**
 * The few characters around an error's span, on one line, its edges cut
 * with an ellipsis: the error reads where it is, not as a second copy of a
 * long formula. An empty span marks one character.
 */
export function errorExcerpt(
  expression: string,
  start: number,
  end: number,
  radius = EXCERPT_RADIUS
): { before: string; marked: string; after: string } {
  // Any whitespace, line breaks included, as one space: `'a\nb'` reads
  // `'a b'`, `'ab'` stays. https://regex101.com/?regex=%5Cs&testString=a%0Ab
  const oneLine = (text: string) => text.replace(/\s/g, ' ');
  const markEnd = Math.max(end, start + 1);
  const from = Math.max(0, start - radius);
  const to = Math.min(expression.length, markEnd + radius);
  return {
    before: (from > 0 ? '…' : '') + oneLine(expression.slice(from, start)),
    marked: oneLine(expression.slice(start, markEnd)) || MARK_PLACEHOLDER,
    after:
      oneLine(expression.slice(markEnd, to)) +
      (to < expression.length ? '…' : ''),
  };
}

/** What the editor reopens on: the stored definition, names in place of ids. */
export function draftOf(property: Property): string {
  const source = property.view.manager.dataSource;
  const definition = readFormulaDefinition(property.data$.value);
  return definition
    ? formatFormula(definition, formulaPropertiesOf(source))
    : '';
}

/** What the pointer or the keyboard is on in the list; the help explains it. */
type Pointed =
  | { kind: 'property'; id: string }
  | { kind: 'function'; fn: FormulaFunction };

/**
 * The formula editor (dashboard V3, lot F): opened from the property menu
 * over the view, never in a side panel (`openFormulaEditor` places it).
 *
 * Its height is set by its placement, never by its content: the list, the
 * help and the debug pane scroll inside it, an error takes the one status
 * line under the field, so a search or an error never moves it (labre
 * recette of 2026-12-16: it jumped and ran off the window).
 *
 * The expression, a status line (the error and its span, or the keys), the
 * properties and functions to insert (Arrow keys from the search, Enter
 * inserts), what the pointed entry is (its signature, a property's value on
 * the previewed row), the result and its type on a chosen row, and a debug
 * pane with the stored expression and the values it read. Save writes the
 * definition once; Cancel and Escape write nothing. A compile error (syntax,
 * unknown name, a cycle) disables Save and marks its span.
 */
export class FormulaEditor extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    affine-database-formula-editor {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: min(640px, calc(100vw - 16px));
      height: 440px;
      max-height: calc(100vh - 16px);
      padding: 12px;
      box-sizing: border-box;
      overflow: hidden;
      border-radius: 8px;
      border: 1px solid var(--affine-border-color);
      background: var(--affine-background-overlay-panel-color);
      box-shadow: var(--affine-menu-shadow);
      color: var(--affine-text-primary-color);
      font-family: var(--affine-font-family);
      font-size: 14px;
      line-height: 22px;
    }
    affine-database-formula-editor * {
      box-sizing: border-box;
    }
    .formula-editor-input {
      flex: none;
      width: 100%;
      height: 76px;
      margin: 0;
      padding: 8px;
      border-radius: 4px;
      border: 1px solid var(--affine-border-color);
      background: transparent;
      color: inherit;
      font-family: var(--affine-font-code-family);
      font-size: 13px;
      line-height: 20px;
      resize: none;
    }
    .formula-editor-input:focus {
      border-color: var(--affine-primary-color);
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -1px;
    }
    .formula-editor-input[aria-invalid='true'] {
      border-color: var(--affine-error-color);
      outline-color: var(--affine-error-color);
    }
    .formula-editor-status {
      flex: none;
      display: flex;
      align-items: center;
      gap: 8px;
      height: 22px;
      min-width: 0;
      font-size: 12px;
      white-space: nowrap;
      overflow: hidden;
    }
    .formula-editor-status > * {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .formula-editor-error-excerpt {
      flex: 1;
      height: 22px;
      padding: 0 4px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--affine-text-secondary-color);
      font-family: var(--affine-font-code-family);
      font-size: 12px;
      text-align: left;
      white-space: pre;
      cursor: pointer;
    }
    .formula-editor-error-excerpt mark {
      background: transparent;
      color: var(--affine-error-color);
      text-decoration: underline wavy;
    }
    .formula-editor-body {
      flex: 1;
      min-height: 0;
      display: flex;
      gap: 12px;
    }
    .formula-editor-list {
      flex: none;
      width: 232px;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    /* The base's row search, open (data-view-header-tools-search): a
       magnifier, a filled field, a cross that clears it. */
    .formula-editor-search-box {
      flex: none;
      display: flex;
      align-items: center;
      gap: 4px;
      height: 28px;
      min-width: 0;
      padding: 0 4px;
      border-radius: 4px;
      background: var(--affine-hover-color);
    }
    .formula-editor-search-box:focus-within {
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -1px;
    }
    .formula-editor-search-icon,
    .formula-editor-search-clear {
      flex: none;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--affine-icon-color);
    }
    .formula-editor-search-icon {
      font-size: 20px;
    }
    .formula-editor-search-clear {
      width: 20px;
      height: 20px;
      padding: 0;
      border: none;
      border-radius: 4px;
      background: transparent;
      font-size: 16px;
      cursor: pointer;
    }
    .formula-editor-search-clear:hover {
      background: var(--affine-hover-color);
    }
    .formula-editor-search {
      flex: 1;
      min-width: 0;
      height: 100%;
      padding: 0 2px;
      border: none;
      outline: none;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 13px;
    }
    .formula-editor-search::placeholder {
      color: var(--affine-placeholder-color);
    }
    .formula-editor-items {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .formula-editor-heading {
      padding: 8px 8px 2px;
      font-size: 12px;
      line-height: 18px;
      color: var(--affine-text-secondary-color);
    }
    .formula-editor-item {
      display: flex;
      align-items: baseline;
      gap: 6px;
      width: 100%;
      height: 28px;
      padding: 3px 8px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 13px;
      text-align: left;
      white-space: nowrap;
      cursor: pointer;
    }
    .formula-editor-item:hover,
    .formula-editor-item:focus-visible {
      background: var(--affine-hover-color);
      outline: none;
    }
    .formula-editor-item:focus-visible {
      box-shadow: inset 0 0 0 2px var(--affine-focus-ring-color, var(--affine-primary-color));
    }
    .formula-editor-item-name {
      flex: none;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .formula-editor-item-args {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 12px;
      color: var(--affine-text-secondary-color);
    }
    .formula-editor-side {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .formula-editor-section {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    /* The one part that gives way: short of room, the help scrolls before
       the preview or its coverage leave the panel, which scrolls only once
       the help is down to its minimum (debug open, a short window). */
    .formula-editor-help {
      flex: 0 1 auto;
      min-height: 72px;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 8px;
      border-radius: 4px;
      background: var(--affine-background-secondary-color);
    }
    .formula-editor-preview-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    /* A field of a popup, not the list's search in the body of a box: its
       own paper and a grey border, in either theme. */
    .formula-editor-row-field {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 4px;
      height: 28px;
      padding: 0 8px 0 4px;
      border-radius: 4px;
      border: 1px solid var(--affine-border-color);
      background: var(--affine-background-primary-color);
      color: var(--affine-text-primary-color);
    }
    .formula-editor-row-field:focus-within {
      border-color: var(--affine-primary-color);
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -1px;
    }
    .formula-editor-row-input {
      flex: 1;
      min-width: 0;
      height: 100%;
      padding: 0 2px;
      border: none;
      outline: none;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 13px;
      text-overflow: ellipsis;
    }
    .formula-editor-row-input::placeholder {
      color: var(--affine-placeholder-color);
    }
    /* Fixed, so neither the side pane nor the editor cuts it; placed under
       the field (above it when the window is short) at the field's width.
       The padding sits outside the part that scrolls: it never scrolls
       away. */
    .formula-editor-row-popup {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 1;
      display: flex;
      flex-direction: column;
      max-height: ${ROW_LIST_MAX_HEIGHT}px;
      padding: 4px;
      border-radius: 8px;
      border: 1px solid var(--affine-border-color);
      background: var(--affine-background-overlay-panel-color);
      box-shadow: var(--affine-menu-shadow);
      color: var(--affine-text-primary-color);
    }
    .formula-editor-row-list {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .formula-editor-row-option {
      display: flex;
      align-items: center;
      gap: 6px;
      height: 28px;
      padding: 0 8px;
      border-radius: 4px;
      font-size: 13px;
      white-space: nowrap;
      cursor: pointer;
    }
    .formula-editor-row-option[aria-selected="true"] {
      background: var(--affine-hover-color);
    }
    .formula-editor-row-option-label {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .formula-editor-row-option svg {
      flex: none;
      width: 16px;
      height: 16px;
      color: var(--affine-primary-color);
    }
    .formula-editor-row-more {
      color: var(--affine-text-secondary-color);
    }
    .formula-editor-row-empty {
      padding: 3px 8px;
      font-size: 13px;
      line-height: 22px;
      color: var(--affine-text-secondary-color);
    }
    .formula-editor-result {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 4px 12px;
    }
    .formula-editor-result-value {
      font-family: var(--affine-font-code-family);
      font-size: 16px;
      line-height: 24px;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .formula-editor-code {
      font-family: var(--affine-font-code-family);
      font-size: 13px;
      white-space: pre-wrap;
      word-break: break-word;
    }
    /* Signatures share the monospace face with multiline previews, but
       each list item has exactly one line, including its arguments. */
    .formula-editor-item .formula-editor-code {
      white-space: nowrap;
    }
    /* A signature or a reference is one line of text: pre-wrap drew the
       template's line break and indent around it as a blank line. */
    .formula-editor-help .formula-editor-code {
      white-space: normal;
    }
    .formula-editor-muted {
      font-size: 12px;
      line-height: 18px;
      color: var(--affine-text-secondary-color);
    }
    .formula-editor-error {
      color: var(--affine-error-color);
    }
    /* A window with a reading missing: the bar carries the colour, the text
       keeps its contrast. */
    .formula-editor-coverage {
      flex-basis: 100%;
      display: flex;
      gap: 8px;
    }
    .formula-editor-coverage[data-gap] {
      padding-left: 6px;
      border-left: 2px solid var(--affine-warning-color);
      color: var(--affine-text-primary-color);
    }
    .formula-editor-coverage strong {
      font-weight: 600;
    }
    .formula-editor-footer {
      flex: none;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .formula-editor-toggle {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-right: auto;
      font-size: 13px;
      color: var(--affine-text-secondary-color);
      cursor: pointer;
    }
    .formula-editor-button {
      height: 28px;
      padding: 0 12px;
      border-radius: 4px;
      border: 1px solid var(--affine-border-color);
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .formula-editor-button[data-primary] {
      border-color: var(--affine-primary-color);
      background: var(--affine-primary-color);
      color: var(--affine-white);
    }
    .formula-editor-button:disabled {
      opacity: 0.5;
      cursor: default;
    }
    .formula-editor-button:focus-visible,
    .formula-editor-error-excerpt:focus-visible,
    .formula-editor-toggle input:focus-visible {
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: 1px;
    }
  `;

  @litProperty({ attribute: false })
  accessor property!: Property;

  @litProperty({ attribute: false })
  accessor wording!: Wording;

  /** Closes the popup; called once, after Save or on Cancel. */
  @litProperty({ attribute: false })
  accessor onClose: () => void = () => {};

  readonly draft$ = signal('');
  private readonly caret$ = signal(0);
  private readonly search$ = signal('');
  private readonly previewRow$ = signal<string | undefined>(undefined);
  /** What was typed in the row field while its list is open. */
  private readonly rowQuery$ = signal('');
  private readonly rowsOpen$ = signal(false);
  private readonly rowLimit$ = signal(ROW_PAGE);
  /** The option the keyboard is on, « Load more » last. */
  private readonly rowActive$ = signal(0);
  private stopPlacingRows: (() => void) | undefined;
  private readonly debug$ = signal(false);
  /** The list entry under the pointer or the focus, whose help shows. */
  private readonly pointed$ = signal<Pointed | undefined>(undefined);

  private get source() {
    return this.property.view.manager.dataSource;
  }

  readonly compiled$ = computed((): FormulaCompileResult | undefined => {
    const draft = this.draft$.value;
    if (draft.trim() === '') return undefined;
    return compileFormula(
      draft,
      formulaPropertiesOf(this.source),
      this.property.id
    );
  });

  /** Every row of the source, never only what a view shows. */
  private readonly rows$ = computed(() => this.source.rows$.value);

  readonly rowPage$ = computed(() =>
    findRows(
      this.rows$.value,
      (id, index) => this.rowLabel(id, index),
      this.rowQuery$.value,
      this.rowLimit$.value
    )
  );

  private readonly previewRowId$ = computed(
    () => this.previewRow$.value ?? this.rows$.value[0]
  );

  readonly preview$ = computed((): FormulaResult | undefined => {
    const compiled = this.compiled$.value;
    const rowId = this.previewRowId$.value;
    if (compiled?.status !== 'ready' || !rowId) return undefined;
    return evaluateDefinition(
      this.source,
      compiled.definition,
      rowId,
      new Set(),
      this.property.id
    );
  });

  override connectedCallback() {
    super.connectedCallback();
    this.setAttribute('role', 'dialog');
    this.setAttribute('aria-label', this.wording(DATABASE_FORMULA_EDIT));
    this.draft$.value = draftOf(this.property);
    this.caret$.value = this.draft$.value.length;
    // The popup hangs inside the editor host, whose keyboard and clipboard
    // handlers would act on the view under it (a selected cell). Escape goes
    // on: the popup closes on it at the document.
    const keep = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key === 'Escape') return;
      event.stopPropagation();
    };
    (['keydown', 'keyup', 'copy', 'cut', 'paste'] as const).forEach(type =>
      this.disposables.addFromEvent(this, type, keep)
    );
  }

  override firstUpdated() {
    const input = this.input;
    // Focused before the first placement: it must not scroll the page.
    input?.focus({ preventScroll: true });
    input?.setSelectionRange(this.caret$.value, this.caret$.value);
  }

  override updated() {
    const field = this.querySelector<HTMLElement>('.formula-editor-row-field');
    const popup = this.querySelector<HTMLElement>('.formula-editor-row-popup');
    if (!field || !popup) {
      this.stopPlacingRows?.();
      this.stopPlacingRows = undefined;
      return;
    }
    this.stopPlacingRows ??= autoUpdate(field, popup, () => {
      computePosition(field, popup, {
        strategy: 'fixed',
        placement: 'bottom-start',
        middleware: [
          offset(4),
          flip({ padding: WINDOW_PADDING }),
          size({
            padding: WINDOW_PADDING,
            apply({ availableHeight, rects, elements }) {
              Object.assign(elements.floating.style, {
                width: `${rects.reference.width}px`,
                maxHeight: `${Math.min(ROW_LIST_MAX_HEIGHT, availableHeight)}px`,
              });
            },
          }),
        ],
      })
        .then(({ x, y }) => {
          Object.assign(popup.style, { left: `${x}px`, top: `${y}px` });
        })
        .catch(console.error);
    });
    this.querySelector(
      `#${rowOptionId(this.rowActive$.peek())}`
    )?.scrollIntoView?.({
      block: 'nearest',
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.stopPlacingRows?.();
    this.stopPlacingRows = undefined;
  }

  private get input() {
    return this.querySelector<HTMLTextAreaElement>('.formula-editor-input');
  }

  private get search() {
    return this.querySelector<HTMLInputElement>('.formula-editor-search');
  }

  private items() {
    return [
      ...this.querySelectorAll<HTMLButtonElement>('.formula-editor-item'),
    ];
  }

  /** The draft as Save writes it: `undefined` clears, `null` refuses. */
  private definitionToSave(): FormulaDefinition | undefined | null {
    const compiled = this.compiled$.value;
    if (!compiled) return undefined;
    return compiled.status === 'ready' ? compiled.definition : null;
  }

  readonly save = () => {
    const definition = this.definitionToSave();
    if (definition === null) return;
    // An unchanged write pushes an empty undo entry.
    const stored = readFormulaDefinition(this.property.data$.peek());
    if (
      definition?.expression !== stored?.expression ||
      definition?.version !== stored?.version
    ) {
      this.property.dataUpdate((): Partial<FormulaPropertyData> => ({
        definition,
      }));
    }
    this.onClose();
  };

  readonly cancel = () => {
    this.onClose();
  };

  private readonly onInput = (event: Event) => {
    const input = event.target as HTMLTextAreaElement;
    this.draft$.value = input.value;
    this.caret$.value = input.selectionStart;
  };

  private readonly onCaret = (event: Event) => {
    this.caret$.value = (event.target as HTMLTextAreaElement).selectionStart;
  };

  private readonly onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      this.save();
    }
  };

  private readonly clearSearch = () => {
    this.search$.value = '';
    this.search?.focus();
  };

  private readonly onSearchKeydown = (event: KeyboardEvent) => {
    // As in the base's search: Escape clears the text first, and only an
    // empty field lets it close the editor (the popup skips a handled key).
    if (event.key === 'Escape' && this.search$.value) {
      event.preventDefault();
      this.clearSearch();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.items()[0]?.focus();
      return;
    }
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      this.items()[0]?.click();
    }
  };

  /** Arrows walk the entries; up from the first goes back to the search. */
  private readonly onListKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = this.items();
    const at = items.findIndex(item => item === document.activeElement);
    const next = event.key === 'ArrowDown' ? at + 1 : at - 1;
    if (next < 0) {
      this.search?.focus();
      return;
    }
    items[Math.min(next, items.length - 1)]?.focus();
  };

  private insert(text: string) {
    const input = this.input;
    const start = input?.selectionStart ?? this.draft$.value.length;
    const end = input?.selectionEnd ?? start;
    const next = insertAt(this.draft$.value, start, end, text);
    this.draft$.value = next.expression;
    this.caret$.value = next.caret;
    // Back on the field, the help follows the caret again.
    this.pointed$.value = undefined;
    if (!input) return;
    input.value = next.expression;
    input.focus();
    input.setSelectionRange(next.caret, next.caret);
  }

  /**
   * A reading comes complete on the first tracked measure, the measure
   * selected: a click on another property, or typing, replaces it.
   */
  private insertReading(fn: FormulaFunction) {
    const source = this.source;
    const measure = source.properties$.value.find(
      id => id !== this.property.id && source.isFormulaSeriesProperty?.(id)
    );
    if (measure === undefined) {
      this.insert(functionInsertion(fn));
      return;
    }
    const name = source.propertyNameGet(measure);
    const start = this.input?.selectionStart ?? this.draft$.value.length;
    this.insert(readingInsertion(fn, name));
    const from = start + fn.name.length + 1;
    // Inside the call, the help stays on the reading.
    this.caret$.value = from;
    this.input?.setSelectionRange(from, from + propertyReference(name).length);
  }

  private select(error: FormulaError) {
    const input = this.input;
    if (!input) return;
    input.focus();
    input.setSelectionRange(error.start, Math.max(error.end, error.start + 1));
  }

  private point(pointed: Pointed | undefined) {
    return () => {
      this.pointed$.value = pointed;
    };
  }

  private renderList() {
    const query = foldForSearch(this.search$.value.trim());
    const matches = (text: string) => foldForSearch(text).includes(query);
    const source = this.source;
    const properties = source.properties$.value
      .filter(id => id !== this.property.id)
      .map(id => ({ id, name: source.propertyNameGet(id) }))
      .filter(({ name }) => matches(name));
    // The readings only where a measure is tracked: elsewhere they could not
    // compile.
    const catalogue = formulaSeriesAvailable(source)
      ? ALL_FUNCTIONS
      : FORMULA_FUNCTIONS;
    const families = (
      Object.keys(
        DATABASE_FORMULA_FAMILY_WORDINGS
      ) as FormulaFunction['family'][]
    )
      .map(family => ({
        family,
        functions: catalogue.filter(
          fn => fn.family === family && matches(fn.name)
        ),
      }))
      .filter(({ functions }) => functions.length);
    const empty = !properties.length && !families.length;
    const clear = this.wording(DATE_PICKER_CLEAR);
    return html`<div class="formula-editor-list">
      <div class="formula-editor-search-box">
        <span class="formula-editor-search-icon" aria-hidden="true"
          >${SearchIcon()}</span
        >
        <input
          class="formula-editor-search"
          data-testid="formula-editor-search"
          type="text"
          .value="${this.search$.value}"
          placeholder="${this.wording(DATABASE_FORMULA_SEARCH)}"
          aria-label="${this.wording(DATABASE_FORMULA_SEARCH)}"
          @input="${(event: Event) => {
            this.search$.value = (event.target as HTMLInputElement).value;
          }}"
          @keydown="${this.onSearchKeydown}"
        />
        <button
          class="formula-editor-search-clear"
          data-testid="formula-editor-search-clear"
          tabindex="-1"
          aria-label="${clear}"
          title="${clear}"
          @mousedown="${(event: MouseEvent) => event.preventDefault()}"
          @click="${this.clearSearch}"
        >
          ${CloseIcon()}
        </button>
      </div>
      <div
        class="formula-editor-items"
        @keydown="${this.onListKeydown}"
        @pointerleave="${this.point(undefined)}"
      >
        ${
          empty
            ? html`<div class="formula-editor-heading">
              ${this.wording(DATABASE_FORMULA_NO_MATCH)}
            </div>`
            : nothing
        }
        ${
          properties.length
            ? html`<div class="formula-editor-heading">
              ${this.wording(DATA_VIEW_PROPERTIES)}
            </div>`
            : nothing
        }
        ${repeat(
          properties,
          ({ id }) => id,
          ({ id, name }) =>
            html`<button
              class="formula-editor-item"
              data-testid="formula-editor-property"
              tabindex="-1"
              title="${propertyReference(name)}"
              @click="${() => this.insert(propertyReference(name))}"
              @pointerenter="${this.point({ kind: 'property', id })}"
              @focus="${this.point({ kind: 'property', id })}"
            ><span class="formula-editor-item-name">${name}</span></button>`
        )}
        ${families.map(
          ({ family, functions }) =>
            html`<div class="formula-editor-heading">
                ${this.wording(DATABASE_FORMULA_FAMILY_WORDINGS[family])}
              </div>
              ${repeat(
                functions,
                fn => fn.name,
                fn =>
                  html`<button
                    class="formula-editor-item"
                    data-testid="formula-editor-function"
                    tabindex="-1"
                    title="${fn.signature}"
                    @click="${() =>
                      fn.family === 'series'
                        ? this.insertReading(fn)
                        : this.insert(functionInsertion(fn))}"
                    @pointerenter="${this.point({ kind: 'function', fn })}"
                    @focus="${this.point({ kind: 'function', fn })}"
                  ><span class="formula-editor-item-name formula-editor-code"
                    >${fn.name}</span
                  ><span class="formula-editor-item-args formula-editor-code"
                    >${fn.signature.slice(fn.name.length)}</span
                  ></button>`
              )}`
        )}
      </div>
    </div>`;
  }

  private valueText(id: string, rowId: string): string {
    const value = cellAsFormulaValue(this.source, id, rowId);
    if (value === undefined) return this.wording(DATABASE_FORMULA_UNREADABLE);
    return (
      formulaValueText(value) ||
      this.wording(DATABASE_FORMULA_KIND_WORDINGS.empty)
    );
  }

  private renderHelp() {
    const pointed = this.pointed$.value;
    if (pointed?.kind === 'property') {
      const rowId = this.previewRowId$.value;
      return html`<div class="formula-editor-code">
          ${propertyReference(this.source.propertyNameGet(pointed.id))}
        </div>
        ${
          rowId
            ? html`<div class="formula-editor-muted">
              ${this.wording(DATABASE_FORMULA_PROPERTY_VALUE, {
                value: this.valueText(pointed.id, rowId),
              })}
            </div>`
            : nothing
        }`;
    }
    const name = callAt(this.draft$.value, this.caret$.value);
    const fn =
      pointed?.kind === 'function'
        ? pointed.fn
        : ALL_FUNCTIONS.find(f => f.name === name);
    if (!fn) {
      return html`<div class="formula-editor-muted">
        ${this.wording(DATABASE_FORMULA_HINT)}
      </div>`;
    }
    const reading =
      fn.family === 'series'
        ? DATABASE_FORMULA_SERIES_HELP[fn.name]
        : undefined;
    return html`<div class="formula-editor-muted">
        ${this.wording(DATABASE_FORMULA_FAMILY_WORDINGS[fn.family])}
      </div>
      <div class="formula-editor-code" data-testid="formula-editor-help">
        ${fn.signature}
      </div>
      ${
        reading
          ? html`<div data-testid="formula-editor-reading-help">
              ${this.wording(reading)}
            </div>`
          : nothing
      }`;
  }

  /**
   * The previewed value as its cell reads it: a number in the host's locale,
   * two decimals at most (`5,67` in French). Only the text is rounded.
   */
  private previewText(value: FormulaValue): string {
    if (typeof value !== 'number') return formulaValueText(value);
    const std = this.source.serviceGet(EditorHostKey)?.std;
    return formatFormulaNumber(value, std ? formatLocale(std) : 'en-US');
  }

  /** How many readings a moving average found in its window, the gap marked. */
  private renderCoverage(coverage: { measured: number; expected: number }) {
    const missing = coverage.expected - coverage.measured;
    return html`<div
      class="formula-editor-coverage formula-editor-muted"
      data-testid="formula-editor-coverage"
      ?data-gap="${missing > 0}"
    >
      <span>${this.wording(DATABASE_FORMULA_COVERAGE, { ...coverage })}</span>
      ${
        missing > 0
          ? html`<strong>
              ${this.wording(DATABASE_FORMULA_COVERAGE_GAP, { missing })}
            </strong>`
          : nothing
      }
    </div>`;
  }

  /** A row's title, or its place in the view: never its id. */
  private rowLabel(rowId: string, index: number): string {
    const source = this.source;
    const title = source.properties$.value.find(
      id => source.propertyTypeGet(id) === 'title'
    );
    const text = title
      ? formulaValueText(cellAsFormulaValue(source, title, rowId) ?? null)
      : '';
    return (
      text || this.wording(DATABASE_FORMULA_ROW_NUMBER, { number: index + 1 })
    );
  }

  private renderResult() {
    const result = this.preview$.value;
    if (result?.status === 'error') {
      return html`<div
        class="formula-editor-error"
        data-testid="formula-editor-preview-error"
      >
        ${this.wording(DATABASE_FORMULA_ERROR_WORDINGS[result.error.code])}
      </div>`;
    }
    if (result?.status !== 'ready') return nothing;
    return html`<div class="formula-editor-result">
      <div
        class="formula-editor-result-value"
        data-testid="formula-editor-preview"
      >${this.previewText(result.value)}</div>
      <div class="formula-editor-muted" data-testid="formula-editor-result-type">
        ${this.wording(DATABASE_FORMULA_RESULT_TYPE, {
          type: this.wording(
            DATABASE_FORMULA_KIND_WORDINGS[formulaValueKind(result.value)]
          ),
        })}
      </div>
      ${result.coverage ? this.renderCoverage(result.coverage) : nothing}
    </div>`;
  }

  private renderPreview() {
    const rows = this.rows$.value;
    if (!rows.length) {
      return html`<div class="formula-editor-muted">
        ${this.wording(DATABASE_FORMULA_NO_ROWS)}
      </div>`;
    }
    const current = this.previewRowId$.value;
    const label = current
      ? this.rowLabel(current, Math.max(0, rows.indexOf(current)))
      : '';
    const open = this.rowsOpen$.value;
    const { rows: page, more } = this.rowPage$.value;
    const active = this.rowActive$.value;
    const hasActive = open && active < page.length + (more ? 1 : 0);
    return html`<div class="formula-editor-preview-row formula-editor-muted">
        <span id="${PREVIEW_LABEL_ID}"> ${this.wording(DATABASE_FORMULA_PREVIEW)} </span>
        <div class="formula-editor-row-field">
          <span class="formula-editor-search-icon" aria-hidden="true">${SearchIcon()}</span>
          <input
            class="formula-editor-row-input"
            data-testid="formula-editor-row"
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            aria-labelledby="${PREVIEW_LABEL_ID}"
            aria-autocomplete="list"
            aria-controls="${ROW_LIST_ID}"
            aria-expanded="${open ? 'true' : 'false'}"
            aria-activedescendant="${ifDefined(hasActive ? rowOptionId(active) : undefined)}"
            placeholder="${(open && label) || this.wording(DATABASE_FORMULA_ROW_SEARCH)}"
            .value="${live(open ? this.rowQuery$.value : label)}"
            @focus="${this.openRowList}"
            @click="${this.openRowList}"
            @blur="${this.closeRowList}"
            @input="${this.onRowInput}"
            @keydown="${this.onRowKeydown}"
          />
        </div>
        ${open ? this.renderRowList(page, more, current) : nothing}
      </div>
      ${this.renderResult()}`;
  }

  /**
   * The rows the field offers, a page at a time. The pointer never takes
   * the focus from the field, so the list stays open under it.
   */
  private renderRowList(
    page: { id: string; label: string }[],
    more: boolean,
    current: string | undefined
  ) {
    const active = this.rowActive$.value;
    const option = (index: number, content: unknown, pick: () => void) =>
      html`<div
        id="${rowOptionId(index)}"
        class="formula-editor-row-option"
        role="option"
        aria-selected="${index === active ? 'true' : 'false'}"
        @pointermove="${() => {
          this.rowActive$.value = index;
        }}"
        @click="${pick}"
      >
        ${content}
      </div>`;
    return html`<div
      class="formula-editor-row-popup"
      data-testid="formula-editor-row-list"
      @mousedown="${(event: MouseEvent) => event.preventDefault()}"
    >
      <div
        id="${ROW_LIST_ID}"
        class="formula-editor-row-list"
        role="listbox"
        aria-labelledby="${PREVIEW_LABEL_ID}"
      >
        ${
          page.length
            ? nothing
            : html`<div class="formula-editor-row-empty" role="presentation">
                ${this.wording(DATABASE_FORMULA_ROW_NO_MATCH)}
              </div>`
        }
        ${repeat(
          page,
          ({ id }) => id,
          ({ id, label }, index) =>
            option(
              index,
              html`<span
                  class="formula-editor-row-option-label"
                  data-testid="formula-editor-row-option"
                  >${label}</span
                >${id === current ? DoneIcon() : nothing}`,
              () => this.pickRow(id)
            )
        )}
        ${
          more
            ? option(
                page.length,
                html`<span
                  class="formula-editor-row-option-label formula-editor-row-more"
                  data-testid="formula-editor-row-more"
                  >${this.wording(FEED_LOAD_MORE)}</span
                >`,
                this.loadMoreRows
              )
            : nothing
        }
      </div>
    </div>`;
  }

  /** Opens on a first page of every row, the shown one under the keys. */
  private readonly openRowList = () => {
    if (this.rowsOpen$.peek()) return;
    this.rowQuery$.value = '';
    this.rowLimit$.value = ROW_PAGE;
    const current = this.previewRowId$.peek();
    const at = this.rowPage$.peek().rows.findIndex(({ id }) => id === current);
    this.rowActive$.value = Math.max(0, at);
    // Open, the field is empty and names the shown row in grey: the first
    // key typed starts a search, never an edit of that name.
    this.rowsOpen$.value = true;
  };

  /** Closes the list; the field shows the previewed row again. */
  private readonly closeRowList = () => {
    this.rowsOpen$.value = false;
    this.rowQuery$.value = '';
  };

  private pickRow(id: string) {
    this.previewRow$.value = id;
    this.closeRowList();
  }

  /** The next page; the keys land on its first row. */
  private readonly loadMoreRows = () => {
    this.rowActive$.value = this.rowPage$.peek().rows.length;
    this.rowLimit$.value += ROW_PAGE;
  };

  private readonly onRowInput = (event: Event) => {
    this.rowQuery$.value = (event.target as HTMLInputElement).value;
    this.rowLimit$.value = ROW_PAGE;
    this.rowActive$.value = 0;
    this.rowsOpen$.value = true;
  };

  /**
   * The combobox keys: arrows walk the options, Enter picks one (or loads
   * more), Escape closes the list alone: the editor stays (the popup skips a
   * handled key), and only Escape on a closed list closes the editor.
   */
  private readonly onRowKeydown = (event: KeyboardEvent) => {
    if (event.isComposing) return;
    const open = this.rowsOpen$.peek();
    const { rows, more } = this.rowPage$.peek();
    const count = rows.length + (more ? 1 : 0);
    const active = this.rowActive$.peek();
    if (event.key === 'Escape') {
      if (!open) return;
      event.preventDefault();
      this.closeRowList();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        this.openRowList();
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      this.rowActive$.value = Math.min(Math.max(active + step, 0), count - 1);
      return;
    }
    if (event.key !== 'Enter' || !open || !count) return;
    event.preventDefault();
    const row = rows[active];
    if (row) this.pickRow(row.id);
    else if (more) this.loadMoreRows();
  };

  private renderDebug() {
    const compiled = this.compiled$.value;
    if (!this.debug$.value || compiled?.status !== 'ready') return nothing;
    const rowId = this.previewRowId$.value;
    const source = this.source;
    const { expression, dependencies } = compiled.definition;
    return html`<div class="formula-editor-section">
      <div class="formula-editor-muted">
        ${this.wording(DATABASE_FORMULA_DEBUG_EXPRESSION)}
      </div>
      <div class="formula-editor-code" data-testid="formula-editor-canonical">
        ${expression}
      </div>
      ${
        rowId && dependencies.length
          ? html`<div class="formula-editor-muted">
              ${this.wording(DATABASE_FORMULA_DEBUG_VALUES)}
            </div>
            ${repeat(
              dependencies,
              id => id,
              id =>
                html`<div
                  class="formula-editor-code"
                  data-testid="formula-editor-dependency"
                >
                  ${this.wording(DATABASE_FORMULA_DEBUG_VALUE, {
                    name: source.propertyNameGet(id),
                    value: this.valueText(id, rowId),
                  })}
                </div>`
            )}`
          : nothing
      }
    </div>`;
  }

  /** The error and where it is, or the keys: one line that never grows. */
  private renderStatus() {
    const compiled = this.compiled$.value;
    if (compiled?.status !== 'error') {
      return html`<div class="formula-editor-status" id="${STATUS_ID}">
        <span class="formula-editor-muted">
          ${this.wording(DATABASE_FORMULA_SHORTCUTS)}
        </span>
      </div>`;
    }
    const { error } = compiled;
    const message = this.wording(DATABASE_FORMULA_ERROR_WORDINGS[error.code]);
    const { before, marked, after } = errorExcerpt(
      this.draft$.value,
      error.start,
      error.end
    );
    return html`<div
      class="formula-editor-status formula-editor-error"
      id="${STATUS_ID}"
      data-testid="formula-editor-error"
      role="alert"
    >
      <span>${message}</span>
      <button
        class="formula-editor-error-excerpt"
        title="${message}"
        @click="${() => this.select(error)}"
      >${before}<mark data-testid="formula-editor-error-span">${marked}</mark
      >${after}</button>
    </div>`;
  }

  override render() {
    const invalid = this.compiled$.value?.status === 'error';
    return html`<textarea
        class="formula-editor-input"
        data-testid="formula-editor-input"
        spellcheck="false"
        .value="${this.draft$.value}"
        placeholder="${this.wording(DATABASE_FORMULA_PLACEHOLDER)}"
        aria-label="${this.wording(DATABASE_FORMULA_INPUT_LABEL, {
          name: this.source.propertyNameGet(this.property.id),
        })}"
        aria-describedby="${STATUS_ID}"
        aria-invalid="${invalid ? 'true' : 'false'}"
        @input="${this.onInput}"
        @click="${this.onCaret}"
        @keyup="${this.onCaret}"
        @keydown="${this.onKeydown}"
      ></textarea>
      ${this.renderStatus()}
      <div class="formula-editor-body">
        ${this.renderList()}
        <div class="formula-editor-side">
          <div class="formula-editor-section formula-editor-help">
            ${this.renderHelp()}
          </div>
          <div class="formula-editor-section">${this.renderPreview()}</div>
          ${this.renderDebug()}
        </div>
      </div>
      <div class="formula-editor-footer">
        <label class="formula-editor-toggle">
          <input
            type="checkbox"
            data-testid="formula-editor-debug"
            .checked="${this.debug$.value}"
            @change="${(event: Event) => {
              this.debug$.value = (event.target as HTMLInputElement).checked;
            }}"
          />
          ${this.wording(DATABASE_FORMULA_DEBUG)}
        </label>
        <button
          class="formula-editor-button"
          data-testid="formula-editor-cancel"
          @click="${this.cancel}"
        >
          ${this.wording(CANCEL_LABEL)}
        </button>
        <button
          class="formula-editor-button"
          data-primary
          data-testid="formula-editor-save"
          ?disabled="${this.definitionToSave() === null}"
          @click="${this.save}"
        >
          ${this.wording(SAVE_LABEL)}
        </button>
      </div>`;
  }
}
