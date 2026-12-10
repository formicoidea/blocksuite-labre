/**
 * GUARD — creating a database with a host picker, in a real editor (ADR 0035
 * §5, amendment of 2026-10-28): "Table View" inserts a native database at
 * once and the bundle's popover offers its source.
 *
 * What it would have caught:
 * - nothing on the page until the host answers `createDatabase` (the 0.61
 *   path still taken when the bundle's creation menu is registered), or the
 *   new database arriving with its 3 native empty rows;
 * - the popover not opening over the block, or opening when the entry
 *   inserted nothing;
 * - "New empty source" or "Link an existing source" leaving the block
 *   without the host's `externalSourceId`, without the view's `sourceId` or
 *   without the database's title, or the block not redrawing on the host's
 *   source;
 * - the connection and the insertion merged into one undo step, or the
 *   connection taking two (one undo must give the native database back, a
 *   second remove it);
 * - Escape on the popover removing the database or leaving it unrendered;
 * - `BlockCreated` reported twice (once by the insertion, once by the
 *   connection) or not at all;
 * - with `requireSource` (ADR 0035 amendment of 2026-10-29, product
 *   owner's decision of the same day: the SOURCE decides, never the row
 *   count): Escape writing anything or asking the host anything, the
 *   rowless native database drawing a table, its "Connect a source" missing
 *   or not reopening the popover, read-only still offering it, a connected
 *   database with no row not drawn as an ordinary editable table, native
 *   rows hidden or left editable, or a hosted view whose source is gone kept
 *   as "Source not found" instead of offering a source and re-pointing;
 *   without it, the empty view drawn at all;
 * - "Link an existing source" → database → source leaving the popover
 *   open, or a layer that swallows the next click (#571: a pick two levels
 *   down closed its own menu and its parent, never the root), and the
 *   third level drawn back over the first menu instead of beside the
 *   second. Asserted inside the test: `afterEach` removes every layer;
 * - the stable test ids a host's end-to-end suite selects the entries by;
 * - "Create Table" or "Move into a database" under `requireSource` leaving
 *   the paragraphs or the native rows, not connecting the block to the
 *   source `createDatabaseFrom` answered, or taking more than one undo step;
 * - "Connect a source" or "Move into a database" out of the tab order or
 *   inert to Enter, or the popover opened from the keyboard not giving the
 *   focus back to its button when it closes (#830).
 */
import {
  convertToDatabase,
  type DatabaseBlockComponent,
  DatabaseBlockDataSource,
  DatabaseDataSourceProvider,
} from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import {
  type DataSourcePickerDatabase,
  DataSourcePickerExtension,
  TelemetryExtension,
} from '@labre/affine/shared/services';
import { SlashMenuConfigIdentifier } from '@labre/affine/widgets/slash-menu';
import { BlockSelection, type BlockStdScope, TextSelection } from '@labre/std';
import { type BlockModel, type ExtensionType, Text } from '@labre/store';
import { computed, signal } from '@preact/signals-core';
import { userEvent } from 'vitest/browser';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  type Mock,
  test,
  vi,
} from 'vitest';

import { wait } from '../utils/common.js';
import { addNote } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/** A source id the host no longer resolves: its source was deleted. */
const GONE = 'src-gone';

/**
 * A host source whose rows are documents (the Labre app's bases). A view
 * reading `GONE` reads nothing, as a host resolver answers for a deleted
 * source.
 */
class DocumentRowsSource extends DatabaseBlockDataSource {
  override get rowsAreDocuments() {
    return true;
  }

  override readonly sourceMissing$ = computed(
    () => this.currentSourceId$.value === GONE
  );
}

const hostSources: ExtensionType = {
  setup: di => {
    di.override(DatabaseDataSourceProvider, () => ({
      createDataSource: (model, init) => new DocumentRowsSource(model, init),
    }));
  },
};

const PLAN: DataSourcePickerDatabase = {
  id: 'host:plan',
  title: 'Plan',
  sources: [
    { id: 'src-1', title: 'Projects' },
    { id: 'src-2', title: 'Risks' },
  ],
};
const FRESH: DataSourcePickerDatabase = {
  id: 'host:fresh',
  title: 'Fresh',
  sources: [{ id: 'src-new', title: 'Untitled' }],
};

const FROM: DataSourcePickerDatabase = {
  id: 'host:from',
  title: 'From',
  sources: [{ id: 'src-from', title: 'Rows' }],
};

const settle = async () => {
  await wait(100);
  for (let i = 0; i < 4; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
};

function slashAction(std: BlockStdScope, name: string) {
  const model = std.store.root!;
  for (const config of std.provider
    .getAll(SlashMenuConfigIdentifier)
    .values()) {
    const items =
      typeof config.items === 'function'
        ? config.items({ std, model })
        : config.items;
    for (const item of items) {
      if (item.name === name && 'action' in item) return item.action;
    }
  }
  throw new Error(`no slash entry ${name}`);
}

const popover = () =>
  document.querySelector<HTMLElement>(
    '[data-testid="database-creation-popover"]'
  );
const byTestId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

/** The picker's `requireSource`, set by the suite that tests it. */
let requireSource: boolean | undefined;

describe('creating a database with a host picker', () => {
  let std!: BlockStdScope;
  let noteId!: string;
  let createDatabase!: Mock<() => Promise<DataSourcePickerDatabase>>;
  let createDatabaseFrom!: Mock<() => Promise<DataSourcePickerDatabase>>;
  let created!: string[];

  beforeEach(async () => {
    created = [];
    createDatabase = vi.fn(async () => FRESH);
    createDatabaseFrom = vi.fn(async () => FROM);
    const cleanup = await setupEditor('page', [
      hostSources,
      DataSourcePickerExtension({
        list: () => signal([PLAN]),
        createDatabase,
        requireSource,
        createDatabaseFrom: requireSource ? createDatabaseFrom : undefined,
      }),
      TelemetryExtension({
        track: (name, props) => {
          if (name === 'BlockCreated') {
            created.push((props as { blockType: string }).blockType);
          }
        },
      }),
    ]);
    std = window.editor.std;
    noteId = addNote(window.doc);
    await settle();
    return cleanup;
  });

  afterEach(() => {
    for (const layer of document.querySelectorAll(
      'body > [data-range-sync-exclude]'
    )) {
      layer.remove();
    }
  });

  const note = () => window.doc.getModelById(noteId) as BlockModel;
  const database = () =>
    note().children.find(child => child.flavour === 'affine:database') as
      | DatabaseBlockModel
      | undefined;
  const blockOf = (model: DatabaseBlockModel) =>
    document.querySelector<DatabaseBlockComponent>(
      `affine-database[data-block-id="${model.id}"]`
    );

  /** The slash gesture: a caret on the note's empty line, then the entry. */
  async function tableView() {
    const line = note().children[0]!;
    std.selection.setGroup('note', [
      std.selection.create(TextSelection, {
        from: { blockId: line.id, index: 0, length: 0 },
        to: null,
      }),
    ]);
    await wait();
    // The slash menu's own gesture boundary: the note above is not part of it.
    window.doc.captureSync();
    slashAction(std, 'Table View')({ std, model: line });
  }

  test('the database lands at once, with no row, and the popover opens over it', async () => {
    await tableView();
    const model = database();
    expect(model).toBeDefined();
    expect(model!.children).toHaveLength(0);
    expect(model!.props.externalSourceId).toBeUndefined();
    await settle();

    expect(popover()).not.toBeNull();
    expect(blockOf(model!)).not.toBeNull();
    expect(createDatabase).not.toHaveBeenCalled();
    expect(created).toEqual(['affine:database']);
  });

  test('"New empty source" connects it, and undo goes back one step at a time', async () => {
    await tableView();
    await settle();
    const model = database()!;
    const [view] = model.props.views;

    byTestId('database-creation-new-source')!.click();
    await settle();

    expect(createDatabase).toHaveBeenCalledTimes(1);
    expect(model.props.externalSourceId).toBe('host:fresh');
    expect(model.props.views).toHaveLength(1);
    expect(model.props.views[0]).toMatchObject({
      id: view!.id,
      sourceId: 'src-new',
    });
    expect(model.props.title.toString()).toBe('Fresh');
    expect(popover()).toBeNull();
    expect(blockOf(model)!.dataSource).toBeInstanceOf(DocumentRowsSource);
    expect(created).toEqual(['affine:database']);

    window.doc.undo();
    await settle();
    const native = database()!;
    expect(native.id).toBe(model.id);
    expect(native.props.externalSourceId).toBeUndefined();
    expect(native.props.views[0]!.sourceId).toBeUndefined();
    expect(blockOf(native)).not.toBeNull();

    // The native insertion keeps its own steps, as every native "Table
    // View" since 0.48: the block, then its view (`viewDataAdd` calls
    // `captureSync`). ponytail: one step would need the first view written
    // with the block in `insertDatabaseBlockCommand`.
    window.doc.undo();
    window.doc.undo();
    await settle();
    expect(database()).toBeUndefined();
  });

  test('Escape closes the popover and leaves the native database rendering', async () => {
    await tableView();
    await settle();
    const model = database()!;
    expect(popover()).not.toBeNull();

    await userEvent.keyboard('{Escape}');
    await settle();

    expect(popover()).toBeNull();
    expect(database()?.id).toBe(model.id);
    expect(model.props.externalSourceId).toBeUndefined();
    expect(blockOf(model)?.querySelector('affine-data-view-renderer')).not.toBe(
      null
    );
    expect(blockOf(model)?.querySelector('dv-table-view-ui')).not.toBeNull();
    expect(byTestId('database-source-required')).toBeNull();
    expect(createDatabase).not.toHaveBeenCalled();
  });

  test('"Link an existing source" connects it to the picked source', async () => {
    await tableView();
    await settle();
    const model = database()!;
    // The popover where a host's page puts it, right of the middle: the
    // second level then has more room on its left than on its right, which
    // is where the 1.1 placement drew the third level (#571). Nothing
    // re-places the popover: its anchor is a rectangle, not an element.
    const at = popover()!.getBoundingClientRect().left + 150;
    popover()!.style.left = `${at}px`;

    byTestId('database-creation-link-existing-entry')!.click();
    await settle();
    const sub = byTestId('database-creation-link-existing')!;
    // Linking only links: no way to create from here.
    expect(byTestId('data-source-picker-new-database')).toBeNull();
    [...sub.querySelectorAll<HTMLElement>('affine-menu-sub-menu')]
      .find(item => item.textContent?.includes('Plan'))!
      .click();
    await settle();
    expect(byTestId('data-source-picker-new-source')).toBeNull();

    // #571: the third level (the database's sources) opens beside the
    // second, never back over the first.
    const sourceItem = byTestId('data-source-picker-source-src-2')!;
    const first = popover()!.getBoundingClientRect();
    const second = sub.getBoundingClientRect();
    const third = sourceItem.closest('affine-menu')!.getBoundingClientRect();
    expect(second.left).toBeGreaterThanOrEqual(first.right - 1);
    expect(third.left).toBeGreaterThanOrEqual(second.right - 1);

    sourceItem.click();
    await settle();

    // #571: the pick closes the WHOLE popover, as "New empty source" does,
    // and leaves no layer to swallow the next click. Asserted here, before
    // `afterEach` removes the layers, which is how the 1.1 spec missed it.
    expect(popover()).toBeNull();
    expect(document.querySelector('affine-menu')).toBeNull();
    const block = blockOf(model)!.getBoundingClientRect();
    const hit = document.elementFromPoint(
      block.left + block.width / 2,
      block.top + Math.min(block.height / 2, 20)
    );
    expect(blockOf(model)!.contains(hit)).toBe(true);

    expect(model.props.externalSourceId).toBe('host:plan');
    expect(model.props.views[0]).toMatchObject({ sourceId: 'src-2' });
    expect(model.props.title.toString()).toBe('Plan');
    expect(blockOf(model)!.dataSource).toBeInstanceOf(DocumentRowsSource);
    expect(createDatabase).not.toHaveBeenCalled();
    expect(created).toEqual(['affine:database']);
  });

  describe('when the host requires a source', () => {
    beforeAll(() => {
      requireSource = true;
    });
    afterAll(() => {
      requireSource = undefined;
    });

    const required = () => byTestId('database-source-required');
    const connectButton = () => byTestId('database-source-required-connect');
    const readOnlyNotice = () => byTestId('database-source-required-read-only');

    /** "Table View", then Escape: the gesture left unfinished. */
    async function dismissed() {
      await tableView();
      await settle();
      await userEvent.keyboard('{Escape}');
      await settle();
      return database()!;
    }

    test('Escape writes nothing and leaves an empty view that offers the source', async () => {
      await tableView();
      await settle();
      const model = database()!;
      const before = JSON.stringify(model.props.views);

      await userEvent.keyboard('{Escape}');
      await settle();

      expect(popover()).toBeNull();
      expect(createDatabase).not.toHaveBeenCalled();
      expect(model.props.externalSourceId).toBeUndefined();
      expect(model.children).toHaveLength(0);
      expect(JSON.stringify(model.props.views)).toBe(before);
      expect(required()).not.toBeNull();
      expect(blockOf(model)?.querySelector('dv-table-view-ui')).toBeNull();
      expect(byTestId('dv-tools-new-row')).toBeNull();

      connectButton()!.click();
      await settle();
      expect(popover()).not.toBeNull();
      byTestId('database-creation-new-source')!.click();
      await settle();

      expect(createDatabase).toHaveBeenCalledTimes(1);
      expect(model.props.externalSourceId).toBe('host:fresh');
      expect(model.props.views[0]).toMatchObject({ sourceId: 'src-new' });
      // Connected with no row: an ordinary, editable, empty table.
      expect(model.children).toHaveLength(0);
      expect(required()).toBeNull();
      expect(blockOf(model)!.dataSource).toBeInstanceOf(DocumentRowsSource);
      expect(blockOf(model)!.dataSource.readonly$.value).toBe(false);
      expect(blockOf(model)?.querySelector('dv-table-view-ui')).not.toBeNull();

      // Undoing the connection gives the rowless database back: empty again.
      window.doc.undo();
      await settle();
      expect(database()!.props.externalSourceId).toBeUndefined();
      expect(required()).not.toBeNull();
    });

    test('read-only, the empty view offers nothing', async () => {
      await dismissed();
      std.store.readonly = true;
      try {
        await settle();
        expect(required()).not.toBeNull();
        expect(connectButton()).toBeNull();
      } finally {
        std.store.readonly = false;
      }
    });

    test('native rows render read-only, whatever their count', async () => {
      const model = await dismissed();
      window.doc.addBlock('affine:paragraph', {}, model.id);
      await settle();

      expect(required()).toBeNull();
      expect(readOnlyNotice()).not.toBeNull();
      expect(blockOf(model)?.querySelector('dv-table-view-ui')).not.toBeNull();
      expect(blockOf(model)!.dataSource.readonly$.value).toBe(true);
      expect(byTestId('dv-tools-new-row')).toBeNull();
    });

    test('a hosted view whose source is gone offers a source and is re-pointed', async () => {
      const model = await dismissed();
      connectButton()!.click();
      await settle();
      byTestId('database-creation-new-source')!.click();
      await settle();
      expect(model.props.externalSourceId).toBe('host:fresh');

      // The host deletes the source: the view now reads nothing.
      window.doc.updateBlock(model, {
        views: model.props.views.map(view => ({ ...view, sourceId: GONE })),
      });
      await settle();
      expect(required()).not.toBeNull();
      expect(byTestId('database-source-missing')).toBeNull();

      connectButton()!.click();
      await settle();
      byTestId('database-creation-link-existing-entry')!.click();
      await settle();
      [
        ...byTestId(
          'database-creation-link-existing'
        )!.querySelectorAll<HTMLElement>('affine-menu-sub-menu'),
      ]
        .find(item => item.textContent?.includes('Plan'))!
        .click();
      await settle();
      byTestId('data-source-picker-source-src-2')!.click();
      await settle();

      expect(model.props.externalSourceId).toBe('host:plan');
      expect(model.props.views[0]).toMatchObject({ sourceId: 'src-2' });
      expect(required()).toBeNull();
    });

    test('"Move into a database" moves native rows into a new source', async () => {
      const model = await dismissed();
      window.doc.addBlock(
        'affine:paragraph',
        { text: new Text('Row') },
        model.id
      );
      await settle();
      expect(readOnlyNotice()).not.toBeNull();

      byTestId('database-source-required-move')!.click();
      await settle();

      expect(createDatabaseFrom).toHaveBeenCalledTimes(1);
      expect(model.props.externalSourceId).toBe('host:from');
      expect(model.children).toHaveLength(0);
      expect(model.props.views[0]).toMatchObject({ sourceId: 'src-from' });
      expect(readOnlyNotice()).toBeNull();
      expect(blockOf(model)!.dataSource.readonly$.value).toBe(false);

      window.doc.undo();
      await settle();
      expect(model.props.externalSourceId).toBeUndefined();
      expect(model.children).toHaveLength(1);
    });

    // #830: both buttons were bare `data-view-component-button`s, with no
    // role and no tabindex, so Tab skipped them and Enter did nothing.
    test('"Connect a source" and "Move into a database" work from the keyboard (#830)', async () => {
      const model = await dismissed();
      const connect = connectButton()!;
      expect(connect.getAttribute('role')).toBe('button');
      expect(connect.getAttribute('tabindex')).toBe('0');
      expect(connect.getAttribute('aria-haspopup')).toBe('menu');
      connect.focus();
      expect(document.activeElement).toBe(connect);
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(popover()).not.toBeNull();
      // Closed from the keyboard, the menu gives the focus back.
      await userEvent.keyboard('{Escape}');
      await settle();
      expect(popover()).toBeNull();
      expect(document.activeElement).toBe(connectButton());

      window.doc.addBlock(
        'affine:paragraph',
        { text: new Text('Row') },
        model.id
      );
      await settle();
      const move = byTestId('database-source-required-move')!;
      expect(move.getAttribute('role')).toBe('button');
      expect(move.getAttribute('tabindex')).toBe('0');
      expect(move.hasAttribute('aria-haspopup')).toBe(false);
      move.focus();
      expect(document.activeElement).toBe(move);
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(createDatabaseFrom).toHaveBeenCalledTimes(1);
      expect(model.props.externalSourceId).toBe('host:from');
    });

    test('"Create Table" turns paragraphs into a source, one undo step', async () => {
      const ids = ['One', 'Two'].map(text =>
        window.doc.addBlock(
          'affine:paragraph',
          { text: new Text(text) },
          noteId
        )
      );
      await settle();
      std.selection.setGroup(
        'note',
        ids.map(blockId => std.selection.create(BlockSelection, { blockId }))
      );
      window.doc.captureSync();
      convertToDatabase(std.host, 'table');
      await settle();

      expect(createDatabaseFrom).toHaveBeenCalledTimes(1);
      const model = database()!;
      expect(model.props.externalSourceId).toBe('host:from');
      expect(model.props.views[0]).toMatchObject({ sourceId: 'src-from' });
      for (const id of ids) expect(window.doc.getBlock(id)).toBeUndefined();

      window.doc.undo();
      await settle();
      expect(database()).toBeUndefined();
      for (const id of ids) expect(window.doc.getBlock(id)).toBeDefined();
    });
  });
});
