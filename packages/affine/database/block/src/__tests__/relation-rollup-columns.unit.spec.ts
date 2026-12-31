/**
 * The `relation` and `rollup` columns of a hosted source (ADR 0062): their
 * stored shapes, their values as the filters and exports read them, the
 * pure calculation list a host mirrors, and the seam `relationHost`.
 *
 * What it would have caught:
 * - a relation write dropping what the host stores beside a link
 *   (`elementId`, `blockId`, a key a newer host adds) or beside the list;
 * - "1 page" adding a second link instead of replacing the first;
 * - a relation's jsonValue typed as anything but `array<tag>` of the target
 *   rows (the multi-select filters, group-by and count stats key on it);
 * - a rollup's jsonValue type not following its calculation, or a stored
 *   calculation this build does not know breaking the column;
 * - `rollupCalculationsFor` offering a number calculation over a text, or
 *   anything over a rollup, or an order the host's parity test does not
 *   expect;
 * - a rollup cell writable through any view path (the host computes it);
 * - a calculation id without its wording;
 * - a host-less mount throwing, or opening a picker it cannot fill;
 * - a key typed on a selected relation cell written as titles (none
 *   matched, the links were erased) instead of searching the picker;
 * - a paste or a group move erasing links: rows still loading, no host,
 *   a no-access link pasted back by its id, a link's keys or "1 page"
 *   lost by `fromJson`;
 * - a link the rows do not list (no access, gone) that no gesture could
 *   remove;
 * - a mirror written with `reverseOf` alone, read as not configured;
 * - a rollup date copied in UTC while the cell shows local time, a time
 *   no `Date` holds throwing, a duration copied without its unit.
 */
import { effects as contextMenuEffects } from '@labre/affine-components/context-menu';
import {
  createStandaloneCell,
  type DataSource,
  type PropertyMetaConfig,
  type StandaloneCellSource,
  t,
} from '@labre/affine-database-engine';
import { OpenDocExtension } from '@labre/affine-shared/services';
import { Container } from '@labre/global/di';
import type { BlockStdScope } from '@labre/std';
import { type ReadonlySignal, signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  hostedRelationColumnConfig,
  hostedRollupColumnConfig,
  readRollupCalculation,
  readRollupValue,
  ROLLUP_CALCULATIONS,
  rollupCalculationsFor,
  rollupValueKind,
  type RelationHost,
  type RelationHostItem,
  type RelationHostProperty,
} from '../properties/index.js';
import { FormulaCell } from '../properties/formula/cell-renderer.js';
import { formulaColumnConfig } from '../properties/index.js';
import { RelationCell } from '../properties/relation/cell-renderer.js';
import {
  setRelationLinks,
  toggleRelationLink,
} from '../properties/relation/host.js';
import { RollupCell } from '../properties/rollup/cell-renderer.js';
import { DATABASE_ROLLUP_CALCULATION_WORDINGS } from '../translations.js';
import { registerEngineElements } from './engine-elements.js';

const RELATION_TAG = 'affine-database-relation-cell';
const ROLLUP_TAG = 'affine-database-rollup-cell';
const FORMULA_TAG = 'affine-database-formula-cell';

beforeAll(() => {
  registerEngineElements();
  if (!customElements.get('affine-menu')) contextMenuEffects();
  if (!customElements.get(RELATION_TAG)) {
    customElements.define(RELATION_TAG, RelationCell);
  }
  if (!customElements.get(ROLLUP_TAG)) {
    customElements.define(ROLLUP_TAG, RollupCell);
  }
  if (!customElements.get(FORMULA_TAG)) {
    customElements.define(FORMULA_TAG, FormulaCell);
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

/** The calculations every target type offers: the first nine. */
const COMMON_COUNT = 9;
const ONE_DAY_MS = 86_400_000;
const THREE = 3;
const RATIO = 0.256;
const HALF = 0.5;

const ROWS: RelationHostItem[] = [
  { id: 'd1', title: 'Alpha' },
  { id: 'd2', title: 'Beta' },
  { id: 'd3', title: '' },
];

function fakeHost() {
  const rows$ = signal<RelationHostItem[] | undefined>(ROWS);
  const titles: Record<string, string> = { d1: 'Alpha', d2: 'Beta', d3: '' };
  const openRow = vi.fn();
  const host: RelationHost = {
    sources$: signal([{ id: 'projects', title: 'Projects' }]),
    currentSourceId: 'tasks',
    rows$: () => rows$,
    title$: (docId: string): ReadonlySignal<string | undefined> =>
      signal(titles[docId]),
    properties$: (): ReadonlySignal<RelationHostProperty[]> => signal([]),
    openRow,
  };
  return { host, rows$, openRow };
}

/** A data source as far as the type configs read one. */
const sourceWith = (host?: RelationHost) =>
  ({ relationHost: host }) as unknown as DataSource;

const relationConfig = hostedRelationColumnConfig.config;
const rollupConfig = hostedRollupColumnConfig.config;

describe('the relation type', () => {
  it('is the hosted `relation` id, its new column stores `{}`', () => {
    expect(hostedRelationColumnConfig.type).toBe('relation');
    expect(relationConfig.propertyData.default()).toEqual({});
    expect(relationConfig.hide).toBeUndefined();
    expect(typeof relationConfig.menu).toBe('function');
  });

  it('parses the host’s shape and keeps the keys it does not know', () => {
    const stored = {
      links: [{ docId: 'd1', elementId: 'e1', future: 1 }],
      note: 'kept',
    };
    expect(relationConfig.rawValue.schema.parse(stored)).toEqual(stored);
    expect(
      relationConfig.propertyData.schema.parse({
        sourceId: 's',
        limit: 'one',
        reverseOf: { sourceId: 'a', propertyId: 'b' },
      })
    ).toEqual({
      sourceId: 's',
      limit: 'one',
      reverseOf: { sourceId: 'a', propertyId: 'b' },
    });
  });

  it('reads as the target rows’ titles, the id when the host does not know it', () => {
    const { host } = fakeHost();
    const value = { links: [{ docId: 'd1' }, { docId: 'd9' }] };
    expect(
      relationConfig.rawValue.toString({
        value,
        data: { sourceId: 'projects' },
        dataSource: sourceWith(host),
      })
    ).toBe('Alpha, d9');
    expect(
      relationConfig.rawValue.toString({
        value,
        data: {},
        dataSource: sourceWith(),
      })
    ).toBe('d1, d9');
  });

  it('is an array of tags whose options are the target rows', () => {
    const { host } = fakeHost();
    const type = relationConfig.jsonValue.type({
      data: { sourceId: 'projects' },
      dataSource: sourceWith(host),
    });
    expect(t.array.is(type)).toBe(true);
    const element = (type as unknown as { element: unknown }).element;
    expect(t.tag.is(element as never)).toBe(true);
    const options = (element as { data?: { id: string; value: string }[] })
      .data;
    expect(options?.map(o => [o.id, o.value])).toEqual([
      ['d1', 'Alpha'],
      ['d2', 'Beta'],
      ['d3', ''],
    ]);
  });

  it('exports its doc ids and reads them back', () => {
    const dataSource = sourceWith();
    const value = { links: [{ docId: 'd1', blockId: 'b' }, { docId: 'd2' }] };
    expect(
      relationConfig.rawValue.toJson({ value, data: {}, dataSource })
    ).toEqual(['d1', 'd2']);
    expect(
      relationConfig.rawValue.fromJson?.({
        value: ['d2'],
        data: {},
        dataSource,
      })
    ).toEqual({ links: [{ docId: 'd2' }] });
    expect(relationConfig.jsonValue.isEmpty({ value: [], dataSource })).toBe(
      true
    );
  });

  it('pastes titles as links to the target rows, never creating one', () => {
    const { host } = fakeHost();
    const dataSource = sourceWith(host);
    expect(
      relationConfig.rawValue.fromString({
        value: 'Beta, Nope, Alpha, Beta',
        data: { sourceId: 'projects' },
        dataSource,
      })
    ).toEqual({ value: { links: [{ docId: 'd2' }, { docId: 'd1' }] } });
    expect(
      relationConfig.rawValue.fromString({
        value: 'Beta, Alpha',
        data: { sourceId: 'projects', limit: 'one' },
        dataSource,
      })
    ).toEqual({ value: { links: [{ docId: 'd2' }] } });
  });

  it('toggles one link and copies everything else untouched', () => {
    const stored = { links: [{ docId: 'd1', elementId: 'e1' }], extra: 1 };
    expect(toggleRelationLink(stored, 'd2', false)).toEqual({
      links: [{ docId: 'd1', elementId: 'e1' }, { docId: 'd2' }],
      extra: 1,
    });
    expect(toggleRelationLink(stored, 'd1', false)).toEqual({
      links: [],
      extra: 1,
    });
    expect(toggleRelationLink(stored, 'd2', true)).toEqual({
      links: [{ docId: 'd2' }],
      extra: 1,
    });
    expect(toggleRelationLink(undefined, 'd2', false)).toEqual({
      links: [{ docId: 'd2' }],
    });
  });
});

describe('the relation type, writes that must not erase', () => {
  const parse = (
    value: string,
    oldValue: unknown,
    data: Record<string, unknown> = { sourceId: 'projects' },
    // `null`: no host (an explicit `undefined` would take the default).
    host: RelationHost | null = fakeHost().host
  ) =>
    relationConfig.rawValue.fromString({
      value,
      data,
      dataSource: sourceWith(host ?? undefined),
      oldValue,
    } as never).value;
  const OLD = { links: [{ docId: 'd1', elementId: 'e1' }], note: 'kept' };

  it('holds no free text: a typed key searches, it is never parsed', () => {
    expect(relationConfig.freeText).toBe(false);
  });

  it('hands the old value back when it cannot read the paste', () => {
    expect(parse('Beta', OLD, { sourceId: 'projects' }, null)).toBe(OLD);
    expect(parse('Beta', OLD, {})).toBe(OLD);
    expect(parse('Nope, Nobody', OLD)).toBe(OLD);
    const { host, rows$ } = fakeHost();
    rows$.value = undefined;
    expect(parse('Beta', OLD, { sourceId: 'projects' }, host)).toBe(OLD);
  });

  it('pastes doc ids, a no-access link included, keeping its keys', () => {
    const noAccess = { links: [{ docId: 'd9', blockId: 'b9' }] };
    expect(parse('d9, Beta', noAccess)).toEqual({
      links: [{ docId: 'd9', blockId: 'b9' }, { docId: 'd2' }],
    });
    expect(parse('Alpha, d2', OLD)).toEqual({
      links: [{ docId: 'd1', elementId: 'e1' }, { docId: 'd2' }],
      note: 'kept',
    });
  });

  it('clears on an empty text, keeping the value’s other keys', () => {
    expect(parse('', OLD)).toEqual({ links: [], note: 'kept' });
  });

  it('reads a mirror’s target through reverseOf', () => {
    const mirror = { reverseOf: { sourceId: 'projects', propertyId: 'p' } };
    expect(parse('Beta', undefined, mirror)).toEqual({
      links: [{ docId: 'd2' }],
    });
    const { host } = fakeHost();
    const type = relationConfig.jsonValue.type({
      data: mirror,
      dataSource: sourceWith(host),
    });
    const element = (type as unknown as { element: { data?: unknown[] } })
      .element;
    expect(element.data).toHaveLength(ROWS.length);
  });

  it('merges the group-by’s json: add, move, ungroup', () => {
    const fromJson = (value: string[], oldValue: unknown, limit?: 'one') =>
      relationConfig.rawValue.fromJson?.({
        value,
        data: limit ? { limit } : {},
        dataSource: sourceWith(),
        oldValue,
      } as never);
    // Added to the group "Beta".
    expect(fromJson(['d1', 'd2'], OLD)).toEqual({
      links: [{ docId: 'd1', elementId: 'e1' }, { docId: 'd2' }],
      note: 'kept',
    });
    // "1 page": the group added replaces the link.
    expect(fromJson(['d1', 'd2'], OLD, 'one')).toEqual({
      links: [{ docId: 'd2' }],
      note: 'kept',
    });
    // Moved from "Alpha" to "Beta" (removed, then added).
    expect(fromJson(['d2'], OLD)).toEqual({
      links: [{ docId: 'd2' }],
      note: 'kept',
    });
    // Ungrouped.
    expect(fromJson([], OLD)).toEqual({ links: [], note: 'kept' });
  });

  it('keeps one link under "1 page", preferring the one not linked yet', () => {
    expect(setRelationLinks(OLD, ['d1'], true).links).toEqual([
      { docId: 'd1', elementId: 'e1' },
    ]);
    expect(setRelationLinks(undefined, ['d2', 'd3'], true).links).toEqual([
      { docId: 'd2' },
    ]);
  });
});

describe('the rollup calculations', () => {
  it('keeps the stored ids in their order (append-only)', () => {
    expect(ROLLUP_CALCULATIONS).toEqual([
      'show-original',
      'show-unique',
      'count-all',
      'count-values',
      'count-unique',
      'count-empty',
      'count-not-empty',
      'percent-empty',
      'percent-not-empty',
      'sum',
      'average',
      'median',
      'min',
      'max',
      'range',
      'earliest-date',
      'latest-date',
      'date-range',
      'checked',
      'unchecked',
      'percent-checked',
      'percent-unchecked',
    ]);
  });

  it('offers by target type, in the stored order', () => {
    const common = ROLLUP_CALCULATIONS.slice(0, COMMON_COUNT);
    expect(rollupCalculationsFor('text')).toEqual(common);
    expect(rollupCalculationsFor('title')).toEqual(common);
    expect(rollupCalculationsFor('number')).toEqual([
      ...common,
      'sum',
      'average',
      'median',
      'min',
      'max',
      'range',
    ]);
    const dates = [...common, 'earliest-date', 'latest-date', 'date-range'];
    expect(rollupCalculationsFor('date')).toEqual(dates);
    expect(rollupCalculationsFor('created-time')).toEqual(dates);
    expect(rollupCalculationsFor('checkbox')).toEqual([
      ...common,
      'checked',
      'unchecked',
      'percent-checked',
      'percent-unchecked',
    ]);
    expect(rollupCalculationsFor('rollup')).toEqual([]);
  });

  it('names every calculation through a key', () => {
    const keys = ROLLUP_CALCULATIONS.map(
      id => DATABASE_ROLLUP_CALCULATION_WORDINGS[id]
    );
    // A word the statistics already say keeps their key (L7 dedupe).
    expect(keys.every(([key]) => key.startsWith('com.labre.'))).toBe(true);
    expect(new Set(keys.map(([key]) => key)).size).toBe(keys.length);
    expect(keys.every(([, fallback]) => fallback.length > 0)).toBe(true);
  });

  it('reads an unknown or absent calculation as show-original', () => {
    expect(readRollupCalculation(undefined)).toBe('show-original');
    expect(readRollupCalculation('from-the-future')).toBe('show-original');
    expect(readRollupCalculation('sum')).toBe('sum');
  });

  it('types the value by its calculation', () => {
    const typeOf = (calculation?: string) =>
      rollupConfig.jsonValue.type({
        data: calculation ? { calculation } : {},
        dataSource: sourceWith(),
      });
    expect(t.string.is(typeOf())).toBe(true);
    expect(t.string.is(typeOf('show-unique'))).toBe(true);
    expect(t.number.is(typeOf('count-all'))).toBe(true);
    expect(t.number.is(typeOf('date-range'))).toBe(true);
    expect(t.date.is(typeOf('earliest-date'))).toBe(true);
    expect(rollupValueKind('percent-checked')).toBe('number');
  });

  it('reads a host value, and anything else as an empty cell', () => {
    const dataSource = sourceWith();
    const toJson = (value: unknown) =>
      rollupConfig.rawValue.toJson({ value, data: {}, dataSource });
    const toText = (value: unknown) =>
      rollupConfig.rawValue.toString({ value, data: {} });
    expect(toJson({ kind: 'number', value: THREE })).toBe(THREE);
    expect(toJson({ kind: 'date', value: ONE_DAY_MS })).toBe(ONE_DAY_MS);
    expect(
      toJson({
        kind: 'list',
        items: [{ text: 'A', docId: 'd1' }, { text: 'B' }],
      })
    ).toBe('A, B');
    expect(toText({ kind: 'number', value: RATIO, format: 'percent' })).toBe(
      '25.6%'
    );
    // The reader's day, as the cell shows it (no `Z`: local time).
    const lateEvening = new Date('2026-01-31T23:30:00').getTime();
    expect(toText({ kind: 'date', value: lateEvening })).toBe('2026-01-31');
    expect(toText({ kind: 'number', value: THREE, format: 'days' })).toBe(
      '3 d'
    );
    expect(toText({ kind: 'date', value: Number.MAX_SAFE_INTEGER })).toBe('');
    expect(toText({ kind: 'number', value: null })).toBe('');
    expect(readRollupValue({ kind: 'number', value: Number.NaN })).toBe(
      undefined
    );
    expect(readRollupValue('3')).toBe(undefined);
    expect(
      readRollupValue({ kind: 'date', value: Number.MAX_SAFE_INTEGER })
    ).toBe(undefined);
    expect(toJson(undefined)).toBe(null);
  });

  it('parses nothing to write', () => {
    expect(
      rollupConfig.rawValue.fromString({
        value: '42',
        data: {},
        dataSource: sourceWith(),
      })
    ).toEqual({ value: undefined });
  });
});

type MountOptions = {
  value?: unknown;
  data?: Record<string, unknown>;
  host?: RelationHost;
  readonly?: boolean;
  /** The editor around the cell. */
  std?: BlockStdScope;
  /** Keys typed on the selected table cell before its editor opened. */
  draft?: string;
};

async function mount(
  tag: string,
  meta: PropertyMetaConfig,
  { value, data = {}, host, readonly = false, std, draft }: MountOptions
) {
  const value$ = signal<unknown>(value);
  const writes: unknown[] = [];
  const source = {
    propertyId: 'p',
    name$: signal('Linked'),
    data$: signal(data),
    value$,
    readonly$: signal(readonly),
    valueSet: vi.fn((next: unknown) => {
      writes.push(next);
      value$.value = next;
    }),
  } as unknown as StandaloneCellSource;
  const cell = createStandaloneCell(meta, source);
  if (host) {
    // A view's cell reaches its data source through `view.manager`.
    (cell.view as unknown as { manager: unknown }).manager = {
      dataSource: sourceWith(host),
    };
  }
  const el = document.createElement(tag) as RelationCell;
  el.cell = cell as never;
  el.isEditing$ = signal(false);
  el.selectCurrentCell = vi.fn();
  if (std) el.chromeStd = std;
  if (draft === undefined) {
    document.body.append(el);
  } else {
    // A table cell container holds the draft (`consumeTypingDraft`). An
    // element of that name outside the HTML namespace matches the selector
    // without being upgraded to the real container, which needs a view.
    const container = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'affine-database-virtual-cell-container'
    );
    Object.assign(container, { draft: { consume: () => draft } });
    container.append(el);
    document.body.append(container);
  }
  await el.updateComplete;
  return { el, writes };
}

const chips = (el: Element) =>
  [...el.querySelectorAll<HTMLElement>('[data-testid="relation-chip"]')].map(
    chip => chip.textContent?.trim()
  );

const pickerRows = () => [
  ...document.querySelectorAll<HTMLElement>(
    '[data-testid="relation-picker-row"]'
  ),
];

const settle = async () => {
  await new Promise(resolve => requestAnimationFrame(resolve));
  await new Promise(resolve => setTimeout(resolve));
};

describe('the relation cell', () => {
  it('without the seam: the doc ids as neutral chips, no picker', async () => {
    const { el } = await mount(RELATION_TAG, hostedRelationColumnConfig, {
      value: { links: [{ docId: 'd1' }, { docId: 'd2' }] },
      data: { sourceId: 'projects' },
    });
    expect(chips(el)).toEqual(['d1', 'd2']);
    expect(el.querySelector('[role="link"]')).toBe(null);
    expect(el.beforeEnterEditMode()).toBe(false);
  });

  it('shows titles, opens a row on a click or Enter, mutes what it cannot read', async () => {
    const { host, openRow } = fakeHost();
    const { el } = await mount(RELATION_TAG, hostedRelationColumnConfig, {
      value: { links: [{ docId: 'd1' }, { docId: 'd3' }, { docId: 'd9' }] },
      data: { sourceId: 'projects' },
      host,
    });
    expect(chips(el)).toEqual(['Alpha', 'Untitled', 'No access']);
    const links = el.querySelectorAll<HTMLElement>('[role="link"]');
    expect(links).toHaveLength(ROWS.length - 1);
    links[0]?.click();
    links[1]?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    );
    expect(openRow.mock.calls).toEqual([['d1'], ['d3']]);
  });

  // A formula cell drew the id of a page its reader may not open, and an
  // empty chip for an untitled one.
  it('gives a page in a formula cell the same words', async () => {
    const { host } = fakeHost();
    const { el } = await mount(FORMULA_TAG, formulaColumnConfig, {
      value: {
        status: 'ready',
        value: ['d1', 'd3', 'd9'].map(id => ({ kind: 'page', id })),
      },
      host,
    });
    const words = [...el.querySelectorAll('span')].map(chip =>
      chip.textContent?.trim()
    );
    expect(words).toEqual(['Alpha', 'Untitled', 'No access']);
  });

  // Unmarked, a chip opened its page and the card behind it, and the middle
  // and right buttons were about the row.
  describe.each([
    [
      'relation',
      RELATION_TAG,
      hostedRelationColumnConfig,
      { links: [{ docId: 'd1' }] },
    ],
    [
      'rollup',
      ROLLUP_TAG,
      hostedRollupColumnConfig,
      { kind: 'list', items: [{ text: 'Alpha', docId: 'd1' }] },
    ],
    [
      'formula',
      FORMULA_TAG,
      formulaColumnConfig,
      { status: 'ready', value: [{ kind: 'page', id: 'd1' }] },
    ],
  ])('a page in a %s cell', (_name, tag, meta, value) => {
    const chipOf = async (declared: boolean) => {
      const container = new Container();
      if (declared) {
        OpenDocExtension({
          items: [{ type: 'open-in-side-peek' }, { type: 'open-in-new-tab' }],
        }).setup(container);
      }
      const provider = container.provider();
      const std = {
        store: { id: 'home' },
        event: { active: true },
        getOptional: provider.getOptional.bind(provider),
      } as unknown as BlockStdScope;
      const { host, openRow } = fakeHost();
      const { el } = await mount(tag, meta, { value, host, std });
      const chip = el.querySelector<HTMLElement>('[data-open-doc="d1"]')!;
      const fire = (type: string, init: MouseEventInit = {}) => {
        const event = new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          composed: true,
          ...init,
        });
        chip.dispatchEvent(event);
        return event;
      };
      return { openRow, fire };
    };

    it('opens as the host lists it', async () => {
      const { openRow, fire } = await chipOf(true);
      fire('click');
      fire('click', { ctrlKey: true });
      fire('auxclick', { button: 1 });
      expect(openRow.mock.calls).toEqual([
        ['d1'],
        ['d1', 'open-in-new-tab'],
        ['d1', 'open-in-new-tab'],
      ]);
      expect(fire('contextmenu', { button: 2 }).defaultPrevented).toBe(true);
      const menu = document.querySelector('[data-testid="open-doc-menu"]');
      expect(menu).not.toBe(null);
      (menu as HTMLElement & { menu: { close(): void } }).menu.close();
    });

    it('answers its clicks as before when the host lists nothing', async () => {
      const { openRow, fire } = await chipOf(false);
      fire('click', { ctrlKey: true });
      fire('auxclick', { button: 1 });
      expect(openRow.mock.calls).toEqual([['d1']]);
      expect(fire('contextmenu', { button: 2 }).defaultPrevented).toBe(false);
    });
  });

  it('opens no picker before a target is chosen', async () => {
    const { host } = fakeHost();
    const { el } = await mount(RELATION_TAG, hostedRelationColumnConfig, {
      host,
    });
    expect(el.beforeEnterEditMode()).toBe(false);
  });

  it('adds and removes links from the picker, which stays open', async () => {
    const { host } = fakeHost();
    const { el, writes } = await mount(
      RELATION_TAG,
      hostedRelationColumnConfig,
      {
        value: { links: [{ docId: 'd1', elementId: 'e1' }] },
        data: { sourceId: 'projects' },
        host,
      }
    );
    expect(el.beforeEnterEditMode()).toBe(true);
    el.afterEnterEditingMode();
    await settle();
    expect(pickerRows().map(row => row.textContent?.trim())).toEqual([
      'Alpha',
      'Beta',
      'Untitled',
    ]);
    pickerRows()[1]?.click();
    await settle();
    expect(writes.at(-1)).toEqual({
      links: [{ docId: 'd1', elementId: 'e1' }, { docId: 'd2' }],
    });
    expect(pickerRows()).toHaveLength(ROWS.length);
    pickerRows()[0]?.click();
    await settle();
    expect(writes.at(-1)).toEqual({ links: [{ docId: 'd2' }] });
    expect(chips(el)).toEqual(['Beta']);
  });

  it('limit one: a pick replaces the link and closes the picker', async () => {
    const { host } = fakeHost();
    const { el, writes } = await mount(
      RELATION_TAG,
      hostedRelationColumnConfig,
      {
        value: { links: [{ docId: 'd1' }] },
        data: { sourceId: 'projects', limit: 'one' },
        host,
      }
    );
    el.isEditing$ = signal(true);
    el.afterEnterEditingMode();
    await settle();
    pickerRows()[1]?.click();
    await settle();
    expect(writes).toEqual([{ links: [{ docId: 'd2' }] }]);
    expect(pickerRows()).toHaveLength(0);
    expect(el.selectCurrentCell).toHaveBeenCalledWith(false);
  });

  it('searches for the keys typed on the selected cell', async () => {
    const { host } = fakeHost();
    const { el, writes } = await mount(
      RELATION_TAG,
      hostedRelationColumnConfig,
      {
        value: { links: [{ docId: 'd1' }] },
        data: { sourceId: 'projects' },
        host,
        draft: 'Be',
      }
    );
    el.afterEnterEditingMode();
    await settle();
    const search = document.querySelector<HTMLInputElement>(
      '.affine-menu-search-container input'
    );
    expect(search?.value).toBe('Be');
    expect(pickerRows().map(row => row.textContent?.trim())).toEqual(['Beta']);
    expect(writes).toEqual([]);
  });

  it('heads the picker with links the rows do not list, to unlink them', async () => {
    const { host } = fakeHost();
    const { el, writes } = await mount(
      RELATION_TAG,
      hostedRelationColumnConfig,
      {
        value: { links: [{ docId: 'd9', blockId: 'b9' }, { docId: 'd1' }] },
        data: { sourceId: 'projects' },
        host,
      }
    );
    el.afterEnterEditingMode();
    await settle();
    const stale = document.querySelectorAll<HTMLElement>(
      '[data-testid="relation-picker-stale"]'
    );
    expect([...stale].map(row => row.textContent?.trim())).toEqual([
      'No access',
    ]);
    stale[0]?.click();
    await settle();
    expect(writes.at(-1)).toEqual({ links: [{ docId: 'd1' }] });
  });

  it('a mirror without sourceId edits its forward column’s source', async () => {
    const { host } = fakeHost();
    const { el } = await mount(RELATION_TAG, hostedRelationColumnConfig, {
      data: { reverseOf: { sourceId: 'projects', propertyId: 'p' } },
      host,
    });
    expect(el.beforeEnterEditMode()).toBe(true);
    el.afterEnterEditingMode();
    await settle();
    expect(pickerRows()).toHaveLength(ROWS.length);
  });

  it('says the rows are loading while the host has none yet', async () => {
    const { host, rows$ } = fakeHost();
    rows$.value = undefined;
    const { el } = await mount(RELATION_TAG, hostedRelationColumnConfig, {
      data: { sourceId: 'projects' },
      host,
    });
    el.afterEnterEditingMode();
    await settle();
    expect(document.body.textContent).toContain('Loading pages…');
    rows$.value = ROWS;
    await settle();
    expect(pickerRows()).toHaveLength(ROWS.length);
  });
});

describe('the rollup cell', () => {
  it('shows the host’s value and never edits', async () => {
    const { el } = await mount(ROLLUP_TAG, hostedRollupColumnConfig, {
      value: { kind: 'number', value: HALF, format: 'percent' },
    });
    expect(el.textContent?.trim()).toBe('50%');
    expect(el.beforeEnterEditMode()).toBe(false);
  });

  it('opens a listed page through the host, and shows text without one', async () => {
    const { host, openRow } = fakeHost();
    const value = {
      kind: 'list',
      items: [{ text: 'Alpha', docId: 'd1' }, { text: 'plain' }],
    };
    const { el } = await mount(ROLLUP_TAG, hostedRollupColumnConfig, {
      value,
      host,
    });
    el.querySelector<HTMLElement>('[role="link"]')?.click();
    expect(openRow).toHaveBeenCalledWith('d1');
    const bare = await mount(ROLLUP_TAG, hostedRollupColumnConfig, { value });
    expect(bare.el.querySelector('[role="link"]')).toBe(null);
    expect(bare.el.textContent).toContain('Alpha');
  });

  it('draws every page of a list alike, a repeated one included', async () => {
    const { host } = fakeHost();
    const { el } = await mount(ROLLUP_TAG, hostedRollupColumnConfig, {
      value: {
        kind: 'list',
        items: [
          { text: 'Alpha', docId: 'd1' },
          { text: 'Beta', docId: 'd2' },
          { text: 'Alpha', docId: 'd1' },
        ],
      },
      host,
    });
    const items = [
      ...el.querySelectorAll<HTMLElement>('[data-testid="rollup-item"]'),
    ];
    expect(items.map(item => item.getAttribute('role'))).toEqual([
      'link',
      'link',
      'link',
    ]);
    expect(new Set(items.map(item => item.className)).size).toBe(1);
    expect(
      new Set(items.map(item => getComputedStyle(item).textDecorationLine))
    ).toEqual(new Set(['underline']));
  });

  it('aligns a number to the right, as a Number cell does', async () => {
    const { el } = await mount(ROLLUP_TAG, hostedRollupColumnConfig, {
      value: { kind: 'number', value: HALF },
    });
    const cell = el.querySelector<HTMLElement>('[data-testid="rollup-value"]');
    expect(cell && getComputedStyle(cell).justifyContent).toBe('flex-end');
  });
});
