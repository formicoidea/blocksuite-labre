import {
  CANCEL_LABEL,
  FILTERABLE_LIST_SEARCH_PLACEHOLDER,
  SAVE_LABEL,
} from '@labre/affine-components/translations';
import {
  compileFormula,
  type FormulaCompileResult,
  type FormulaDefinition,
  type FormulaError,
  type FormulaFunction,
  FORMULA_FUNCTIONS,
  formatFormula,
  type FormulaResult,
  type Property,
  type Wording,
} from '@labre/affine-database-engine';
import { DATA_VIEW_PROPERTIES } from '@labre/affine-database-engine/translations';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import { ShadowlessElement } from '@labre/std';
import { computed, signal } from '@preact/signals-core';
import { css, html, nothing } from 'lit';
import { property as litProperty } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import {
  DATABASE_FORMULA_DEBUG,
  DATABASE_FORMULA_DEBUG_EXPRESSION,
  DATABASE_FORMULA_DEBUG_VALUE,
  DATABASE_FORMULA_DEBUG_VALUES,
  DATABASE_FORMULA_ERROR_WORDINGS,
  DATABASE_FORMULA_FAMILY_WORDINGS,
  DATABASE_FORMULA_KIND_WORDINGS,
  DATABASE_FORMULA_NO_ROWS,
  DATABASE_FORMULA_PLACEHOLDER,
  DATABASE_FORMULA_PREVIEW,
  DATABASE_FORMULA_RESULT_TYPE,
  DATABASE_FORMULA_UNREADABLE,
} from '../../translations.js';
import {
  cellAsFormulaValue,
  evaluateDefinition,
  formulaPropertiesOf,
  type FormulaPropertyData,
  formulaValueKind,
  formulaValueText,
  readFormulaDefinition,
} from './values.js';

/** What an empty error span marks: a no-break space, so the mark shows. */
const MARK_PLACEHOLDER = '\u00a0';

/** Rows the preview offers: a picker, not a browser. */
const PREVIEW_ROWS = 50;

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

/** What the editor reopens on: the stored definition, names in place of ids. */
export function draftOf(property: Property): string {
  const source = property.view.manager.dataSource;
  const definition = readFormulaDefinition(property.data$.value);
  return definition
    ? formatFormula(definition, formulaPropertiesOf(source))
    : '';
}

/**
 * The formula editor (dashboard V3, lot F): opened from the property menu
 * over the view, never in a side panel. The expression, the properties and
 * functions to insert, the signature of the call the caret is in, the
 * result and its type on a chosen row, and a debug pane with the stored
 * expression and the values it read. Save writes the definition once;
 * Cancel and Escape write nothing. A compile error (syntax, unknown name, a
 * cycle) disables Save and marks its span.
 */
export class FormulaEditor extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    affine-database-formula-editor {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 640px;
      max-width: calc(100vw - 16px);
      max-height: min(560px, calc(100vh - 16px));
      padding: 12px;
      box-sizing: border-box;
      border-radius: 8px;
      border: 1px solid var(--affine-border-color);
      background: var(--affine-background-overlay-panel-color);
      box-shadow: var(--affine-menu-shadow);
      color: var(--affine-text-primary-color);
      font-size: 14px;
      line-height: 22px;
    }
    .formula-editor-input {
      width: 100%;
      min-height: 72px;
      box-sizing: border-box;
      padding: 8px;
      border-radius: 4px;
      border: 1px solid var(--affine-border-color);
      background: transparent;
      color: inherit;
      font-family: var(--affine-font-code-family);
      font-size: 13px;
      resize: vertical;
    }
    .formula-editor-input:focus-visible {
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -1px;
    }
    .formula-editor-body {
      display: flex;
      gap: 12px;
      min-height: 0;
      flex: 1;
    }
    .formula-editor-list {
      width: 240px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-height: 0;
    }
    .formula-editor-items {
      overflow-y: auto;
      max-height: 280px;
    }
    .formula-editor-side {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      overflow-y: auto;
    }
    .formula-editor-heading {
      font-size: 12px;
      color: var(--affine-text-secondary-color);
      padding: 4px 4px 0;
    }
    .formula-editor-item {
      display: block;
      width: 100%;
      min-height: 28px;
      padding: 0 8px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: inherit;
      text-align: left;
      font: inherit;
      cursor: pointer;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .formula-editor-item:hover,
    .formula-editor-item:focus-visible {
      background: var(--affine-hover-color);
      outline: none;
    }
    .formula-editor-code {
      font-family: var(--affine-font-code-family);
      font-size: 13px;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .formula-editor-muted {
      color: var(--affine-text-secondary-color);
    }
    .formula-editor-error {
      color: var(--affine-error-color);
    }
    .formula-editor-error mark {
      background: transparent;
      color: inherit;
      text-decoration: underline wavy;
      cursor: pointer;
    }
    .formula-editor-search,
    .formula-editor-row {
      height: 28px;
      padding: 0 8px;
      border-radius: 4px;
      border: 1px solid var(--affine-border-color);
      background: transparent;
      color: inherit;
      font: inherit;
    }
    .formula-editor-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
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
  private readonly debug$ = signal(false);
  /** The list entry under the pointer, whose help shows over the caret's. */
  private readonly hovered$ = signal<FormulaFunction | undefined>(undefined);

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

  private readonly rows$ = computed(() =>
    this.source.rows$.value.slice(0, PREVIEW_ROWS)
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
    this.draft$.value = draftOf(this.property);
    this.caret$.value = this.draft$.value.length;
  }

  override firstUpdated() {
    const input = this.input;
    input?.focus();
    input?.setSelectionRange(this.caret$.value, this.caret$.value);
  }

  private get input() {
    return this.querySelector<HTMLTextAreaElement>('.formula-editor-input');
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
    this.property.dataUpdate((): Partial<FormulaPropertyData> => ({
      definition,
    }));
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

  private insert(text: string) {
    const input = this.input;
    const start = input?.selectionStart ?? this.draft$.value.length;
    const end = input?.selectionEnd ?? start;
    const next = insertAt(this.draft$.value, start, end, text);
    this.draft$.value = next.expression;
    this.caret$.value = next.caret;
    if (!input) return;
    input.value = next.expression;
    input.focus();
    input.setSelectionRange(next.caret, next.caret);
  }

  private select(error: FormulaError) {
    const input = this.input;
    if (!input) return;
    input.focus();
    input.setSelectionRange(error.start, error.end);
  }

  private renderList() {
    const query = this.search$.value.trim().toLowerCase();
    const matches = (text: string) => text.toLowerCase().includes(query);
    const source = this.source;
    const properties = source.properties$.value
      .filter(id => id !== this.property.id)
      .map(id => ({ id, name: source.propertyNameGet(id) }))
      .filter(({ name }) => matches(name));
    const families = Object.keys(
      DATABASE_FORMULA_FAMILY_WORDINGS
    ) as FormulaFunction['family'][];
    return html`<div class="formula-editor-list">
      <input
        class="formula-editor-search"
        data-testid="formula-editor-search"
        .value="${this.search$.value}"
        placeholder="${this.wording(FILTERABLE_LIST_SEARCH_PLACEHOLDER)}"
        @input="${(event: Event) => {
          this.search$.value = (event.target as HTMLInputElement).value;
        }}"
      />
      <div class="formula-editor-items">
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
          ({ name }) =>
            html`<button
              class="formula-editor-item"
              data-testid="formula-editor-property"
              @click="${() => this.insert(propertyReference(name))}"
            >
              ${name}
            </button>`
        )}
        ${families.map(family => {
          const functions = FORMULA_FUNCTIONS.filter(
            fn => fn.family === family && matches(fn.name)
          );
          if (!functions.length) return nothing;
          return html`<div class="formula-editor-heading">
              ${this.wording(DATABASE_FORMULA_FAMILY_WORDINGS[family])}
            </div>
            ${repeat(
              functions,
              fn => fn.name,
              fn =>
                html`<button
                  class="formula-editor-item formula-editor-code"
                  data-testid="formula-editor-function"
                  @click="${() => this.insert(`${fn.name}(`)}"
                  @pointerenter="${() => (this.hovered$.value = fn)}"
                  @pointerleave="${() => (this.hovered$.value = undefined)}"
                  @focus="${() => (this.hovered$.value = fn)}"
                  @blur="${() => (this.hovered$.value = undefined)}"
                >
                  ${fn.name}
                </button>`
            )}`;
        })}
      </div>
    </div>`;
  }

  private renderHelp() {
    const name = callAt(this.draft$.value, this.caret$.value);
    const fn =
      this.hovered$.value ?? FORMULA_FUNCTIONS.find(f => f.name === name);
    if (!fn) return nothing;
    return html`<div
      class="formula-editor-code"
      data-testid="formula-editor-help"
    >
      ${fn.signature}
    </div>`;
  }

  private rowLabel(rowId: string): string {
    const source = this.source;
    const title = source.properties$.value.find(
      id => source.propertyTypeGet(id) === 'title'
    );
    const text = title
      ? formulaValueText(cellAsFormulaValue(source, title, rowId) ?? null)
      : '';
    return text || rowId;
  }

  private renderPreview() {
    const rows = this.rows$.value;
    if (!rows.length) {
      return html`<div class="formula-editor-muted">
        ${this.wording(DATABASE_FORMULA_NO_ROWS)}
      </div>`;
    }
    const result = this.preview$.value;
    return html`<label class="formula-editor-muted">
        ${this.wording(DATABASE_FORMULA_PREVIEW)}
        <select
          class="formula-editor-row"
          data-testid="formula-editor-row"
          @change="${(event: Event) => {
            this.previewRow$.value = (event.target as HTMLSelectElement).value;
          }}"
        >
          ${repeat(
            rows,
            id => id,
            id =>
              html`<option
                value="${id}"
                ?selected="${id === this.previewRowId$.value}"
              >
                ${this.rowLabel(id)}
              </option>`
          )}
        </select>
      </label>
      ${
        result?.status === 'ready'
          ? html`<div
              class="formula-editor-code"
              data-testid="formula-editor-preview"
            >
              ${formulaValueText(result.value)}
            </div>
            <div
              class="formula-editor-muted"
              data-testid="formula-editor-result-type"
            >
              ${this.wording(DATABASE_FORMULA_RESULT_TYPE, {
                type: this.wording(
                  DATABASE_FORMULA_KIND_WORDINGS[formulaValueKind(result.value)]
                ),
              })}
            </div>`
          : nothing
      }
      ${
        result?.status === 'error'
          ? html`<div
            class="formula-editor-error"
            data-testid="formula-editor-preview-error"
          >
            ${this.wording(DATABASE_FORMULA_ERROR_WORDINGS[result.error.code])}
          </div>`
          : nothing
      }`;
  }

  private renderDebug() {
    const compiled = this.compiled$.value;
    const rowId = this.previewRowId$.value;
    const toggle = html`<label class="formula-editor-muted">
      <input
        type="checkbox"
        data-testid="formula-editor-debug"
        .checked="${this.debug$.value}"
        @change="${(event: Event) => {
          this.debug$.value = (event.target as HTMLInputElement).checked;
        }}"
      />
      ${this.wording(DATABASE_FORMULA_DEBUG)}
    </label>`;
    if (!this.debug$.value || compiled?.status !== 'ready') return toggle;
    const source = this.source;
    const { expression, dependencies } = compiled.definition;
    return html`${toggle}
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
              id => {
                const value = cellAsFormulaValue(source, id, rowId);
                return html`<div
                  class="formula-editor-code"
                  data-testid="formula-editor-dependency"
                >
                  ${this.wording(DATABASE_FORMULA_DEBUG_VALUE, {
                    name: source.propertyNameGet(id),
                    value:
                      value === undefined
                        ? this.wording(DATABASE_FORMULA_UNREADABLE)
                        : formulaValueText(value),
                  })}
                </div>`;
              }
            )}`
          : nothing
      }`;
  }

  private renderCompileError() {
    const compiled = this.compiled$.value;
    if (compiled?.status !== 'error') return nothing;
    const { error } = compiled;
    const draft = this.draft$.value;
    // An empty span still marks where the reader looks: one character wide.
    const end = Math.max(error.end, error.start + 1);
    return html`<div
      class="formula-editor-error"
      data-testid="formula-editor-error"
    >
      ${this.wording(DATABASE_FORMULA_ERROR_WORDINGS[error.code])}
      <div class="formula-editor-code">
        ${draft.slice(0, error.start)}<mark
          data-testid="formula-editor-error-span"
          @click="${() => this.select(error)}"
          >${draft.slice(error.start, end) || MARK_PLACEHOLDER}</mark
        >${draft.slice(end)}
      </div>
    </div>`;
  }

  override render() {
    return html`<textarea
        class="formula-editor-input"
        data-testid="formula-editor-input"
        spellcheck="false"
        .value="${this.draft$.value}"
        placeholder="${this.wording(DATABASE_FORMULA_PLACEHOLDER)}"
        @input="${this.onInput}"
        @click="${this.onCaret}"
        @keyup="${this.onCaret}"
        @keydown="${this.onKeydown}"
      ></textarea>
      ${this.renderCompileError()}
      <div class="formula-editor-body">
        ${this.renderList()}
        <div class="formula-editor-side">
          ${this.renderHelp()} ${this.renderPreview()} ${this.renderDebug()}
        </div>
      </div>
      <div class="formula-editor-footer">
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
