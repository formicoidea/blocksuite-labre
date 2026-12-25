/**
 * An edit in every place that draws a cell (table, virtual table, kanban,
 * gallery, list, row panel, phone table and kanban) follows the one rule of
 * ADR 0066, whatever takes the cell away. The rule itself, type by type:
 * `cell-edit-commit.unit.spec.ts` (database block). A link stands for the
 * editors in the cell, a date for the ones in a popup; the tables, which move
 * their cells and take keys on a selected one, run every type.
 *
 * What it would have caught, each seen before the rule:
 * - an edit lost when a filter hides the row, or when the row panel or the
 *   phone view closes;
 * - in the tables, an edit lost and a cell stuck in editing once a colleague
 *   adds a row above: the exit went to the cell now at that index;
 * - in the virtual table, a link or a date erased by scrolling it out and
 *   back without touching it;
 * - a calendar or a tag menu left open over the page by a cell that is gone;
 * - an editor still open on a deleted row (gallery, row panel);
 * - in the table, the first key typed on a selected link or progress cell
 *   lost, or the rest typed after the old value;
 * - an untouched editor writing its old value over a colleague's when a sort
 *   or a column change moves its cell in the page: the cell leaves the DOM,
 *   comes back and leaves it again, all in one task.
 */
import {
  addProperty,
  type DatabaseBlockComponent,
  databaseBlockProperties,
  DatabaseBlockDataSource,
  getCell,
  hostedTextColumnConfig,
  updateCell,
} from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { FeatureFlagService } from '@labre/affine/shared/services';
import { Text } from '@labre/store';
import { type Signal, signal } from '@preact/signals-core';
import { afterEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

const SETTLE_MS = 60;
const SETTLE_FRAMES = 4;
/** More rows than the virtual table draws, for the scroll. */
const VIRTUAL_ROWS = 100;
const SCROLLED_OUT = 2500;
const PHONE_WIDTH = 342;
const TIMEOUT = 15_000;

const settle = async () => {
  await wait(SETTLE_MS);
  for (let i = 0; i < SETTLE_FRAMES; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
};
const day = (year: number) => +new Date(year, 0, 1);

/** The calendar opens in a portal, inside a shadow root. */
const portals = () => [
  ...document.querySelectorAll<HTMLElement>('.blocksuite-portal'),
];
const picker = () =>
  portals()
    .map(portal => portal.shadowRoot?.querySelector('date-picker'))
    .find(found => found != null) ?? null;
const tagMenu = () => document.querySelector('affine-multi-tag-select');

const type = (cell: HTMLElement, text: string) => {
  const input = cell.querySelector('input')!;
  input.value = text;
  input.dispatchEvent(new InputEvent('input', { bubbles: true }));
};
const kinds = {
  link: {
    config: databaseBlockProperties.linkColumnConfig,
    opened: 'https://a.example/x' as unknown,
    theirs: 'https://b.example/x' as unknown,
    mine: 'https://c.example/x' as unknown,
    edit: (cell: HTMLElement) => type(cell, 'https://c.example/x'),
  },
  date: {
    config: databaseBlockProperties.dateColumnConfig,
    opened: day(2020) as unknown,
    theirs: day(2021) as unknown,
    mine: day(2022) as unknown,
    edit: () => picker()!.onChange!(new Date(2022, 0, 1)),
  },
  text: {
    // A hosted source's column, which the stored database takes as well.
    config: hostedTextColumnConfig,
    opened: 'before' as unknown,
    theirs: 'theirs' as unknown,
    mine: 'mine' as unknown,
    edit: (cell: HTMLElement) => type(cell, 'mine'),
  },
  number: {
    config: databaseBlockProperties.numberColumnConfig,
    opened: 5 as unknown,
    theirs: 25 as unknown,
    mine: 42 as unknown,
    edit: (cell: HTMLElement) => type(cell, '42'),
  },
  progress: {
    config: databaseBlockProperties.progressColumnConfig,
    opened: 40 as unknown,
    theirs: 80 as unknown,
    mine: 41 as unknown,
    edit: () =>
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })),
  },
};
type KindName = keyof typeof kinds;
const allKinds = Object.keys(kinds) as KindName[];
/** The two that stand for the others where every place is run. */
const inEveryHost: KindName[] = ['link', 'date'];

/** Each place, its stored view and the element that holds one cell. */
const hosts = {
  table: { mode: 'table', holder: 'dv-table-view-cell-container' },
  'virtual table': {
    mode: 'table',
    holder: 'affine-database-virtual-cell-container',
  },
  kanban: { mode: 'kanban', holder: 'affine-data-view-kanban-cell' },
  gallery: { mode: 'gallery', holder: 'dv-standalone-cell' },
  list: { mode: 'list', holder: 'dv-standalone-cell' },
  'row panel': { mode: 'table', holder: 'affine-data-view-record-field' },
  'phone table': { mode: 'table', holder: 'mobile-table-cell' },
  'phone kanban': { mode: 'kanban', holder: 'mobile-kanban-cell' },
};
type HostName = keyof typeof hosts;
const names = Object.keys(hosts) as HostName[];
const inBlock = names.filter(
  name => !name.startsWith('phone') && name !== 'row panel'
);

interface CellElement extends HTMLElement {
  cell: { rowId: string; property: { id: string } };
  isEditing$: { peek(): boolean };
}
/** What the holders share; the panel and the standalone cell name it apart. */
interface Holder extends HTMLElement {
  isEditing$: { peek(): boolean };
  edit?(): void;
  exit?(): void;
  changeEditing?(editing: boolean): void;
  selectCurrentCell?(editing: boolean): void;
}

let teardown: (() => void)[] = [];
afterEach(async () => {
  teardown.reverse().forEach(run => run());
  teardown = [];
  portals().forEach(portal => portal.remove());
  tagMenu()?.parentElement?.remove();
  await settle();
});

async function mount(host: HostName, kind: KindName, sorted = false) {
  const extra = DatabaseBlockDataSource.externalProperties;
  extra.value = [hostedTextColumnConfig];
  teardown.push(() => (extra.value = []));
  teardown.push(await setupEditor('page'));
  const doc = window.doc;
  const flags = doc.get(FeatureFlagService);
  flags.setFlag('enable_table_virtual_scroll', host === 'virtual table');
  teardown.push(() => flags.setFlag('enable_table_virtual_scroll', false));
  const { config, opened } = kinds[kind];
  const { mode, holder } = hosts[host];

  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const id = doc.addBlock(
    'affine:database',
    { columns: [], titleColumn: 'Title' },
    noteId
  );
  const model = doc.getModelById(id) as DatabaseBlockModel;
  const value = addProperty(model, 'end', config.create('Value'));
  const status = addProperty(
    model,
    'end',
    databaseBlockProperties.selectColumnConfig.create('Status', {
      options: [{ id: 's', value: 'S', color: 'var(--affine-tag-blue)' }],
    })
  );
  const rows = Array.from(
    { length: host === 'virtual table' ? VIRTUAL_ROWS : 3 },
    (_, index) =>
      doc.addBlock('affine:paragraph', { text: new Text(`r${index}`) }, id)
  );
  for (const row of rows) {
    updateCell(model, row, { columnId: value, value: opened });
    updateCell(model, row, { columnId: status, value: 's' });
  }
  const filter = { type: 'group', op: 'and', conditions: [] };
  const columns = model.props.columns.map(({ id }) => ({ id, hide: false }));
  doc.updateBlock(model, {
    views: [
      {
        id: 'edited',
        name: 'Edited',
        mode,
        columns,
        filter,
        ...(sorted && {
          sort: {
            manuallySort: [],
            sortBy: [{ ref: { type: 'ref', name: value }, desc: false }],
          },
        }),
        ...(mode === 'kanban' && {
          header: {},
          groupProperties: [],
          groupBy: { type: 'groupBy', columnId: status, name: 'select' },
        }),
      },
      { id: 'other', name: 'Other', mode: 'list', columns: [], filter },
    ],
  });
  await settle();
  const block = document.querySelector<DatabaseBlockComponent>(
    `affine-database[data-block-id="${id}"]`
  )!;
  block.dataSource.viewManager.setCurrentView('edited');

  let source = block.dataSource;
  let root: HTMLElement = block;
  if (host === 'row panel') {
    const panel = document.createElement('affine-data-view-record-detail');
    panel.view = source.viewManager.currentView$.value!;
    panel.rowId = rows[1]!;
    root = document.createElement('div');
    root.append(panel);
  } else if (host.startsWith('phone')) {
    // Mounted as in `data-view-mobile-frozen-title.spec.ts` (why: its header).
    source = new DatabaseBlockDataSource(model);
    const view = source.viewManager.viewGet('edited')!;
    const selection$ = signal<unknown>(undefined);
    const Logic = view.meta.renderer.mobileLogic!(view) as unknown as new (
      root: unknown,
      view: unknown
    ) => unknown;
    const ui = document.createElement(`mobile-data-view-${mode}-ui`);
    Object.assign(ui, {
      logic: new Logic(
        {
          config: { headerWidget: undefined, virtualPadding$: signal(0) },
          selection$,
          setSelection: (next: unknown) => {
            selection$.value = next;
          },
          openDetailPanel: () => {},
        },
        view
      ),
    });
    root = document.createElement('div');
    root.style.width = `${PHONE_WIDTH}px`;
    root.append(ui);
  }
  if (root !== block) {
    document.querySelector('editor-host')!.append(root);
    teardown.push(() => root.remove());
  }
  await settle();

  const row = rows[1]!;
  const cellOf = (columnId: string) =>
    [...root.querySelectorAll<CellElement>('uni-lit > *')].find(
      ({ cell }) => cell?.rowId === row && cell.property.id === columnId
    )!;
  const holderOf = (columnId: string) =>
    cellOf(columnId).closest<Holder>(holder)!;
  const open = async (columnId = value) => {
    const target = holderOf(columnId);
    if (target.edit) target.edit();
    else if (target.changeEditing) target.changeEditing(true);
    else {
      // Selected, then edited, where a view tells them apart.
      target.selectCurrentCell!(true);
      if (!target.isEditing$.peek()) target.selectCurrentCell!(true);
    }
    await settle();
    expect(cellOf(columnId).isEditing$.peek()).toBe(true);
    return { target, cell: cellOf(columnId) };
  };
  return {
    model,
    source,
    row,
    rows,
    value,
    status,
    open,
    /** Missing while the virtual table does not draw the row. */
    holder: () => cellOf(value)?.closest<Holder>(holder),
    leave: async (target: Holder) => {
      if (target.exit) target.exit();
      else (target.changeEditing ?? target.selectCurrentCell)!(false);
      await settle();
    },
    stored: (rowId = row) => getCell(model, rowId, value)?.value,
    showOther: async () => {
      block.dataSource.viewManager.setCurrentView('other');
      await settle();
    },
    /** The panel or the phone view closes; elsewhere, the whole editor. */
    close: async () => {
      if (root === block) window.editor.remove();
      else root.remove();
      await settle();
    },
    scrollTo: async (top: number) => {
      const { tableViewLogic } = document.querySelector<
        HTMLElement & {
          tableViewLogic: {
            virtualScroll$: Signal<{
              container: { scrollTop$: Signal<number> };
            }>;
          };
        }
      >('affine-database-virtual-cell-container')!;
      // The position the grid reads from its scroll container.
      tableViewLogic.virtualScroll$.value.container.scrollTop$.value = top;
      await wait(300);
      await settle();
    },
  };
}

describe.each(names)('%s', { timeout: TIMEOUT }, host => {
  describe.each(inEveryHost)('a %s', kind => {
    const { opened, theirs, mine, edit } = kinds[kind];

    test('left untouched while a colleague writes: theirs stays', async () => {
      const { model, row, value, open, leave, stored } = await mount(
        host,
        kind
      );
      const { target } = await open();
      updateCell(model, row, { columnId: value, value: theirs });
      await settle();
      await leave(target);
      expect(stored()).toBe(theirs);
    });

    test('changed, then its host closes: saved, no popup left', async () => {
      const { open, close, stored } = await mount(host, kind);
      edit((await open()).cell);
      await close();
      expect(stored()).toBe(mine);
      expect(picker()).toBeNull();
    });

    test('changed, a row added above, then left: saved there only', async () => {
      const { model, row, rows, open, leave, stored } = await mount(host, kind);
      const { target, cell } = await open();
      edit(cell);
      window.doc.addBlock(
        'affine:paragraph',
        { text: new Text('new') },
        model,
        0
      );
      await settle();
      await leave(target);
      expect(target.isEditing$.peek()).toBe(false);
      expect(stored()).toBe(mine);
      const others = rows.filter(rowId => rowId !== row).map(stored);
      expect(new Set(others)).toEqual(new Set([opened]));
    });

    test('changed, its row deleted: closed, nothing written', async () => {
      const { model, source, row, open, stored } = await mount(host, kind);
      const { cell } = await open();
      edit(cell);
      source.rowDelete([row]);
      await settle();
      expect(cell.isConnected && cell.isEditing$.peek()).toBe(false);
      expect(picker()).toBeNull();
      expect(stored()).toBeUndefined();
      expect(model.children.some(({ id }) => id === row)).toBe(false);
    });

    if (host !== 'row panel') {
      test('changed, a filter hides its row: saved', async () => {
        const { source, status, open, leave, stored } = await mount(host, kind);
        const { target, cell } = await open();
        edit(cell);
        source.viewDataUpdate(
          'edited',
          () =>
            ({
              filter: {
                type: 'group',
                op: 'and',
                conditions: [
                  {
                    type: 'filter',
                    left: { type: 'ref', name: status },
                    function: 'isNotOneOf',
                    args: [{ type: 'literal', value: ['s'] }],
                  },
                ],
              },
            }) as object
        );
        await settle();
        await leave(target);
        expect(stored()).toBe(mine);
      });
    }
  });

  test('half an address, then its host closes: the link stays', async () => {
    const { open, close, stored } = await mount(host, 'link');
    type((await open()).cell, 'https:/');
    await close();
    expect(stored()).toBe(kinds.link.opened);
  });

  test('a tag menu closes with its host', async () => {
    const { status, open, close } = await mount(host, 'link');
    await open(status);
    expect(tagMenu()).not.toBeNull();
    await close();
    expect(tagMenu()).toBeNull();
  });
});

describe.each(inBlock)('%s, another view shown', { timeout: TIMEOUT }, host => {
  test.each(inEveryHost)('a %s changed: saved', async kind => {
    const { open, showOther, stored } = await mount(host, kind);
    kinds[kind].edit((await open()).cell);
    await showOther();
    expect(stored()).toBe(kinds[kind].mine);
    expect(picker()).toBeNull();
  });

  test('half an address: the link stays', async () => {
    const { open, showOther, stored } = await mount(host, 'link');
    type((await open()).cell, 'https:/');
    await showOther();
    expect(stored()).toBe(kinds.link.opened);
  });
});

describe('virtual table, scrolled', { timeout: TIMEOUT }, () => {
  test.each(inEveryHost)('a %s changed, scrolled out: saved', async kind => {
    const { open, scrollTo, stored } = await mount('virtual table', kind);
    const { cell } = await open();
    kinds[kind].edit(cell);
    await scrollTo(SCROLLED_OUT);
    expect(cell.isConnected).toBe(false);
    expect(stored()).toBe(kinds[kind].mine);
  });

  test.each(inEveryHost)(
    'a %s untouched, scrolled out and back, then left: kept',
    async kind => {
      const { open, leave, scrollTo, stored } = await mount(
        'virtual table',
        kind
      );
      const { target, cell } = await open();
      await scrollTo(SCROLLED_OUT);
      expect(cell.isConnected).toBe(false);
      await scrollTo(0);
      await leave(target);
      expect(stored()).toBe(kinds[kind].opened);
    }
  );
});

const tables: HostName[] = ['table', 'virtual table'];

describe.each(tables)('%s, moved in the page', { timeout: TIMEOUT }, host => {
  type Mounted = Awaited<ReturnType<typeof mount>>;
  const addColumn = ({ model }: Mounted) =>
    addProperty(
      model,
      'end',
      databaseBlockProperties.checkboxColumnConfig.create('New')
    );
  // By a colleague, on the stored block: no gesture here ends the edit.
  const moves: Record<string, (mounted: Mounted) => void> = {
    'a sort released by a new column': addColumn,
    'a new column': addColumn,
    'its column moved': ({ source }) =>
      source.viewDataUpdate(
        'edited',
        view =>
          ({
            columns: (view as unknown as { columns: object[] }).columns
              .slice()
              .reverse(),
          }) as object
      ),
    'a row added above': ({ model }) =>
      window.doc.addBlock(
        'affine:paragraph',
        { text: new Text('new') },
        model,
        0
      ),
  };

  describe.each(allKinds)('a %s', kind => {
    test.each(Object.keys(moves))(
      'untouched, a colleague writes, then %s: theirs stays',
      async move => {
        const mounted = await mount(host, kind, move.startsWith('a sort'));
        const { model, row, value, open, leave, holder, stored } = mounted;
        const { target } = await open();
        updateCell(model, row, { columnId: value, value: kinds[kind].theirs });
        await settle();
        moves[move]!(mounted);
        await settle();
        expect(stored()).toBe(kinds[kind].theirs);
        await leave(holder() ?? target);
        expect(stored()).toBe(kinds[kind].theirs);
      }
    );

    test.each(Object.keys(moves))(
      'changed while a colleague writes, then %s: the edit wins',
      async move => {
        const mounted = await mount(host, kind, move.startsWith('a sort'));
        const { model, row, value, open, leave, holder, stored } = mounted;
        const { target, cell } = await open();
        updateCell(model, row, { columnId: value, value: kinds[kind].theirs });
        await settle();
        kinds[kind].edit(cell);
        moves[move]!(mounted);
        await settle();
        await leave(holder() ?? target);
        expect(stored()).toBe(kinds[kind].mine);
      }
    );
  });
});

describe.each(tables)(
  '%s, typed on a selected cell',
  { timeout: TIMEOUT },
  host => {
    /** Selected, not opened, the keyboard on the table. */
    const select = async (mounted: Awaited<ReturnType<typeof mount>>) => {
      await userEvent.click(mounted.holder()!);
      if (mounted.holder()!.isEditing$.peek())
        await userEvent.keyboard('{Escape}');
      await settle();
      expect(mounted.holder()!.isEditing$.peek()).toBe(false);
    };
    /** Every key before a frame, as a scanner or a text expander sends them. */
    const burst = async (keys: string) => {
      const target = document.activeElement!;
      for (const key of keys) {
        target.dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
        );
      }
    };
    const slowly = async (keys: string) => {
      for (const key of keys.match(/{\w+}|./g)!) {
        await userEvent.keyboard(key);
        await settle();
      }
    };

    test.each<[KindName, string, string, unknown, typeof burst]>([
      ['text', 'at once', 'hello', 'hello', burst],
      ['text', 'key by key', 'hello', 'hello', slowly],
      ['number', 'at once', '42', 42, burst],
      ['number', 'key by key', '42', 42, slowly],
      ['date', 'at once', '2022-01-01', day(2022), burst],
      ['link', 'at once', 'hello', 'hello', burst],
      ['link', 'key by key', 'hello', 'hello', slowly],
      ['link', 'at once', 'c.example/x', 'https://c.example/x', burst],
      ['link', 'key by key', 'c.example/x', 'https://c.example/x', slowly],
      ['progress', 'at once', '55', 55, burst],
      ['progress', 'key by key', '5{ArrowUp}', 6, slowly],
    ])(
      'a %s, %s, %s: replaces the value',
      async (kind, _, keys, typed, press) => {
        const mounted = await mount(host, kind);
        await select(mounted);
        await press(keys);
        await settle();
        await userEvent.keyboard('{Escape}');
        await settle();
        expect(mounted.holder()!.isEditing$.peek()).toBe(false);
        expect(mounted.stored()).toBe(typed);
      }
    );

    test.each<[KindName, string, unknown]>([
      ['link', 'https://c.example/x', kinds.link.mine],
      ['progress', '5', 5],
    ])(
      "a %s typed is one write, over a colleague's",
      async (kind, keys, typed) => {
        const mounted = await mount(host, kind);
        const { model, row, value } = mounted;
        await select(mounted);
        await burst(keys);
        await settle();
        updateCell(model, row, { columnId: value, value: kinds[kind].theirs });
        await settle();
        let writes = 0;
        window.doc.spaceDoc.on('update', () => writes++);
        await userEvent.keyboard('{Escape}');
        await settle();
        expect([mounted.stored(), writes]).toEqual([typed, 1]);
      }
    );

    test('half an address, then the page closes: the link stays', async () => {
      const mounted = await mount(host, 'link');
      await select(mounted);
      await slowly('http');
      await mounted.close();
      expect(mounted.stored()).toBe(kinds.link.opened);
    });
  }
);
