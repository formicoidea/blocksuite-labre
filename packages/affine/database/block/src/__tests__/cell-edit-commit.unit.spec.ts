/**
 * One rule for every cell editor that keeps its value until a commit
 * (ADR 0066): it writes what the reader changed since the editor opened, once,
 * and never loses it when the cell leaves the DOM.
 *
 * What it would have caught, each seen on the cells before the rule:
 * - a number cell at 0 opened empty, and leaving it erased the 0;
 * - a decimal opened as the rounded text it is drawn with, and leaving it
 *   stored the rounded value;
 * - a cell opened, left untouched, writing its old value over a colleague's;
 * - a date hiding the stored one from its first visit on;
 * - a link rewritten at each exit (`example.com` became `https://…`), or a
 *   colleague's link replacing the text being typed;
 * - a date, a link or a progress lost when the cell left the DOM.
 *
 * Two copies of one document, exchanged as a provider does. The views that
 * host the cells: `database-cell-edit-hosts.spec.ts` (integration).
 */
import { effects as datePickerEffects } from '@labre/affine-components/date-picker';
import { effects as portalEffects } from '@labre/affine-components/portal';
import { BaseCellRenderer } from '@labre/affine-database-engine';
import { effects as dataViewEffects } from '@labre/affine-database-engine/effects';
import {
  type DatabaseBlockModel,
  DatabaseBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import { FeatureFlagService } from '@labre/affine-shared/services';
import { type Store, Text } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { signal } from '@preact/signals-core';
import { html } from 'lit';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { applyUpdate, encodeStateAsUpdate } from 'yjs';

import { DatabaseBlockDataSource } from '../data-source.js';
import { databaseBlockProperties } from '../properties/index.js';
import { LinkCell } from '../properties/link/cell-renderer.js';
import { addProperty, getCell, updateCell } from '../utils/block-utils.js';

type CellElement = HTMLElement & {
  cell: unknown;
  isEditing$: { value: boolean };
  selectCurrentCell: (editing: boolean) => void;
  updateComplete: Promise<boolean>;
  beforeEnterEditMode(): boolean;
  afterEnterEditingMode(): void;
  beforeExitEditingMode(): void;
};

const extensions = [
  RootBlockSchemaExtension,
  NoteBlockSchemaExtension,
  DatabaseBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  FeatureFlagService,
];
const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
const day = (year: number) => +new Date(year, 0, 1);

/** The calendar opens in a portal, inside a shadow root. */
const picker = () => {
  for (const { shadowRoot } of document.querySelectorAll(
    '.blocksuite-portal'
  )) {
    const found = shadowRoot?.querySelector('date-picker');
    if (found) return found;
  }
  return null;
};
const type = (element: HTMLElement, text: string) => {
  const input = element.querySelector('input')!;
  input.value = text;
  input.dispatchEvent(new InputEvent('input', { bubbles: true }));
};
const press = (key: string) =>
  window.dispatchEvent(new KeyboardEvent('keydown', { key }));

interface Kind {
  config: {
    type: string;
    create: (name: string) => Parameters<typeof addProperty>[2];
  };
  opened: unknown;
  theirs: unknown;
  mine: unknown;
  edit: (element: HTMLElement) => void;
  undoByHand: (element: HTMLElement) => void;
}
const number = {
  config: databaseBlockProperties.numberColumnConfig,
  theirs: 80,
  mine: 42,
  edit: (element: HTMLElement) => type(element, '42'),
};
const link = {
  config: databaseBlockProperties.linkColumnConfig,
  theirs: 'https://b.example/x',
  mine: 'https://c.example/x',
  edit: (element: HTMLElement) => type(element, 'https://c.example/x'),
};
const kinds: [string, Kind][] = [
  ['number', { ...number, opened: 5, undoByHand: e => type(e, '5') }],
  ['number at 0', { ...number, opened: 0, undoByHand: e => type(e, '0') }],
  [
    'number drawn rounded',
    { ...number, opened: 3.14159, undoByHand: e => type(e, '3.14159') },
  ],
  [
    'date',
    {
      config: databaseBlockProperties.dateColumnConfig,
      opened: day(2020),
      theirs: day(2021),
      mine: day(2022),
      edit: () => picker()!.onChange!(new Date(2022, 0, 1)),
      undoByHand: () => picker()!.onChange!(new Date(2020, 0, 1)),
    },
  ],
  [
    'link',
    {
      ...link,
      opened: 'https://a.example/x',
      undoByHand: e => type(e, 'https://a.example/x'),
    },
  ],
  [
    'link with no scheme',
    { ...link, opened: 'example.com', undoByHand: e => type(e, 'example.com') },
  ],
  [
    'progress',
    {
      config: databaseBlockProperties.progressColumnConfig,
      opened: 40,
      theirs: 80,
      mine: 41,
      edit: () => press('ArrowUp'),
      undoByHand: () => press('ArrowDown'),
    },
  ],
];

beforeAll(() => {
  if (!customElements.get('affine-data-view-renderer')) dataViewEffects();
  if (!customElements.get('date-picker')) datePickerEffects();
  if (!customElements.get('blocksuite-portal')) portalEffects();
  if (!customElements.get('affine-database-link-cell')) {
    customElements.define('affine-database-link-cell', LinkCell);
  }
});
afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

/** A cell of the kind holding `value` (absent: a cell never set). */
async function setup(
  { config }: Kind,
  value?: unknown,
  tag = `affine-database-${config.type}-cell`
) {
  const open = () =>
    new TestWorkspace({
      id: 'cells',
      idGenerator: createAutoIncrementIdGenerator(),
    });
  const workspace = open();
  workspace.meta.initialize();
  const doc = workspace.createDoc('doc');
  doc.load();
  const mine = doc.getStore({ extensions });
  // Rounds the numbers, as a host that draws formats does.
  mine
    .get(FeatureFlagService)
    .setFlag('enable_database_number_formatting', true);
  const page = mine.addBlock('affine:page', { title: new Text('Page') });
  const note = mine.addBlock('affine:note', {}, page);
  const id = mine.addBlock('affine:database', {}, note);
  const row = mine.addBlock('affine:paragraph', {}, id);
  const modelIn = (store: Store) => store.getModelById<DatabaseBlockModel>(id)!;
  const columnId = addProperty(modelIn(mine), 'end', config.create('Column'));
  if (value !== undefined) {
    updateCell(modelIn(mine), row, { columnId, value });
  }

  const peer = open();
  applyUpdate(peer.doc, encodeStateAsUpdate(workspace.doc));
  const peerDoc = peer.getDoc('doc')!;
  applyUpdate(peerDoc.spaceDoc, encodeStateAsUpdate(doc.spaceDoc), 'remote');
  peerDoc.load();
  const theirs = peerDoc.getStore({ extensions });

  const source = new DatabaseBlockDataSource(modelIn(mine));
  const view = source.viewManager.viewGet(source.viewManager.viewAdd('table'))!;
  const element = document.createElement(tag) as CellElement;
  const isEditing$ = signal(false);
  element.cell = view.cellGetOrCreate(row, columnId);
  element.isEditing$ = isEditing$;
  let leaving = false;
  /** The exit every view runs, whose popup may ask to exit again. */
  const exit = () => {
    if (!isEditing$.peek() || leaving) return;
    leaving = true;
    element.beforeExitEditingMode();
    leaving = false;
    isEditing$.value = false;
  };
  element.selectCurrentCell = editing => {
    if (!editing) exit();
  };
  document.body.append(element);
  await element.updateComplete;

  let writes = 0;
  doc.spaceDoc.on('update', (_: unknown, origin: unknown) => {
    if (origin !== 'remote') writes++;
  });
  mine.resetHistory();
  return {
    element,
    source,
    row,
    columnId,
    store: mine,
    model: modelIn(mine),
    enter: async () => {
      element.beforeEnterEditMode();
      isEditing$.value = true;
      await frame();
      element.afterEnterEditingMode();
      await element.updateComplete;
    },
    exit,
    leave: async () => {
      exit();
      await frame();
      await element.updateComplete;
    },
    colleagueSets: async (next: unknown) => {
      applyUpdate(
        peerDoc.spaceDoc,
        encodeStateAsUpdate(doc.spaceDoc),
        'remote'
      );
      updateCell(modelIn(theirs), row, { columnId, value: next });
      applyUpdate(
        doc.spaceDoc,
        encodeStateAsUpdate(peerDoc.spaceDoc),
        'remote'
      );
      await element.updateComplete;
    },
    isEditing: () => isEditing$.peek(),
    value: () => getCell(modelIn(mine), row, columnId)?.value,
    writes: () => writes,
  };
}

describe.each(kinds)('a %s cell', (_name, kind) => {
  test.each(['left', 'removed'])('untouched then %s: no write', async how => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    if (how === 'left') await t.leave();
    else t.element.remove();
    await frame();
    expect([t.value(), t.writes()]).toEqual([kind.opened, 0]);
    expect(picker()).toBeNull();
  });

  test('never set, untouched: no write', async () => {
    const t = await setup(kind);
    await t.enter();
    await t.leave();
    expect([t.value(), t.writes()]).toEqual([undefined, 0]);
  });

  test('put back to the value it opened on: no write', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    kind.edit(t.element);
    kind.undoByHand(t.element);
    await t.leave();
    expect([t.value(), t.writes()]).toEqual([kind.opened, 0]);
  });

  test('untouched while a colleague writes: theirs stays, and shows', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    await t.colleagueSets(kind.theirs);
    await t.leave();
    expect([t.value(), t.writes()]).toEqual([kind.theirs, 0]);
    const fresh = await setup(kind, kind.theirs);
    expect(t.element.textContent).toBe(fresh.element.textContent);
  });

  test('untouched, then a colleague writes: theirs shows', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    await t.leave();
    await t.colleagueSets(kind.theirs);
    const fresh = await setup(kind, kind.theirs);
    expect(t.element.textContent).toBe(fresh.element.textContent);
  });

  test('changed while a colleague writes: the edit wins, never replaced', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    kind.edit(t.element);
    const editing = t.element.querySelector('input')?.value;
    await t.colleagueSets(kind.theirs);
    expect(t.element.querySelector('input')?.value).toBe(editing);
    await t.leave();
    expect(t.value()).toBe(kind.mine);
  });

  test("taken out and put back still editing: a colleague's stays", async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    t.element.remove();
    await frame();
    await t.colleagueSets(kind.theirs);
    document.body.append(t.element);
    // Out again before it drew: what a move does to a cell.
    t.element.remove();
    document.body.append(t.element);
    await t.element.updateComplete;
    await t.leave();
    expect([t.value(), t.writes()]).toEqual([kind.theirs, 0]);
  });

  // Not for a number, whose input leaves the edit on the blur its removal
  // fires: `SignalWatcher` never draws again an element updated out of the
  // DOM. The views never put one back, `uni-lit` makes a new cell.
  test.skipIf(kind.config.type === 'number')(
    'taken out, left, put back: the next edit is a new one',
    async () => {
      const t = await setup(kind, kind.opened);
      await t.enter();
      t.element.remove();
      t.exit();
      await t.colleagueSets(kind.theirs);
      document.body.append(t.element);
      await t.element.updateComplete;
      await t.enter();
      const fresh = await setup(kind, kind.theirs);
      await fresh.enter();
      expect(t.element.querySelector('input')?.value).toBe(
        fresh.element.querySelector('input')?.value
      );
      expect(t.element.textContent).toBe(fresh.element.textContent);
      await t.leave();
      expect([t.value(), t.writes()]).toEqual([kind.theirs, 0]);
    }
  );

  test('changed then removed: saved once, its popup closed', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    kind.edit(t.element);
    t.element.remove();
    t.store.dispose();
    await frame();
    expect([t.value(), t.writes()]).toEqual([kind.mine, 1]);
    expect(picker()).toBeNull();
  });

  // Escape leaves a cell and keeps what was changed: the removal that
  // follows has nothing to add.
  test('changed, left, then removed in the same task: one write', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    kind.edit(t.element);
    t.exit();
    t.element.remove();
    await frame();
    expect([t.value(), t.writes()]).toEqual([kind.mine, 1]);
  });

  test('untouched, left, then removed in the same task: no write', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    t.exit();
    t.element.remove();
    await frame();
    expect(t.writes()).toBe(0);
  });

  test.each(['left', 'removed'])(
    'the store turned readonly meanwhile, %s: no write',
    async how => {
      const t = await setup(kind, kind.opened);
      await t.enter();
      kind.edit(t.element);
      t.store.readonly = true;
      if (how === 'left') await t.leave();
      else t.element.remove();
      await frame();
      expect([t.value(), t.writes()]).toEqual([kind.opened, 0]);
    }
  );

  test('one undo takes the edit back', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    kind.edit(t.element);
    await t.leave();
    expect(t.value()).toBe(kind.mine);
    t.store.undo();
    expect(t.value()).toBe(kind.opened);
    expect(t.store.canUndo).toBe(false);
  });

  test('its row deleted: the editor closes and writes nothing', async () => {
    const t = await setup(kind, kind.opened);
    await t.enter();
    kind.edit(t.element);
    t.source.rowDelete([t.row]);
    const before = t.writes();
    await frame();
    expect(t.isEditing()).toBe(false);
    expect(picker()).toBeNull();
    t.element.remove();
    await frame();
    expect(t.writes()).toBe(before);
    expect(t.model.children).toHaveLength(0);
    expect(t.value()).toBeUndefined();
  });

  test.each(['deleted', 'retyped'])(
    'its column %s: nothing is written',
    async how => {
      const t = await setup(kind, kind.opened);
      await t.enter();
      kind.edit(t.element);
      if (how === 'deleted') t.source.propertyDelete(t.columnId);
      else t.source.propertyTypeSet(t.columnId, 'checkbox');
      const before = [t.writes(), t.value()];
      t.element.remove();
      await frame();
      expect([t.writes(), t.value()]).toEqual(before);
    }
  );
});

test.each([
  ['number', '', undefined],
  ['link', '', ''],
])('a %s cleared is saved', async (name, text, stored) => {
  const kind = kinds.find(([key]) => key === name)![1];
  const t = await setup(kind, kind.opened);
  await t.enter();
  type(t.element, text);
  t.element.remove();
  expect([t.value(), t.writes()]).toEqual([stored, 1]);
});

test('a date cleared is saved', async () => {
  const kind = kinds.find(([key]) => key === 'date')![1];
  const t = await setup(kind, kind.opened);
  await t.enter();
  picker()!.onClear!();
  await t.element.updateComplete;
  expect(t.element.textContent?.trim()).toBe('');
  await t.leave();
  expect([t.value(), t.writes()]).toEqual([undefined, 1]);
});

describe('a number editor', () => {
  const kind = kinds[0]![1];
  const mark = (1.1).toLocaleString(navigator.language).slice(1, 2);

  test.each([
    [0, '0'],
    [3.14159, `3${mark}14159`],
    [-0.5, `-0${mark}5`],
    [undefined, ''],
  ])('opens %s on its exact value', async (value, text) => {
    const t = await setup(kind, value);
    await t.enter();
    expect(t.element.querySelector('input')!.value).toBe(text);
  });

  test.each([
    ['4', 4],
    [`2${mark}71828`, 2.71828],
    ['2.71828', 2.71828],
    ['0', 0],
  ])('typed or pasted %s stores %s, whatever is drawn', async (text, value) => {
    const t = await setup(kind, 3.14159);
    await t.enter();
    type(t.element, text);
    await t.leave();
    expect([t.value(), t.writes()]).toEqual([value, 1]);
    expect(t.element.textContent?.trim()).toBe(String(Math.round(value)));
  });
});

describe('what cannot be read is never written', () => {
  const kindOf = (name: string) => kinds.find(([key]) => key === name)![1];

  test.each(['left', 'removed'])('"abc" in a number, %s', async how => {
    const t = await setup(kindOf('number'), 5);
    await t.enter();
    type(t.element, 'abc');
    if (how === 'left') await t.leave();
    else t.element.remove();
    await frame();
    expect([t.value(), t.writes()]).toEqual([5, 0]);
  });

  test('half an address in a link removed: the link stays', async () => {
    const t = await setup(kindOf('link'), 'https://a.example/x');
    await t.enter();
    type(t.element, 'https:/');
    t.element.remove();
    expect([t.value(), t.writes()]).toEqual(['https://a.example/x', 0]);
  });

  test('a text left on purpose in a link is kept as text', async () => {
    const t = await setup(kindOf('link'), 'https://a.example/x');
    await t.enter();
    type(t.element, 'see the note');
    await t.leave();
    expect(t.value()).toBe('see the note');
  });
});

// A pause commits a number: what follows is measured from there.
test('a number committed while typing keeps a later value of a colleague', async () => {
  const t = await setup(kinds[0]![1], 5);
  await t.enter();
  vi.useFakeTimers();
  type(t.element, '42');
  vi.advanceTimersByTime(1000);
  vi.useRealTimers();
  expect(t.value()).toBe(42);
  await t.colleagueSets(80);
  await t.leave();
  expect([t.value(), t.writes()]).toEqual([80, 1]);
});

/** A cell from another package, drawn on `openedValue`, that takes no draft. */
class ForeignCell extends BaseCellRenderer<number, number> {
  picked?: number;

  protected override editedValue() {
    return this.picked === undefined ? undefined : { value: this.picked };
  }

  override render() {
    return html`${this.isEditing$.value ? this.openedValue : this.value}`;
  }
}

test('a foreign cell shows the keys typed on it, written once', async () => {
  customElements.define('affine-database-foreign-cell', ForeignCell);
  const kind = kinds.find(([name]) => name === 'number')![1];
  const t = await setup(kind, kind.opened, 'affine-database-foreign-cell');
  await t.enter();
  const cell = t.element as unknown as ForeignCell;
  // What the table does with a draft no editor took.
  expect(cell.openOnDraft('7')).toBe(false);
  cell.property.valueSetFromString(t.row, '7');
  await t.element.updateComplete;
  expect(t.element.textContent).toBe('7');
  await t.leave();
  expect([t.value(), t.writes()]).toEqual([7, 1]);
});
