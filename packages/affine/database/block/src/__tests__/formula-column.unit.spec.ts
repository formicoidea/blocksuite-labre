/**
 * The `formula` column (dashboard V3, lot F): a definition stored in the
 * column's data, a value computed at read by the data source, and the
 * editor that writes the definition from the property menu.
 *
 * What it would have caught:
 * - a formula cell writable through any view path, or stored;
 * - quantity 3 × price 12 not reading 36, or a change of quantity not
 *   recomputing (the cell read a cached value);
 * - a select read as its option id instead of the name the reader typed;
 * - a cycle stored by a concurrent edit recursing instead of reading as an
 *   error;
 * - an error read as `0` by the filters and statistics (it is `null`);
 * - the editor writing on Cancel, saving a definition that does not
 *   compile, or reopening on ids instead of names;
 * - the editor hung on the menu entry that leaves with the menu (it sat
 *   off the top of the window), its height following its content (it
 *   jumped on a search or an error), a function row three lines tall (the
 *   template's whitespace kept by `pre-wrap`), or a key typed in the
 *   formula reaching the view under the popup;
 * - the preview row picked in a native select, or in a menu that drew every
 *   row at once, searched only the first fifty and let its search scroll
 *   into the edge (labre recette of 2026-12-17): the field lists ten rows,
 *   searches the whole source, words in any order, case and accents
 *   ignored, and « Load more » adds ten;
 * - the search's Escape closing the editor over a text it should clear, or
 *   the row field's Escape closing it over an open list;
 * - the column missing from the inline database's type list;
 * - `join` over a relation writing the ids of the pages, or the title of a
 *   page closed to this reader;
 * - a relation link the reader cannot see (no right, host still loading,
 *   no host) entering a formula, even as a count;
 * - a statistic or a chart over a failing formula, or over a relation not
 *   loaded yet, reading as definitive;
 * - the readings offered where no measure is tracked (they cannot compile),
 *   inserted as a bare `name(` the reader must complete blind, or a moving
 *   average over a gap previewed as if every reading were measured;
 * - the preview writing 17 / 3 as `5.666666666666667` where the French cell
 *   reads `5,67`, or a reading's help (its signature set off by the
 *   template's blank line) pushing the coverage out of the panel (labre
 *   recette of 2026-12-17, 1280×800).
 */
import {
  effects as contextMenuEffects,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { Container } from '@labre/global/di';
import type { DatabaseBlockModel } from '@labre/affine-model';
import { fillPlaceholders } from '@labre/affine-shared/services';
import type { InsertToPosition } from '@labre/affine-shared/utils';
import {
  compileFormula,
  type DataSource,
  type FormulaDefinition,
  type FormulaResult,
  type Property,
  type PropertyMetaConfig,
  t,
  type TypeInstance,
} from '@labre/affine-database-engine';
import { effects as dataViewEffects } from '@labre/affine-database-engine/effects';
import { propertyPresets } from '@labre/affine-database-engine/property-presets';
import type { BlockStdScope, EditorHost } from '@labre/std';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { EditorHostKey } from '../context/host-context.js';
import { HostedDataSourceBase } from '../external-data-source.js';
import { coverageGap } from '../properties/formula/cell-renderer.js';
import { FormulaEditor } from '../properties/formula/editor.js';
import {
  callAt,
  draftOf,
  errorExcerpt,
  findRows,
  functionInsertion,
  insertAt,
  matchesWords,
  propertyReference,
  ROW_PAGE,
} from '../properties/formula/editor.js';
import {
  EDITOR_MAX_HEIGHT,
  EDITOR_MIN_HEIGHT,
  editorAnchor,
  editorHeight,
  openFormulaEditor,
} from '../properties/formula/menu.js';
import {
  formulaPageName,
  FormulaReaderKey,
  formulaResultJson,
  formulaResultText,
} from '../properties/formula/values.js';
import {
  databaseBlockProperties,
  evaluateFormulaCell,
  formulaCalculationStatus,
  formulaInputsOf,
  formulaColumnConfig,
  FormulaReaderKey as PublicFormulaReaderKey,
  hostedTextColumnConfig,
  readFormulaDefinition,
  type RelationHost,
  type RelationHostItem,
} from '../properties/index.js';

const EDITOR_TAG = 'affine-database-formula-editor';

beforeAll(() => {
  if (!customElements.get(EDITOR_TAG)) {
    customElements.define(EDITOR_TAG, FormulaEditor);
  }
  // The row picker is the base's button and menu: drawn, not just named.
  if (!customElements.get('data-view-component-button')) dataViewEffects();
  if (!customElements.get('affine-menu')) contextMenuEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

type Column = { name: string; type: string; data: Record<string, unknown> };

const QUANTITY = 3;
const PRICE = 12;
const NEW_QUANTITY = 4;
/** 17 / 3: a quotient with more decimals than a cell draws. */
const DIVIDEND = 17;
const DIVISOR = 3;
/** Midnight of 17 December in Paris (UTC+1): still the 16th in UTC. */
const PARIS_DEC_17 = Date.parse('2026-12-16T23:00:00Z');
const PARIS_DAY = 17;
const UTC_DAY = 16;
const THOUSAND = 1000;
/** A definition version this build does not know. */
const NEWER_VERSION = 2;

class FormulaSource extends HostedDataSourceBase {
  readonly columns = signal<Record<string, Column>>({
    name: { name: 'Name', type: 'text', data: {} },
    qty: { name: 'Quantity', type: 'number', data: {} },
    price: { name: 'Price', type: 'number', data: {} },
    status: {
      name: 'Status',
      type: 'select',
      data: { options: [{ id: 'o1', value: 'Done', color: '' }] },
    },
    total: { name: 'Total', type: 'formula', data: {} },
    rel: { name: 'Projects', type: 'relation', data: { sourceId: 'projects' } },
  });
  readonly cells = signal<Record<string, Record<string, unknown>>>({
    r1: {
      name: 'First',
      qty: QUANTITY,
      price: PRICE,
      status: 'o1',
      // p2 is a row this reader may not see.
      rel: { links: [{ docId: 'p1' }, { docId: 'p2' }] },
    },
    r2: { name: 'Second', qty: null, price: PRICE },
  });

  constructor() {
    super({
      props: { views$: signal([]), views: [] },
      // An empty store scope: the editor asks it for the host's locale.
      store: { provider: new Container().provider() },
    } as unknown as DatabaseBlockModel);
  }

  define(propertyId: string, expression: string) {
    const compiled = compileFormula(
      expression,
      this.properties$.value.map(id => ({
        id,
        name: this.propertyNameGet(id),
      })),
      propertyId
    );
    if (compiled.status !== 'ready') throw new Error(compiled.error.code);
    this.propertyDataSet(propertyId, { definition: compiled.definition });
    return compiled.definition;
  }

  protected getRows(): string[] {
    return Object.keys(this.cells.value);
  }
  protected getProperties(): string[] {
    return Object.keys(this.columns.value);
  }
  protected getCellValue(rowId: string, propertyId: string): unknown {
    return this.cells.value[rowId]?.[propertyId] ?? null;
  }
  protected getPropertyType(propertyId: string): string | undefined {
    return this.columns.value[propertyId]?.type;
  }
  protected getPropertyName(propertyId: string): string {
    return this.columns.value[propertyId]?.name ?? '';
  }
  protected getPropertyData(propertyId: string): Record<string, unknown> {
    return this.columns.value[propertyId]?.data ?? {};
  }
  protected getPropertyDataType(propertyId: string): TypeInstance | undefined {
    const type = this.getPropertyType(propertyId);
    const meta = type ? this.propertyMetaGet(type) : undefined;
    return meta?.config.jsonValue.type({
      data: this.getPropertyData(propertyId),
      dataSource: this,
    });
  }
  protected getPropertyMetas(): PropertyMetaConfig[] {
    return [formulaColumnConfig];
  }
  cellValueChange(rowId: string, propertyId: string, value: unknown): void {
    const cells = this.cells.value;
    this.cells.value = {
      ...cells,
      [rowId]: { ...cells[rowId], [propertyId]: value },
    };
  }
  rowAdd(_position: InsertToPosition | number): string {
    return '';
  }
  rowDelete(): void {}
  rowMove(): void {}
  propertyAdd(): string | undefined {
    return undefined;
  }
  propertyDelete(): void {}
  propertyDuplicate(): string | undefined {
    return undefined;
  }
  propertyDataSet(propertyId: string, data: Record<string, unknown>): void {
    const columns = this.columns.value;
    const column = columns[propertyId];
    if (!column) return;
    this.columns.value = { ...columns, [propertyId]: { ...column, data } };
  }
  propertyMetaGet(type: string): PropertyMetaConfig | undefined {
    const metas: Record<string, PropertyMetaConfig> = {
      text: hostedTextColumnConfig,
      number:
        propertyPresets.numberPropertyConfig as unknown as PropertyMetaConfig,
      select:
        propertyPresets.selectPropertyConfig as unknown as PropertyMetaConfig,
      formula: formulaColumnConfig,
    };
    return metas[type];
  }
  propertyNameSet(): void {}
  propertyTypeSet(): void {}
  protected getNormalPropertyAndIndex() {
    return undefined;
  }
}

/** A relation host listing `rows` for every source; `undefined` is loading. */
function withHost(source: FormulaSource, rows: RelationHostItem[] | undefined) {
  const rows$ = signal(rows);
  const host: RelationHost = {
    sources$: signal([{ id: 'projects', title: 'Projects' }]),
    currentSourceId: 'tasks',
    rows$: () => rows$,
    title$: () => signal(undefined),
    properties$: () => signal([]),
    openRow: () => {},
  };
  source.relationHost = host;
  return rows$;
}

const valueOf = (result: unknown) =>
  (result as FormulaResult | undefined)?.status === 'ready'
    ? (result as { value: unknown }).value
    : result;

describe('the formula column', () => {
  it('is listed by the inline database and named `formula`', () => {
    expect(formulaColumnConfig.type).toBe('formula');
    expect(Object.values(databaseBlockProperties)).toContain(
      formulaColumnConfig
    );
    expect(formulaColumnConfig.config.propertyData.default()).toEqual({});
  });

  it('computes 36, then 48 once the quantity changes', () => {
    const source = new FormulaSource();
    source.define('total', 'prop("Quantity") * prop("Price")');
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(QUANTITY * PRICE);
    source.cellValueChange('r1', 'qty', NEW_QUANTITY);
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(
      NEW_QUANTITY * PRICE
    );
    // The filters, sorts and statistics read a number.
    expect(source.propertyDataTypeGet('total')?.name).toBe(
      t.number.instance().name
    );
  });

  it('is read-only on every view path', () => {
    const source = new FormulaSource();
    expect(source.propertyReadonlyGet('total')).toBe(true);
    expect(source.propertyReadonlyGet('qty')).toBe(false);
  });

  it('distinguishes an unmeasured checkbox from an explicit false', () => {
    const source = new FormulaSource();
    source.columns.value = {
      ...source.columns.value,
      done: { name: 'Done', type: 'checkbox', data: {} },
    };
    source.define('total', 'prop("Done")');
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBeNull();
    source.cellValueChange('r1', 'done', false);
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(false);
    source.cellValueChange('r1', 'done', true);
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(true);
  });

  it('reads a select as its option name', () => {
    const source = new FormulaSource();
    source.define('total', 'prop("Status") == "Done"');
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(true);
    expect(valueOf(source.cellValueGet('r2', 'total'))).toBe(false);
  });

  it('is empty until a definition is written', () => {
    const source = new FormulaSource();
    expect(source.cellValueGet('r1', 'total')).toBeUndefined();
    expect(formulaResultJson(undefined)).toBeNull();
  });

  // The engine once read every date in UTC and wrote every number in
  // en-US: a date picked on the 17th in Paris read 16 with `date()`.
  it('reads dates in the reader zone and writes numbers in the host locale', () => {
    const source = new FormulaSource();
    source.columns.value = {
      ...source.columns.value,
      due: { name: 'Due', type: 'date', data: {} },
      text: { name: 'Text', type: 'formula', data: {} },
    };
    source.cellValueChange('r1', 'due', PARIS_DEC_17);
    source.define('total', 'date(prop("Due"))');
    source.define('text', 'formatNumber(prop("Price") * 1000)');
    // Absent (a host's own source, a server): the engine's UTC and en-US.
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(UTC_DAY);
    expect(valueOf(source.cellValueGet('r1', 'text'))).toBe('12,000');
    source.serviceSet(FormulaReaderKey, {
      locale: 'fr-FR',
      timeZone: 'Europe/Paris',
    });
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(PARIS_DAY);
    expect(valueOf(source.cellValueGet('r1', 'text'))).toBe(
      new Intl.NumberFormat('fr-FR').format(PRICE * THOUSAND)
    );
  });

  // The shell's row sheet builds its own source: without the key from the
  // public entry it read in UTC while the table read in the reader's zone.
  it('reads in the reader zone a source a host builds, through the public key', () => {
    const source = new FormulaSource();
    source.columns.value = {
      ...source.columns.value,
      due: { name: 'Due', type: 'date', data: {} },
    };
    source.cellValueChange('r1', 'due', PARIS_DEC_17);
    source.define('total', 'date(prop("Due"))');
    const reader = { locale: 'fr-FR', timeZone: 'Europe/Paris' };
    const hand = {
      properties$: source.properties$,
      propertyTypeGet: (id: string) => source.propertyTypeGet(id),
      propertyNameGet: (id: string) => source.propertyNameGet(id),
      propertyDataGet: (id: string) => source.propertyDataGet(id),
      propertyMetaGet: (type: string) => source.propertyMetaGet(type),
      cellValueGet: (rowId: string, id: string) =>
        id === 'total' ? undefined : source.cellValueGet(rowId, id),
      serviceGet: (key: unknown) =>
        key === PublicFormulaReaderKey ? reader : null,
    } as unknown as DataSource;
    expect(valueOf(evaluateFormulaCell(hand, 'total', 'r1'))).toBe(PARIS_DAY);
  });

  it('reads a stored cycle as an error, never recursing', () => {
    const source = new FormulaSource();
    const columns = source.columns.value;
    source.columns.value = {
      ...columns,
      other: { name: 'Other', type: 'formula', data: {} },
    };
    const other = source.define('other', 'prop("Quantity") + 1');
    source.define('total', 'prop("Other") + 1');
    // A concurrent edit points `other` back at `total`.
    const looped: FormulaDefinition = {
      ...other,
      expression: 'propId("total") + 1',
      dependencies: ['total'],
    };
    source.propertyDataSet('other', { definition: looped });
    const result = evaluateFormulaCell(source, 'total', 'r1');
    expect(result?.status === 'error' && result.error.code).toBe('cycle');
  });

  it('keeps an error out of the values a filter or a sum reads', () => {
    const error: FormulaResult = {
      status: 'error',
      error: { code: 'division-by-zero', start: 0, end: 1 },
    };
    expect(formulaResultJson(error)).toBeNull();
    expect(formulaResultText(error)).toBe('');
    expect(
      formulaResultJson({
        status: 'ready',
        value: { kind: 'date', start: 1 },
      })
    ).toBe(1);
  });

  it('reads a stored definition and refuses what is not one', () => {
    expect(readFormulaDefinition({})).toBeUndefined();
    expect(
      readFormulaDefinition({ definition: { version: 1, expression: 1 } })
    ).toBeUndefined();
    expect(
      readFormulaDefinition({
        definition: {
          version: NEWER_VERSION,
          expression: 'x',
          dependencies: 'nope',
        },
      })
    ).toEqual({ version: NEWER_VERSION, expression: 'x', dependencies: [] });
  });
});

describe('a formula over a relation', () => {
  it('counts only the rows the host lists to this reader', () => {
    const source = new FormulaSource();
    withHost(source, [{ id: 'p1', title: 'Alpha' }]);
    source.define('total', 'length(prop("Projects"))');
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(1);
    // An empty relation is an empty list, not an error.
    expect(valueOf(source.cellValueGet('r2', 'total'))).toBe(0);
  });

  it('never reads the stored ids while the host loads', () => {
    const source = new FormulaSource();
    const rows$ = withHost(source, undefined);
    source.define('total', 'length(prop("Projects"))');
    expect(evaluateFormulaCell(source, 'total', 'r1')?.status).toBe('error');
    expect(formulaCalculationStatus(source, ['total'])).toBe('loading');
    rows$.value = [{ id: 'p1', title: 'Alpha' }];
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(1);
    expect(formulaCalculationStatus(source, ['total'])).toBe('ready');
  });

  // `join(prop("Relation"), ", ")` wrote the ids of the pages.
  it('writes the names of the pages in a text, as their chips do', () => {
    const source = new FormulaSource();
    const titles = new Map([
      ['p1', signal<string | undefined>('Alpha')],
      ['p2', signal<string | undefined>('')],
      ['p3', signal<string | undefined>(undefined)],
    ]);
    withHost(
      source,
      [...titles.keys()].map(id => ({ id, title: 'the picker title' }))
    );
    source.relationHost = {
      ...source.relationHost!,
      title$: id => titles.get(id)!,
    };
    source.cellValueChange('r1', 'rel', {
      links: [...titles.keys()].map(docId => ({ docId })),
    });
    source.define('total', 'join(prop("Projects"), ", ")');
    // Without a namer (a host's own source, a server): the ids.
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe('p1, p2, p3');

    const std = { getOptional: () => null } as unknown as BlockStdScope;
    const reader = { locale: 'en-US', timeZone: 'UTC' };
    source.serviceSet(FormulaReaderKey, {
      ...reader,
      pageName: formulaPageName(source, std),
    });
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(
      'Alpha, Untitled, No access'
    );
    // A rename shows, and a page closed since hides its title.
    titles.get('p2')!.value = 'Beta';
    titles.get('p1')!.value = undefined;
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(
      'No access, Beta, No access'
    );
    // The page itself keeps its id: `id()`, filters and exports read it.
    source.define('total', 'id(first(prop("Projects")))');
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe('p1');
    source.define('total', 'prop("Projects")');
    expect(
      formulaResultJson(source.cellValueGet('r1', 'total') as FormulaResult)
    ).toEqual(['p1', 'p2', 'p3']);
  });

  it('never reads the stored ids without a host', () => {
    const source = new FormulaSource();
    source.define('total', 'length(prop("Projects"))');
    expect(evaluateFormulaCell(source, 'total', 'r1')?.status).toBe('error');
    expect(formulaCalculationStatus(source, ['total'])).toBe('unavailable');
  });
});

describe('a measure over a formula', () => {
  it('is not definitive while a row fails', () => {
    const source = new FormulaSource();
    source.define('total', '1 / (prop("Price") - prop("Price"))');
    expect(formulaCalculationStatus(source, ['total'])).toBe('error');
    source.define('total', 'prop("Price") * 2');
    expect(formulaCalculationStatus(source, ['total'])).toBe('ready');
    // A column that is no formula says nothing here: its host answers.
    expect(formulaCalculationStatus(source, ['qty'])).toBe('ready');
  });

  it('names every input a formula reads, transitively', () => {
    const source = new FormulaSource();
    const columns = source.columns.value;
    source.columns.value = {
      ...columns,
      other: { name: 'Other', type: 'formula', data: {} },
    };
    source.define('other', 'prop("Quantity") + 1');
    source.define('total', 'prop("Other") * prop("Price")');
    expect(formulaInputsOf(source, ['total']).sort()).toEqual(
      ['other', 'price', 'qty', 'total'].sort()
    );
  });
});

describe('the formula editor helpers', () => {
  it('finds the call the caret sits in', () => {
    expect(callAt('round(1 + ', 'round(1 + '.length)).toBe('round');
    expect(callAt('if(a, max(b, c), ', 'if(a, max(b, c), '.length)).toBe('if');
    expect(callAt('1 + 2', 'x'.length)).toBeUndefined();
  });

  it('inserts over the selection and puts the caret after', () => {
    const b = 'a + '.length;
    expect(insertAt('a + b', b, b + 1, 'prop("Price")')).toEqual({
      expression: 'a + prop("Price")',
      caret: 'a + prop("Price")'.length,
    });
    expect(propertyReference('Say "hi"')).toBe('prop("Say \\"hi\\"")');
  });

  it('matches every word in any order, case and accents ignored', () => {
    expect(matchesWords('Café de Paris', 'paris CAFE')).toBe(true);
    expect(matchesWords('Café de Paris', '  café   ')).toBe(true);
    expect(matchesWords('Café de Paris', 'cafe lyon')).toBe(false);
    expect(matchesWords('Anything', '')).toBe(true);
  });

  it('reads labels only as far as one page and the row after it', () => {
    const ids = Array.from({ length: 100 }, (_, i) => `r${i}`);
    const labelOf = vi.fn((_id: string, index: number) => `Row ${index + 1}`);
    const page = findRows(ids, labelOf, '', ROW_PAGE);
    expect(page.rows.map(r => r.label)).toEqual(
      Array.from({ length: ROW_PAGE }, (_, i) => `Row ${i + 1}`)
    );
    expect(page.more).toBe(true);
    expect(labelOf).toHaveBeenCalledTimes(ROW_PAGE + 1);
    expect(findRows(ids, labelOf, 'row 99', ROW_PAGE)).toEqual({
      rows: [{ id: 'r98', label: 'Row 99' }],
      more: false,
    });
  });
});

function formulaProperty(source: FormulaSource, propertyId = 'total') {
  const data$ = signal(source.propertyDataGet(propertyId));
  const dataUpdate = vi.fn(
    (updater: (data: Record<string, unknown>) => Record<string, unknown>) => {
      source.propertyDataSet(propertyId, {
        ...data$.value,
        ...updater(data$.value),
      });
      data$.value = source.propertyDataGet(propertyId);
    }
  );
  const property = {
    id: propertyId,
    view: { manager: { dataSource: source } },
    data$,
    dataUpdate,
  } as unknown as Property;
  return { property, dataUpdate };
}

function mount(source: FormulaSource, propertyId = 'total') {
  const { property, dataUpdate } = formulaProperty(source, propertyId);
  const editor = new FormulaEditor();
  editor.property = property;
  editor.wording = (wording, params) => fillPlaceholders(wording[1], params);
  const onClose = vi.fn();
  editor.onClose = onClose;
  document.body.append(editor);
  return { editor, dataUpdate, onClose, property };
}

const byTestId = (root: HTMLElement, id: string) =>
  root.querySelector<HTMLElement>(`[data-testid="${id}"]`);

/** Rows past the first two pages: three pages, the last one short. */
const MANY_ROWS = 25;

/** The source with `count` untitled rows, read « Row 1 », « Row 2 »… */
function withRows(source: FormulaSource, count: number) {
  source.cells.value = Object.fromEntries(
    Array.from({ length: count }, (_, i) => [`row${i + 1}`, {}])
  );
  return source;
}

async function rowField(editor: FormulaEditor) {
  await editor.updateComplete;
  return byTestId(editor, 'formula-editor-row') as HTMLInputElement;
}

const rowOptions = (editor: FormulaEditor) =>
  [...editor.querySelectorAll('[data-testid="formula-editor-row-option"]')].map(
    option => option.textContent?.trim()
  );

async function typeRow(
  editor: FormulaEditor,
  field: HTMLInputElement,
  text: string
) {
  field.value = text;
  field.dispatchEvent(new Event('input'));
  await editor.updateComplete;
}

async function type(editor: FormulaEditor, text: string) {
  await editor.updateComplete;
  const input = byTestId(editor, 'formula-editor-input') as HTMLTextAreaElement;
  input.value = text;
  input.setSelectionRange(text.length, text.length);
  input.dispatchEvent(new Event('input'));
  await editor.updateComplete;
}

describe('the formula editor', () => {
  it('reopens on names, never on ids', async () => {
    const source = new FormulaSource();
    source.define('total', 'prop("Quantity") * prop("Price")');
    const { editor, property } = mount(source);
    await editor.updateComplete;
    expect(draftOf(property)).not.toContain('propId');
    expect(
      (byTestId(editor, 'formula-editor-input') as HTMLTextAreaElement).value
    ).toBe(draftOf(property));
  });

  it('previews the result and its type on the first row', async () => {
    const source = new FormulaSource();
    const { editor } = mount(source);
    await type(editor, 'prop("Quantity") * prop("Price")');
    expect(byTestId(editor, 'formula-editor-preview')?.textContent).toContain(
      String(QUANTITY * PRICE)
    );
    expect(
      byTestId(editor, 'formula-editor-result-type')?.textContent
    ).toContain('Number');
  });

  it('previews a number as its cell writes it, in the host locale', async () => {
    const source = new FormulaSource();
    const { editor } = mount(source);
    await type(editor, `${DIVIDEND} / ${DIVISOR}`);
    expect(byTestId(editor, 'formula-editor-preview')?.textContent).toBe(
      '5.67'
    );
    source.serviceSet(EditorHostKey, {
      std: { getOptional: () => ({ language: 'fr-FR' }) },
    } as unknown as EditorHost);
    await type(editor, `${DIVIDEND} / ${DIVISOR} `);
    expect(byTestId(editor, 'formula-editor-preview')?.textContent).toBe(
      '5,67'
    );
    // Only the text is rounded.
    const preview = editor.preview$.value;
    expect(preview?.status === 'ready' && preview.value).toBe(
      DIVIDEND / DIVISOR
    );
  });

  it('marks a syntax error and refuses to save it', async () => {
    const source = new FormulaSource();
    const { editor, dataUpdate } = mount(source);
    await type(editor, 'prop("Quantity") *');
    expect(byTestId(editor, 'formula-editor-error')).not.toBeNull();
    const save = byTestId(editor, 'formula-editor-save') as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    save.click();
    expect(dataUpdate).not.toHaveBeenCalled();
  });

  it('refuses a formula that reads itself', async () => {
    const source = new FormulaSource();
    const { editor } = mount(source);
    await type(editor, 'prop("Total") + 1');
    expect(byTestId(editor, 'formula-editor-error')?.textContent).toContain(
      'depends on itself'
    );
  });

  it('writes nothing on Cancel', async () => {
    const source = new FormulaSource();
    const { editor, dataUpdate, onClose } = mount(source);
    await type(editor, 'prop("Quantity") + 1');
    byTestId(editor, 'formula-editor-cancel')?.click();
    expect(onClose).toHaveBeenCalledOnce();
    expect(dataUpdate).not.toHaveBeenCalled();
    expect(source.cellValueGet('r1', 'total')).toBeUndefined();
  });

  it('saves the definition once and the cell follows', async () => {
    const source = new FormulaSource();
    const { editor, dataUpdate, onClose } = mount(source);
    await type(editor, 'prop("Quantity") * prop("Price")');
    byTestId(editor, 'formula-editor-save')?.click();
    expect(dataUpdate).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
    expect(valueOf(source.cellValueGet('r1', 'total'))).toBe(QUANTITY * PRICE);
  });

  // Save once rewrote an identical definition: an empty undo entry.
  it('only closes when Save finds the stored definition unchanged', async () => {
    const source = new FormulaSource();
    source.define('total', 'prop("Quantity") * prop("Price")');
    const { editor, dataUpdate, onClose } = mount(source);
    await editor.updateComplete;
    byTestId(editor, 'formula-editor-save')?.click();
    expect(onClose).toHaveBeenCalledOnce();
    expect(dataUpdate).not.toHaveBeenCalled();
  });

  it('inserts a property at the caret and shows the help of the call', async () => {
    const source = new FormulaSource();
    const { editor } = mount(source);
    await type(editor, 'round(');
    const quantity = [
      ...editor.querySelectorAll<HTMLElement>(
        '[data-testid="formula-editor-property"]'
      ),
    ].find(item => item.textContent?.trim() === 'Quantity');
    quantity?.click();
    await editor.updateComplete;
    expect(editor.draft$.value).toBe('round(prop("Quantity")');
    expect(byTestId(editor, 'formula-editor-help')?.textContent).toContain(
      'round('
    );
  });
});

describe('the formula editor panel', () => {
  it('cuts an error excerpt around its span, on one line', () => {
    const long = 'prop("Quantity") * 12prop("Name")';
    const at = long.indexOf('prop("Name")');
    expect(errorExcerpt(long, at, at + 4, 4)).toEqual({
      before: '…* 12',
      marked: 'prop',
      after: '("Na…',
    });
    expect(errorExcerpt('a\n+', 2, 2).marked).toBe('+');
    expect(errorExcerpt('1 +', 3, 3).marked).toBe(' ');
  });

  it('inserts a call open on its first argument, closed without any', () => {
    const fn = (signature: string) => ({
      name: signature.slice(0, signature.indexOf('(')),
      family: 'number' as const,
      signature,
    });
    expect(functionInsertion(fn('round(number, decimals?) → number'))).toBe(
      'round('
    );
    expect(functionInsertion(fn('pi() → number'))).toBe('pi()');
  });

  it('takes the room on its side, between its two bounds', () => {
    expect(editorHeight(1000)).toBe(EDITOR_MAX_HEIGHT);
    expect(editorHeight(380.6)).toBe(380);
    expect(editorHeight(100)).toBe(EDITOR_MIN_HEIGHT);
  });

  it('hangs where the menu hung, not on the entry leaving with it', () => {
    const header = document.createElement('div');
    document.body.append(header);
    const target = popupTargetFromElement(header);
    const { menu, close } = popMenu(target, { options: { items: [] } });
    const entry = Object.assign(document.createElement('div'), { menu });
    expect(editorAnchor(entry)).toBe(target);
    close();
    const loose = document.createElement('div');
    expect(editorAnchor(loose).element).toBe(loose);
  });

  it('opens focused on the formula', async () => {
    const { editor } = mount(new FormulaSource());
    await editor.updateComplete;
    expect(document.activeElement).toBe(
      byTestId(editor, 'formula-editor-input')
    );
  });

  it('keeps its height through a search and an error', async () => {
    const { editor } = mount(new FormulaSource());
    await editor.updateComplete;
    const height = editor.getBoundingClientRect().height;
    const search = byTestId(
      editor,
      'formula-editor-search'
    ) as HTMLInputElement;
    search.value = 'zzz';
    search.dispatchEvent(new Event('input'));
    await editor.updateComplete;
    expect(editor.getBoundingClientRect().height).toBe(height);
    await type(editor, 'prop("Quantity") * 12prop("Price")');
    expect(byTestId(editor, 'formula-editor-error')).not.toBeNull();
    expect(editor.getBoundingClientRect().height).toBe(height);
  });

  it('draws every function on one row as tall as a property', async () => {
    const { editor } = mount(new FormulaSource());
    await editor.updateComplete;
    const property = byTestId(editor, 'formula-editor-property');
    const fn = byTestId(editor, 'formula-editor-function');
    const ROW = 28;
    expect(property?.getBoundingClientRect().height).toBe(ROW);
    expect(fn?.getBoundingClientRect().height).toBe(ROW);
    // A fixed-height button may still spill a wrapped signature into the
    // next row. Check every rendered line, including the longest signatures.
    for (const item of editor.querySelectorAll<HTMLElement>(
      '[data-testid="formula-editor-function"]'
    )) {
      expect(item.scrollHeight).toBeLessThanOrEqual(item.clientHeight);
    }
    expect(fn?.getBoundingClientRect().left).toBe(
      property?.getBoundingClientRect().left
    );
  });

  it('walks the list from the search and inserts with Enter', async () => {
    const { editor } = mount(new FormulaSource());
    await editor.updateComplete;
    const search = byTestId(
      editor,
      'formula-editor-search'
    ) as HTMLInputElement;
    search.value = 'roun';
    search.dispatchEvent(new Event('input'));
    await editor.updateComplete;
    // Out of the Tab order: Tab leaves the list in one press.
    expect(
      [...editor.querySelectorAll('.formula-editor-item')].every(
        item => item.getAttribute('tabindex') === '-1'
      )
    ).toBe(true);
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(document.activeElement?.textContent).toContain('round');
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await editor.updateComplete;
    expect(editor.draft$.value).toBe('round(');
    expect(document.activeElement).toBe(
      byTestId(editor, 'formula-editor-input')
    );
  });

  it('keeps its keys from the view under it, but lets Escape close it', async () => {
    const { editor } = mount(new FormulaSource());
    await editor.updateComplete;
    const heard = vi.fn();
    document.body.addEventListener('keydown', heard);
    const input = byTestId(editor, 'formula-editor-input');
    input?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true })
    );
    expect(heard).not.toHaveBeenCalled();
    input?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    expect(heard).toHaveBeenCalledOnce();
    document.body.removeEventListener('keydown', heard);
  });

  it('opens ten rows of the whole source on focus, by their place, never their id', async () => {
    const { editor } = mount(withRows(new FormulaSource(), MANY_ROWS));
    const field = await rowField(editor);
    expect(field.value).toBe('Row 1');
    expect(field.getAttribute('role')).toBe('combobox');
    expect(field.getAttribute('aria-expanded')).toBe('false');

    field.focus();
    await editor.updateComplete;
    expect(field.getAttribute('aria-expanded')).toBe('true');
    expect(byTestId(editor, 'formula-editor-row-list')).not.toBeNull();
    // Empty while open, the shown row named in grey.
    expect(field.value).toBe('');
    expect(field.placeholder).toBe('Row 1');
    expect(rowOptions(editor)).toEqual(
      Array.from({ length: ROW_PAGE }, (_, i) => `Row ${i + 1}`)
    );
    expect(byTestId(editor, 'formula-editor-row-more')).not.toBeNull();
    expect(
      editor
        .querySelector('[role="listbox"]')
        ?.querySelectorAll('[role="option"]')
    ).toHaveLength(ROW_PAGE + 1);
  });

  it('searches every row of the source as one types, words in any order', async () => {
    const { editor } = mount(withRows(new FormulaSource(), MANY_ROWS));
    const field = await rowField(editor);
    field.focus();
    await typeRow(editor, field, '2 ROW');
    // Row 2, 12 and 20 to 25: past the first page, all found.
    expect(rowOptions(editor)).toEqual([
      'Row 2',
      'Row 12',
      'Row 20',
      'Row 21',
      'Row 22',
      'Row 23',
      'Row 24',
      'Row 25',
    ]);
    expect(byTestId(editor, 'formula-editor-row-more')).toBeNull();
    await typeRow(editor, field, 'zzz');
    expect(rowOptions(editor)).toEqual([]);
    expect(byTestId(editor, 'formula-editor-row-list')?.textContent).toContain(
      'No row matches'
    );
  });

  it('adds the next ten with « Load more », until none is left', async () => {
    const { editor } = mount(withRows(new FormulaSource(), MANY_ROWS));
    const field = await rowField(editor);
    field.focus();
    await editor.updateComplete;
    byTestId(editor, 'formula-editor-row-more')?.click();
    await editor.updateComplete;
    expect(rowOptions(editor)).toHaveLength(2 * ROW_PAGE);
    // The keys land on the first row loaded.
    expect(field.getAttribute('aria-activedescendant')).toBe(
      editor.querySelectorAll('[role="option"]')[ROW_PAGE]?.id
    );
    byTestId(editor, 'formula-editor-row-more')?.click();
    await editor.updateComplete;
    expect(rowOptions(editor)).toHaveLength(MANY_ROWS);
    expect(byTestId(editor, 'formula-editor-row-more')).toBeNull();
    // The pointer never takes the focus from the field.
    const press = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    });
    byTestId(editor, 'formula-editor-row-list')?.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
  });

  it('picks with the arrows and Enter; successive Escapes close the list then its editor', async ({
    onTestFinished,
  }) => {
    // The popup handles unclaimed Escape at document level. Mount the real
    // owner so another menu in the shared browser cannot claim this key.
    const { property } = formulaProperty(
      withRows(new FormulaSource(), MANY_ROWS)
    );
    const anchor = document.createElement('button');
    document.body.append(anchor);
    const close = openFormulaEditor(
      popupTargetFromElement(anchor),
      property,
      (wording, params) => fillPlaceholders(wording[1], params)
    );
    const editor = document.querySelector<FormulaEditor>(EDITOR_TAG)!;
    onTestFinished(() => {
      if (anchor.classList.contains('active')) close();
    });
    const field = await rowField(editor);
    const key = (name: string) => {
      const event = new KeyboardEvent('keydown', {
        key: name,
        bubbles: true,
        cancelable: true,
      });
      field.dispatchEvent(event);
      return event;
    };
    field.focus();
    await editor.updateComplete;
    key('ArrowDown');
    key('ArrowDown');
    key('ArrowUp');
    key('ArrowDown');
    await editor.updateComplete;
    expect(
      editor
        .querySelector('[role="option"][aria-selected="true"]')
        ?.textContent?.trim()
    ).toBe('Row 3');
    key('Enter');
    await editor.updateComplete;
    expect(byTestId(editor, 'formula-editor-row-list')).toBeNull();
    expect(field.getAttribute('aria-expanded')).toBe('false');
    expect(field.value).toBe('Row 3');

    key('ArrowDown');
    await editor.updateComplete;
    expect(byTestId(editor, 'formula-editor-row-list')).not.toBeNull();
    // The shown row, ticked, is where the keys start.
    expect(
      editor
        .querySelector('[role="option"][aria-selected="true"]')
        ?.textContent?.trim()
    ).toBe('Row 3');
    expect(key('Escape').defaultPrevented).toBe(true);
    await editor.updateComplete;
    expect(byTestId(editor, 'formula-editor-row-list')).toBeNull();
    expect(field.value).toBe('Row 3');
    expect(editor.isConnected).toBe(true);
    expect(anchor.classList.contains('active')).toBe(true);
    // The closed list passes Escape through. Only the popup consumes it.
    const atEditor = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
    editor.addEventListener('keydown', atEditor, { once: true });
    expect(key('Escape').defaultPrevented).toBe(true);
    expect(atEditor).toHaveReturnedWith(false);
    expect(editor.isConnected).toBe(false);
    expect(anchor.classList.contains('active')).toBe(false);
  });

  it('offers no reading without a tracked measure', async () => {
    const { editor } = mount(new FormulaSource());
    await editor.updateComplete;
    expect(editor.textContent).not.toContain('Readings');
    expect(functionNames(editor)).not.toContain('movingAverage');
  });

  it('clears its search with the cross, then Escape, keeping the focus', async () => {
    const { editor } = mount(new FormulaSource());
    await editor.updateComplete;
    const search = byTestId(
      editor,
      'formula-editor-search'
    ) as HTMLInputElement;
    const searchFor = async (text: string) => {
      search.value = text;
      search.dispatchEvent(new Event('input'));
      await editor.updateComplete;
    };
    await searchFor('zzz');
    expect(byTestId(editor, 'formula-editor-function')).toBeNull();
    byTestId(editor, 'formula-editor-search-clear')?.click();
    await editor.updateComplete;
    expect(search.value).toBe('');
    expect(document.activeElement).toBe(search);
    expect(byTestId(editor, 'formula-editor-function')).not.toBeNull();
    await searchFor('zzz');
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    search.dispatchEvent(escape);
    await editor.updateComplete;
    // Handled: the popup's own Escape, at the document, skips it.
    expect(escape.defaultPrevented).toBe(true);
    expect(search.value).toBe('');
  });
});

const functionNames = (editor: FormulaEditor) =>
  [
    ...editor.querySelectorAll<HTMLElement>(
      '[data-testid="formula-editor-function"] .formula-editor-item-name'
    ),
  ].map(item => item.textContent?.trim());

const FIRST_SALES = 10;
const LAST_SALES = 20;
/** Sales tracked over three readings of r1, the middle one not measured. */
const SALES_HISTORY = [FIRST_SALES, null, LAST_SALES];
const MEASURED = SALES_HISTORY.filter(value => value !== null).length;
/** The editor's width in a 1280px window, and a height short of its 440. */
const DESKTOP_WIDTH = 640;
const SHORT_HEIGHT = 370;
const EXPECTED = SALES_HISTORY.length;

class SeriesSource extends FormulaSource {
  constructor() {
    super();
    this.columns.value = {
      ...this.columns.value,
      sales: { name: 'Sales', type: 'number', data: {} },
    };
    this.cellValueChange('r1', 'sales', LAST_SALES);
  }
  isFormulaSeriesProperty(propertyId: string) {
    return propertyId === 'sales';
  }
  formulaHistory(propertyId: string, rowId: string) {
    if (propertyId !== 'sales' || rowId !== 'r1') return undefined;
    return {
      length: SALES_HISTORY.length,
      valueAt: (i: number) => SALES_HISTORY[i],
    };
  }
}

describe('the readings in the formula editor', () => {
  it('lists the seven readings under their family once a measure is tracked', async () => {
    const { editor } = mount(new SeriesSource());
    await editor.updateComplete;
    expect(editor.textContent).toContain('Readings');
    expect(functionNames(editor)).toEqual(
      expect.arrayContaining([
        'previous',
        'change',
        'relativeChange',
        'movingAverage',
        'measuredCount',
        'periodCount',
        'cumulativeFlow',
      ])
    );
  });

  it('inserts a complete call on the measure, selected, and explains it', async () => {
    const { editor } = mount(new SeriesSource());
    await editor.updateComplete;
    const fnButton = (name: string) =>
      [
        ...editor.querySelectorAll<HTMLElement>(
          '[data-testid="formula-editor-function"]'
        ),
      ].find(
        item =>
          item
            .querySelector('.formula-editor-item-name')
            ?.textContent?.trim() === name
      );
    fnButton('movingAverage')?.click();
    await editor.updateComplete;
    expect(editor.draft$.value).toBe('movingAverage(prop("Sales"), 3)');
    const input = byTestId(
      editor,
      'formula-editor-input'
    ) as HTMLTextAreaElement;
    expect(input.value.slice(input.selectionStart, input.selectionEnd)).toBe(
      'prop("Sales")'
    );
    expect(
      byTestId(editor, 'formula-editor-reading-help')?.textContent
    ).toContain('last N readings');
    // A reading without a window closes on the measure alone.
    await type(editor, '');
    fnButton('previous')?.click();
    expect(editor.draft$.value).toBe('previous(prop("Sales"))');
  });

  it('shows how many readings a moving average found, the gap marked', async () => {
    const { editor } = mount(new SeriesSource());
    await type(editor, 'movingAverage(prop("Sales"), 3)');
    expect(byTestId(editor, 'formula-editor-preview')?.textContent).toBe('15');
    const coverage = byTestId(editor, 'formula-editor-coverage');
    expect(coverage?.textContent).toContain('Readings measured: 2 of 3');
    expect(coverage?.textContent).toContain('Not measured: 1');
    expect(coverage?.hasAttribute('data-gap')).toBe(true);
    // Any other formula previews as before.
    await type(editor, 'prop("Sales") + 1');
    expect(byTestId(editor, 'formula-editor-coverage')).toBeNull();
  });

  it('keeps the coverage in view beside the help, the help scrolling first', async () => {
    const { editor } = mount(new SeriesSource());
    // As wide as at 1280×800: the test window is a phone's.
    editor.style.width = `${DESKTOP_WIDTH}px`;
    await type(editor, 'movingAverage(prop("Sales"), 3)');
    const input = byTestId(
      editor,
      'formula-editor-input'
    ) as HTMLTextAreaElement;
    const inCall = 'movingAverage('.length;
    input.setSelectionRange(inCall, inCall);
    input.dispatchEvent(new Event('keyup'));
    await editor.updateComplete;
    expect(byTestId(editor, 'formula-editor-reading-help')).not.toBeNull();
    const side = editor.querySelector<HTMLElement>('.formula-editor-side');
    const help = editor.querySelector<HTMLElement>('.formula-editor-help');
    const coverage = byTestId(editor, 'formula-editor-coverage');
    if (!side || !help || !coverage) throw new Error('panel not drawn');
    const coverageInView = () =>
      side.scrollHeight <= side.clientHeight &&
      coverage.getBoundingClientRect().bottom <=
        side.getBoundingClientRect().bottom;
    // The signature is one line, no blank line from the template around it.
    const signature = byTestId(editor, 'formula-editor-help');
    expect(signature?.getBoundingClientRect().height).toBeLessThanOrEqual(
      Number.parseFloat(getComputedStyle(help).lineHeight)
    );
    expect(coverageInView()).toBe(true);
    expect(help.scrollHeight).toBeLessThanOrEqual(help.clientHeight);
    // Short of room, the help scrolls and the coverage stays.
    editor.style.height = `${SHORT_HEIGHT}px`;
    expect(coverageInView()).toBe(true);
    expect(help.scrollHeight).toBeGreaterThan(help.clientHeight);
  });

  it('flags a cell only when its window missed a reading', () => {
    const ready = (measured: number, expected: number): FormulaResult => ({
      status: 'ready',
      value: 1,
      coverage: { measured, expected },
    });
    expect(coverageGap(ready(MEASURED, EXPECTED))).toEqual({
      measured: MEASURED,
      expected: EXPECTED,
    });
    expect(coverageGap(ready(EXPECTED, EXPECTED))).toBeUndefined();
    expect(coverageGap({ status: 'ready', value: 1 })).toBeUndefined();
    expect(coverageGap(undefined)).toBeUndefined();
  });
});
