import {
  addProperty,
  type DatabaseBlockComponent,
  databaseBlockProperties,
  DatabaseBlockDataSource,
  DatabaseDataSourceProvider,
  DatabaseOpenRowExtension,
  type DatabaseOpenRowRequest,
  updateCell,
} from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { RefNodeSlotsProvider } from '@labre/affine/inlines/reference';
import { REFERENCE_NODE } from '@labre/affine/shared/consts';
import {
  OpenDocExtension,
  ParseDocUrlExtension,
  TelemetryExtension,
} from '@labre/affine/shared/services';
import type { AffineTextAttributes } from '@labre/affine/shared/types';
import { type ExtensionType, Text } from '@labre/store';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { wait } from '../utils/common.js';
import { deepQueryAll } from '../utils/deep-query.js';
import { addChildPage, CHILD } from '../utils/doc-cards.js';
import { setupEditor } from '../utils/setup.js';

/**
 * A read-only database still opens its rows when they are pages and the host
 * opens them (the Labre app's public share of a base, a base shared for
 * reading, a base opened from the trash). The phone table always drew its
 * "Open" chip; the desktop table drew its open button only on a writable
 * title column, and a desktop kanban card attached no click at all when its
 * view was read-only, so a reader could open nothing.
 *
 * What it would have caught:
 * - a read-only desktop table without its open button, or a read-only
 *   desktop kanban card that a click does not open, when the source says its
 *   rows are documents (`rowsAreDocuments`) and an opener is registered
 *   (`DatabaseOpenRowExtension`);
 * - the opener called with another row, or anything written into the store
 *   by opening a row of a read-only page;
 * - the open button or the card click offered on a read-only view without an
 *   opener (the library's own detail panel stays an editing tool there), or
 *   over rows that are blocks;
 * - the row menu ("...") or any editing chrome coming back with the open
 *   button: only opening is kept;
 * - a read-only kanban card that opens only from its margin: every kanban
 *   cell (the title, each property) stops the click it receives, so the
 *   card listens in the capture phase, and a click is made here on the
 *   cells a reader aims at (the title at its centre, a property value);
 * - a click on a link inside a card (a URL cell) opening the row instead of
 *   being left to the link;
 * - a card deciding once, when it connects: `readonly$` flips without
 *   remounting the cards (a right granted late, a lock lifted), so a card
 *   mounted read-only kept opening rows once writable (a click meant to edit
 *   navigated away), and one mounted writable never opened once read-only;
 * - such a card, left selected as a card by an editing gesture, opening its
 *   row twice once read-only (the read-only listener, then the editing
 *   one: two host navigations, two tabs on Ctrl/Cmd), or still offering
 *   its editing menu on a right click;
 * - a page reference or an internal link in a card opening its page and the
 *   row behind it, two tabs on Ctrl/Cmd;
 * - the ways to open a row the host lists out of a reader's reach, or an
 *   editing entry beside them, on a phone too (its views are mounted directly,
 *   see `data-view-mobile-frozen-title.spec.ts`);
 * - that menu instead of « Copy » over text the reader selected, on a link
 *   held under a finger, left open over a row that is gone, or keeping the
 *   focus;
 * - a pan of the canvas with the middle button, released on a card, that
 *   opens a tab.
 */

/** A host source whose rows are documents (the Labre app's bases). */
class DocumentRowsSource extends DatabaseBlockDataSource {
  override get rowsAreDocuments() {
    return true;
  }
}

const documentRows: ExtensionType = {
  setup: di => {
    di.override(DatabaseDataSourceProvider, () => ({
      createDataSource: (model, init) => new DocumentRowsSource(model, init),
    }));
  },
};

const SETTLE_MS = 100;
const ESTIMATE = 3;
// A link that leads nowhere: the suite never reaches the network.
const SITE = 'https://example.invalid/';
const SETTLE_FRAMES = 4;

const settle = async () => {
  await wait(SETTLE_MS);
  for (let i = 0; i < SETTLE_FRAMES; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
};

let cleanup: (() => void) | undefined;

/**
 * Every row-open gesture leaves `DatabaseRowOpened` from the block, whatever
 * then opens the row: the observable proof that a click asked to open.
 */
let rowsOpened: unknown[] = [];
const telemetry = TelemetryExtension({
  track: (name, props) => {
    if (name === 'DatabaseRowOpened') rowsOpened.push(props);
  },
});

afterEach(() => {
  rowsOpened = [];
  cleanup?.();
  cleanup = undefined;
});

const MODES = ['table', 'kanban'] as const;
type Mode = (typeof MODES)[number] | 'gallery' | 'list' | 'feed';

/**
 * A database of two rows on a page made read-only, then shown as `mode`: a
 * reader's page is read-only before anything is drawn (a card reads it when
 * it connects), so the view is switched to only once the page is read-only.
 * The title column is listed, or the table draws no title and no open button.
 */
async function readonlyDatabase(
  mode: Mode,
  hosted: boolean,
  {
    mountedWritable = false,
    site = SITE,
    titles = ['Alpha', 'Bravo'].map(title => new Text(title)),
  } = {}
) {
  const doc = window.doc;
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const databaseId = doc.addBlock(
    'affine:database',
    {
      columns: [],
      title: new Text('Plan'),
      ...(hosted ? { externalSourceId: 'host:plan' } : {}),
    },
    noteId
  );
  const model = doc.getModelById(databaseId) as DatabaseBlockModel;
  const status = addProperty(
    model,
    'end',
    databaseBlockProperties.selectColumnConfig.create('Status', {
      options: [{ id: 'todo', value: 'Todo', color: 'var(--affine-tag-blue)' }],
    })
  );
  const estimate = addProperty(
    model,
    'end',
    databaseBlockProperties.numberColumnConfig.create('Estimate')
  );
  const siteId = addProperty(
    model,
    'end',
    databaseBlockProperties.linkColumnConfig.create('Site')
  );
  const rowIds = titles.map(text =>
    doc.addBlock('affine:paragraph', { text }, databaseId)
  );
  rowIds.forEach(rowId => {
    updateCell(model, rowId, { columnId: status, value: 'todo' });
    updateCell(model, rowId, { columnId: estimate, value: ESTIMATE });
    updateCell(model, rowId, { columnId: siteId, value: site });
  });
  const columns = [
    { id: 'title', hide: false },
    ...model.props.columns.map(c => ({ id: c.id, hide: false })),
  ];
  const filter = { type: 'group', op: 'and', conditions: [] };
  doc.updateBlock(model, {
    views: [
      { id: 'parking', name: 'Gallery', mode: 'gallery', columns, filter },
      {
        id: `${mode}-1`,
        name: mode,
        mode,
        columns,
        filter,
        header: { titleColumn: 'title', iconColumn: 'type' },
        ...(mode === 'kanban'
          ? {
              groupBy: { type: 'groupBy', columnId: status, name: 'select' },
              groupProperties: [],
            }
          : {}),
      },
    ],
  } as never);
  await settle();
  const block = document.querySelector<DatabaseBlockComponent>(
    `affine-database[data-block-id="${model.id}"]`
  )!;
  // The current view is the reader's own, never written to the document.
  const show = () => block.dataSource.viewManager.setCurrentView(`${mode}-1`);
  if (mountedWritable) {
    // The cards connect while the page is writable, then it turns read-only.
    show();
    await settle();
    doc.readonly = true;
  } else {
    doc.readonly = true;
    show();
  }
  await settle();
  return { doc, model, rowIds, block, estimate };
}

/** What opens row `rowId` in `mode`: the table's button, or the card. */
const opener = (block: Element, mode: Mode, rowId: string) =>
  mode === 'table'
    ? block.querySelector<HTMLElement>(
        `data-view-table-row[data-row-id="${rowId}"] [data-testid="dv-row-open"]`
      )
    : block.querySelector<HTMLElement>(
        `affine-data-view-kanban-card[data-card-id="${rowId}"] .card-header-title affine-data-view-kanban-cell`
      );

const cardOf = (block: Element, rowId: string) =>
  block.querySelector<HTMLElement>(
    `affine-data-view-kanban-card[data-card-id="${rowId}"]`
  )!;

/** The element a reader's click at the centre of `element` lands on. */
const hitAtCentre = (element: Element) => {
  element.scrollIntoView({ block: 'center' });
  const box = element.getBoundingClientRect();
  return document.elementFromPoint(
    box.left + box.width / 2,
    box.top + box.height / 2
  ) as HTMLElement;
};

describe('opening a row of a read-only database', () => {
  test.each(MODES)(
    'a %s opens a document row through the host, and writes nothing',
    async mode => {
      const open = vi.fn<(request: DatabaseOpenRowRequest) => void>();
      cleanup = await setupEditor('page', [
        documentRows,
        DatabaseOpenRowExtension({ open }),
      ]);
      const { doc, rowIds, block, model } = await readonlyDatabase(mode, true);
      expect(doc.readonly).toBe(true);

      const updates: Uint8Array[] = [];
      const record = (update: Uint8Array) => updates.push(update);
      doc.doc.spaceDoc.on('update', record);
      try {
        const target = opener(block, mode, rowIds[1]!);
        expect(target, `${mode} offers to open the row`).not.toBeNull();
        target!.click();
        await settle();
      } finally {
        doc.doc.spaceDoc.off('update', record);
      }

      expect(open).toHaveBeenCalledTimes(1);
      expect(open).toHaveBeenCalledWith(
        expect.objectContaining({
          docId: rowIds[1],
          viewId: `${mode}-1`,
          blockId: model.id,
        })
      );
      expect(updates).toEqual([]);
      // Only opening comes back: the row and card menus stay hidden.
      expect(
        block.querySelector('.row-ops .row-op:not([data-testid])')
      ).toBeNull();
      expect(
        block.querySelector('affine-data-view-kanban-card .card-ops')
      ).toBeNull();
    }
  );

  /**
   * The table has nothing to click; the kanban card is clicked and nothing is
   * asked to open (no `DatabaseRowOpened`, no host call).
   */
  const expectNothingOpens = async (
    block: Element,
    mode: Mode,
    rowId: string,
    open?: ReturnType<typeof vi.fn>
  ) => {
    const target = opener(block, mode, rowId);
    if (mode === 'table') {
      expect(target, 'no open button').toBeNull();
      return;
    }
    expect(target, 'the card is drawn').not.toBeNull();
    target!.click();
    await settle();
    expect(rowsOpened).toEqual([]);
    if (open) expect(open).not.toHaveBeenCalled();
  };

  test.each(MODES)(
    'a read-only %s of document rows without an opener stays closed',
    async mode => {
      cleanup = await setupEditor('page', [documentRows, telemetry]);
      const { rowIds, block } = await readonlyDatabase(mode, true);
      await expectNothingOpens(block, mode, rowIds[0]!);
    }
  );

  test.each(MODES)(
    'a read-only %s of block rows stays closed, even with an opener',
    async mode => {
      const open = vi.fn<(request: DatabaseOpenRowRequest) => void>();
      cleanup = await setupEditor('page', [
        DatabaseOpenRowExtension({ open }),
        telemetry,
      ]);
      const { rowIds, block } = await readonlyDatabase(mode, false);
      await expectNothingOpens(block, mode, rowIds[0]!, open);
    }
  );

  test('a read-only kanban card opens from its title and its values, not from a link', async () => {
    const open = vi.fn<(request: DatabaseOpenRowRequest) => void>();
    cleanup = await setupEditor('page', [
      documentRows,
      DatabaseOpenRowExtension({ open }),
    ]);
    const { rowIds, block, estimate } = await readonlyDatabase('kanban', true);
    const card = cardOf(block, rowIds[0]!);
    // The link opens in a new tab: keep the page where it is. Captured,
    // because the cell stops the click before it bubbles to the window.
    const stay = (e: Event) => e.preventDefault();
    window.addEventListener('click', stay, true);
    try {
      const title = card.querySelector('.card-header-title')!;
      const onTitle = hitAtCentre(title);
      expect(title.contains(onTitle), 'the click lands on the title').toBe(
        true
      );
      onTitle.click();
      await settle();
      expect(open).toHaveBeenCalledTimes(1);

      card
        .querySelector<HTMLElement>(
          `affine-data-view-kanban-cell[data-column-id="${estimate}"]`
        )!
        .click();
      await settle();
      expect(open).toHaveBeenCalledTimes(2);
      expect(open).toHaveBeenLastCalledWith(
        expect.objectContaining({ docId: rowIds[0] })
      );

      const link = card.querySelector<HTMLAnchorElement>(
        '[data-testid="property-link-a"]'
      );
      expect(link?.href).toBe(SITE);
      link!.click();
      await settle();
      expect(open).toHaveBeenCalledTimes(2);
    } finally {
      window.removeEventListener('click', stay, true);
    }
  });

  test('a kanban mounted read-only stops opening rows once writable', async () => {
    const open = vi.fn<(request: DatabaseOpenRowRequest) => void>();
    cleanup = await setupEditor('page', [
      documentRows,
      DatabaseOpenRowExtension({ open }),
    ]);
    const { doc, rowIds, block, estimate } = await readonlyDatabase(
      'kanban',
      true
    );
    doc.readonly = false;
    await settle();
    cardOf(block, rowIds[0]!)
      .querySelector<HTMLElement>(
        `affine-data-view-kanban-cell[data-column-id="${estimate}"]`
      )!
      .click();
    await settle();
    expect(open).not.toHaveBeenCalled();
  });

  test('a kanban mounted writable opens rows once read-only', async () => {
    const open = vi.fn<(request: DatabaseOpenRowRequest) => void>();
    cleanup = await setupEditor('page', [
      documentRows,
      DatabaseOpenRowExtension({ open }),
    ]);
    const { rowIds, block } = await readonlyDatabase('kanban', true, {
      mountedWritable: true,
    });
    const title = cardOf(block, rowIds[0]!).querySelector(
      '.card-header-title'
    )!;
    hitAtCentre(title).click();
    await settle();
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(
      expect.objectContaining({ docId: rowIds[0] })
    );
  });

  test('a card selected while writable opens once, and offers no editing menu, once read-only', async () => {
    const open = vi.fn<(request: DatabaseOpenRowRequest) => void>();
    cleanup = await setupEditor('page', [
      documentRows,
      DatabaseOpenRowExtension({ open }),
    ]);
    const { doc, block, rowIds } = await readonlyDatabase('kanban', true, {
      mountedWritable: true,
    });
    // Back to the editing state the reader left, then read-only again.
    doc.readonly = false;
    await settle();
    const rowId = rowIds[0]!;
    // The card's own handles on its board (the element is not exported).
    const card = cardOf(block, rowId) as HTMLElement & {
      groupKey: string;
      kanbanViewLogic: {
        selectionController?: {
          selection:
            | {
                selectionType: 'card';
                cards: { groupKey: string; cardId: string }[];
              }
            | undefined;
        };
      };
    };
    const selection = card.kanbanViewLogic.selectionController;
    expect(selection, 'the board has a selection').toBeDefined();
    selection!.selection = {
      selectionType: 'card',
      cards: [{ groupKey: card.groupKey, cardId: rowId }],
    };
    doc.readonly = true;
    await settle();

    // The card's margin: no cell stops the click. The host is asked at once.
    card.click();
    expect(open).toHaveBeenCalledTimes(1);
    await settle();
    expect(open).toHaveBeenCalledTimes(1);

    const menusBefore = document.querySelectorAll('affine-menu').length;
    card.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    );
    await settle();
    expect(document.querySelectorAll('affine-menu')).toHaveLength(menusBefore);
  });
});

describe('a reader of a host that lists its ways to open a page', () => {
  const INTERNAL = 'https://example.invalid/child';

  const setup = async (mode: Mode, declared = true) => {
    const open = vi.fn<(request: DatabaseOpenRowRequest) => void>();
    cleanup = await setupEditor('page', [
      documentRows,
      DatabaseOpenRowExtension({ open }),
      ParseDocUrlExtension({
        parseDocUrl: url => (url === INTERNAL ? { docId: CHILD } : undefined),
      }),
      ...(declared
        ? [
            OpenDocExtension({
              items: [
                { type: 'open-in-side-peek' },
                { type: 'open-in-new-tab' },
              ],
            }),
          ]
        : []),
    ]);
    addChildPage();
    const pages = vi.fn();
    const slots = window.editor.std.get(RefNodeSlotsProvider);
    const sub = slots.docLinkClicked.subscribe(pages);
    const stop = cleanup;
    cleanup = () => {
      sub.unsubscribe();
      stop();
    };
    const database = await readonlyDatabase(mode, true, {
      site: INTERNAL,
      titles: [
        new Text<AffineTextAttributes>([
          { insert: 'See ' },
          {
            insert: REFERENCE_NODE,
            attributes: { reference: { type: 'LinkedPage', pageId: CHILD } },
          },
        ]),
        new Text('Bravo'),
      ],
    });
    return { ...database, open, pages };
  };

  const rowOf = (block: Element, mode: Mode, rowId: string) =>
    ({
      table: () =>
        block.querySelector(`data-view-table-row[data-row-id="${rowId}"]`),
      kanban: () => cardOf(block, rowId),
      gallery: () =>
        block.querySelector(`.dv-gallery-card[data-row-id="${rowId}"]`),
      list: () => block.querySelector(`.dv-list-row[data-row-id="${rowId}"]`),
      feed: () => block.querySelector(`.dv-feed-post[data-row-id="${rowId}"]`),
    })[mode]() as HTMLElement;

  const VIEWS: Mode[] = ['table', 'kanban', 'gallery', 'list', 'feed'];
  /** What a click opens a row from, where it is not the whole row. */
  const OPENER = '[data-testid="dv-row-open"], .dv-feed-title';

  const fire = (el: Element, type: string, init: PointerEventInit = {}) => {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerType: 'mouse',
      ...init,
    });
    el.dispatchEvent(event);
    return event;
  };

  const items = () => deepQueryAll(document, '.affine-menu-button');

  describe.each([
    ['declared', true],
    ['undeclared', false],
  ])('modes %s', (_name, declared) => {
    test.each(VIEWS)('a link in a %s opens its page alone', async mode => {
      const { block, rowIds, open, pages } = await setup(mode, declared);
      const row = rowOf(block, mode, rowIds[0]!);
      const links = [
        row.querySelector('.affine-reference')!,
        ...row.querySelectorAll('span[data-open-doc]:not(.affine-reference)'),
      ];
      expect(links).toHaveLength(2);
      for (const link of links) {
        for (const init of [{}, { ctrlKey: true }]) {
          pages.mockClear();
          fire(link, 'click', init);
          await settle();
          expect(pages).toHaveBeenCalledTimes(1);
        }
      }
      expect(open).not.toHaveBeenCalled();
    });
  });

  test.each(VIEWS)('a row of a %s lists them, and nothing else', async mode => {
    const { block, rowIds, open } = await setup(mode);
    const row = rowOf(block, mode, rowIds[1]!);
    const more = row.querySelector<HTMLElement>(
      '[data-testid="dv-flat-row-menu"]'
    );
    if (more) more.click();
    else {
      const cell = '.database-cell, affine-data-view-kanban-cell';
      expect(
        fire(row.querySelector(cell)!, 'contextmenu', { button: 2 })
          .defaultPrevented
      ).toBe(true);
    }
    await settle();
    expect(items().map(item => item.dataset.testid ?? '')).toEqual([
      'open-in-side-peek',
      'open-in-new-tab',
    ]);
    items()[1]!.click();
    await settle();
    expect(open.mock.calls).toMatchObject([
      [{ docId: rowIds[1], newTab: true }],
    ]);
  });

  test.each(VIEWS)(
    'the middle button opens a row of a %s in a tab',
    async mode => {
      const { block, rowIds, open } = await setup(mode);
      const row = rowOf(block, mode, rowIds[1]!);
      const target = row.querySelector(OPENER) ?? row;
      fire(target, 'pointerdown', { button: 1, clientX: 10 });
      fire(target, 'auxclick', { button: 1, clientX: 60 });
      expect(open).not.toHaveBeenCalled();

      fire(target, 'pointerdown', { button: 1 });
      expect(fire(target, 'mousedown', { button: 1 }).defaultPrevented).toBe(
        true
      );
      fire(target, 'auxclick', { button: 1 });
      expect(open.mock.calls).toMatchObject([
        [{ docId: rowIds[1], newTab: true }],
      ]);
    }
  );

  test.each(VIEWS)('a %s offers none when it lists none', async mode => {
    const { block, rowIds, open } = await setup(mode, false);
    const row = rowOf(block, mode, rowIds[1]!);
    expect(row.querySelector('[data-testid="dv-flat-row-menu"]')).toBeNull();
    const target = row.querySelector(OPENER) ?? row;
    fire(target, 'auxclick', { button: 1 });
    fire(target, 'contextmenu', { button: 2 });
    await settle();
    expect(items()).toEqual([]);
    expect(open).not.toHaveBeenCalled();
  });

  test.each(MODES)('text selected in a %s keeps « Copy »', async mode => {
    const { block, rowIds } = await setup(mode);
    const words = rowOf(block, mode, rowIds[1]!).querySelector(
      '[data-v-text="true"]'
    )!;
    const selection = document.getSelection()!;
    const rightClick = () => {
      fire(words, 'pointerdown', { button: 2 });
      // A Mac selects the word under the pointer before it asks for a menu.
      if (selection.isCollapsed) selection.selectAllChildren(words);
      return fire(words, 'contextmenu', { button: 2 }).defaultPrevented;
    };
    selection.selectAllChildren(words);
    expect(rightClick()).toBe(false);
    expect(items()).toEqual([]);

    selection.removeAllRanges();
    expect(rightClick()).toBe(true);
  });

  test('the menu gives the focus back, and leaves with its row', async () => {
    const { block, rowIds } = await setup('gallery');
    const row = rowOf(block, 'gallery', rowIds[1]!);
    const more = row.querySelector<HTMLElement>(
      '[data-testid="dv-flat-row-menu"]'
    )!;
    // Shown under the pointer, which the menu's backdrop then takes.
    await userEvent.hover(row);
    await userEvent.click(more);
    await settle();
    expect(document.activeElement).not.toBe(more);
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(items()).toEqual([]);
    expect(document.activeElement).toBe(more);

    more.click();
    await settle();
    expect(items()).toHaveLength(2);
    row.remove();
    await settle();
    expect(items()).toEqual([]);
  });

  describe('on a phone', () => {
    const LONG_PRESS_MS = 700;

    const mountPhone = async (mode: 'table' | 'kanban') => {
      const database = await setup(mode);
      const view = database.block.dataSource.viewManager.viewGet(`${mode}-1`)!;
      const { root } = database.block.querySelector<
        HTMLElement & { logic: { root: unknown } }
      >(mode === 'table' ? 'dv-table-view-ui' : 'dv-kanban-view-ui')!.logic;
      const Logic = view.meta.renderer.mobileLogic!(view) as unknown as new (
        root: unknown,
        view: unknown
      ) => unknown;
      const ui = document.createElement(
        `mobile-data-view-${mode}-ui`
      ) as HTMLElement & { logic: unknown };
      ui.logic = new Logic(root, view);
      document.querySelector('editor-host')!.append(ui);
      const stop = cleanup!;
      cleanup = () => {
        ui.remove();
        stop();
      };
      await settle();
      return { ...database, ui };
    };

    const expectModesOf = async (
      rowId: string,
      open: ReturnType<typeof vi.fn>
    ) => {
      expect(items().map(item => item.dataset.testid ?? '')).toEqual([
        'open-in-side-peek',
        'open-in-new-tab',
      ]);
      items()[1]!.click();
      await settle();
      expect(open.mock.calls).toMatchObject([[{ docId: rowId, newTab: true }]]);
    };

    test('a long press on a row lists them, not on a link', async () => {
      const { ui, rowIds, open } = await mountPhone('table');
      const [first, second] = ui.querySelectorAll('mobile-table-row');
      const touch = { pointerType: 'touch' };
      const links = first!.querySelectorAll('span[data-open-doc]');
      expect(links).toHaveLength(2);
      for (const link of links) {
        fire(link, 'pointerdown', touch);
        await wait(LONG_PRESS_MS);
        expect(items()).toEqual([]);
      }
      fire(second!, 'pointerdown', touch);
      await wait(LONG_PRESS_MS);
      await expectModesOf(rowIds[1]!, open);
    });

    test('the « ⋯ » of a card lists them', async () => {
      const { ui, rowIds, open } = await mountPhone('kanban');
      const card = ui.querySelectorAll('mobile-kanban-card')[1]!;
      const ops = card.querySelectorAll<HTMLElement>('.mobile-card-op');
      ops[ops.length - 1]!.click();
      await settle();
      await expectModesOf(rowIds[1]!, open);
    });
  });
});
