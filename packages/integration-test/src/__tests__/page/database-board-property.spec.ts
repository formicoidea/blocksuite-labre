import {
  DatabaseBlockDataSource,
  databaseViewInitTemplate,
} from '@labre/affine/blocks/database';
import { runViewAction } from '@labre/affine/host-panels';
import type { DatabaseBlockModel } from '@labre/affine/model';
import type { BlockStdScope } from '@labre/std';
import type { ExtensionType, Store } from '@labre/store';
import { Text } from '@labre/store';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/**
 * GUARD — a board over a database with nothing but text to group by makes the
 * property it needs (ADR 0035, amendment of 2026-12-25), from the real menus
 * of a native database. The gestures over a host's sources are held by
 * `database/editor/src/__tests__/board-property.unit.spec.ts`.
 *
 * What it would have caught:
 * - a new board, or a table turned into one, with a column per page title;
 * - the property and the view taking two undo steps, or an undo leaving one of
 *   them, on a database that has had a mini app view too (its views are
 *   updated in place);
 * - a second property for a second board;
 * - a property made for a board that keeps the grouping of its table, or by
 *   opening a stored board that is grouped by title.
 */

type DatabasePage = HTMLElement & {
  store: Store;
  extensions: ExtensionType[];
  hostBlockId: string;
  std: BlockStdScope | undefined;
};

let cleanup: (() => void) | undefined;

afterEach(() => {
  vi.restoreAllMocks();
  document.querySelectorAll('affine-menu').forEach(menu => menu.remove());
  cleanup?.();
  cleanup = undefined;
});

const byTitle = { type: 'groupBy', columnId: 'title', name: 'text' };

async function open(view: object, block: object = {}) {
  const leave = await setupEditor('page');
  const note = doc.addBlock('affine:note', {}, doc.root!.id);
  const id = doc.addBlock(
    'affine:database',
    {
      title: new Text('Portfolio'),
      ...block,
      views: [
        {
          id: 'v1',
          name: 'First',
          columns: [],
          filter: { type: 'group', op: 'and', conditions: [] },
          header: { titleColumn: 'title', iconColumn: 'type' },
          groupProperties: [],
          ...view,
        },
      ],
    } as never,
    note
  );
  const model = doc.getModelById(id) as DatabaseBlockModel;
  doc.addBlock('affine:paragraph', { text: new Text('A page') }, model);
  const app = window.editor.parentElement!;
  const extensions = window.editor.pageSpecs;
  window.editor.remove();
  const page = document.createElement('affine-database-page') as DatabasePage;
  page.style.height = '600px';
  Object.assign(page, { store: doc, extensions, hostBlockId: id });
  app.append(page);
  cleanup = () => {
    page.remove();
    leave();
  };
  await wait(200);
  doc.resetHistory();
  return { page, model };
}

const click = async (selector: string, text = '') => {
  const target = [...document.querySelectorAll<HTMLElement>(selector)].find(
    element => element.textContent?.includes(text)
  );
  expect(target, `${selector} ${text}`).toBeTruthy();
  target!.click();
  await wait(200);
};
const addBoard = async () => {
  await click('[data-testid="database-add-view-button"]');
  await click('[data-testid="database-add-view-preset"]', 'Kanban');
};
const toBoard = async ({ page }: { page: DatabasePage }) => {
  await runViewAction(page.std!, 'database.view.layout');
  await wait(150);
  await click('[data-testid="dv-layout-picker"] .affine-menu-button', 'Kanban');
};

const steps = () => doc.history.undoManager.undoStack.length;
const read = ({ props }: DatabaseBlockModel) =>
  JSON.parse(JSON.stringify({ columns: props.columns, views: props.views }));

function expectBoard(model: DatabaseBlockModel, index: number) {
  const { columns, views } = read(model);
  expect(columns).toHaveLength(1);
  const [{ id, type, name, data }] = columns;
  expect([type, name]).toEqual(['select', 'Status']);
  expect(data.options.map((option: { value: string }) => option.value)).toEqual(
    ['To do', 'In progress', 'Done']
  );
  expect(views[index]).toMatchObject({
    mode: 'kanban',
    groupBy: { type: 'groupBy', columnId: id, name: 'select' },
  });
}

describe.each([
  ['', {}],
  [' that had a mini app view', { miniAppContents: {} }],
])('a database%s with nothing but its title', (_, block) => {
  test('a new board makes its property, in one step, and once', async () => {
    const { page, model } = await open({ mode: 'table' }, block);
    const before = read(model);
    await addBoard();
    expectBoard(model, 1);
    // Every page shows, in the group of those with no value.
    expect(page.querySelectorAll('affine-data-view-kanban-card').length).toBe(
      1
    );
    expect(model.props.cells).toEqual({});
    expect(steps()).toBe(1);
    doc.undo();
    expect(read(model)).toEqual(before);
    doc.redo();
    await wait(100);
    await addBoard();
    expectBoard(model, 1);
    expectBoard(model, 2);
  });

  test('a table turned into a board makes it too', async () => {
    // A host may close the undo step before each of its writes.
    const write = DatabaseBlockDataSource.prototype.propertyDataSet;
    vi.spyOn(
      DatabaseBlockDataSource.prototype,
      'propertyDataSet'
    ).mockImplementation(function (this: DatabaseBlockDataSource, ...args) {
      doc.captureSync();
      write.apply(this, args);
    });
    const opened = await open({ mode: 'table' }, block);
    const before = read(opened.model);
    await toBoard(opened);
    expectBoard(opened.model, 0);
    expect(steps()).toBe(1);
    doc.undo();
    expect(read(opened.model)).toEqual(before);
  });

  test('a table grouped by title keeps its grouping', async () => {
    const opened = await open({ mode: 'table', groupBy: byTitle }, block);
    await toBoard(opened);
    expect(read(opened.model)).toMatchObject({
      columns: [],
      views: [{ mode: 'kanban', groupBy: byTitle }],
    });
  });

  test('opening a board grouped by title writes nothing', async () => {
    const { model } = await open({ mode: 'kanban', groupBy: byTitle }, block);
    expect(steps()).toBe(0);
    expect(read(model)).toMatchObject({
      columns: [],
      views: [{ mode: 'kanban', groupBy: byTitle }],
    });
  });
});

test('a database created as a board has its property', async () => {
  cleanup = await setupEditor('page');
  const note = doc.addBlock('affine:note', {}, doc.root!.id);
  const model = doc.getModelById(
    doc.addBlock('affine:database', {}, note)
  ) as DatabaseBlockModel;
  const source = new DatabaseBlockDataSource(model);
  databaseViewInitTemplate(source, 'kanban', undefined, 1);
  source.dispose();
  expectBoard(model, 0);
});
