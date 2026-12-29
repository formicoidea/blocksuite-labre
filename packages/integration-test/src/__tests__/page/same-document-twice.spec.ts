import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel, DocMode } from '@labre/affine/model';
import { AFFINE_TOOLBAR_WIDGET } from '@labre/affine/widgets/toolbar';
import { BlockSelection } from '@labre/std';
import type { ExtensionType, Store } from '@labre/store';
import { Text } from '@labre/store';
import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { TestAffineEditorContainer } from '../../index.js';
import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { snapshotPageState } from '../utils/page-state.js';
import { mountSecondEditor } from '../utils/second-editor.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **The same document in the page and in a side panel, both live** (ADR 0034,
 * amendment of 2026-12-29), as a host opens the current page beside itself.
 */

const SETTLE_MS = 300;
const PAGE_WIDTH = '540px';
/** Two shapes and the element that ties them; also a note split once. */
const THREE = 3;
const BOTH = 2;
const SHAPE_GAP = 200;

const WAYS: Record<string, () => Store> = {
  'one store': () => doc,
  'two stores': () => {
    const store = doc.doc.getStore({ id: 'side-panel' });
    store.load();
    return store;
  },
};

let page: TestAffineEditorContainer;
let panel: TestAffineEditorContainer;
let panelStore: Store;
let closePanel: () => void;
let cleanup: () => void;
let restorePage: () => void;
let noteId: string;
let firstId: string;
let secondId: string;
let errors: string[];

const settle = () => wait(SETTLE_MS);

const onError = (event: ErrorEvent) => {
  errors.push(`uncaught: ${event.message}`);
};
const onRejection = (event: PromiseRejectionEvent) => {
  errors.push(`unhandled: ${String(event.reason)}`);
};

beforeEach(async () => {
  errors = [];
  restorePage = snapshotPageState();
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  vi.spyOn(console, 'error').mockImplementation((...args) => {
    errors.push(args.map(String).join(' '));
  });
  cleanup = await setupEditor('page');
  page = window.editor;
  page.parentElement!.style.width = PAGE_WIDTH;
  noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  firstId = doc.addBlock(
    'affine:paragraph',
    { text: new Text('first') },
    noteId
  );
  secondId = doc.addBlock(
    'affine:paragraph',
    { text: new Text('second') },
    noteId
  );
  closePanel = () => {};
});

afterEach(() => {
  closePanel();
  cleanup();
  window.removeEventListener('error', onError);
  window.removeEventListener('unhandledrejection', onRejection);
  vi.restoreAllMocks();
  restorePage();
});

async function openPanel(
  way: string,
  mode: DocMode,
  extensions: ExtensionType[] = []
) {
  panelStore = WAYS[way]();
  const second = await mountSecondEditor(panelStore, mode, { extensions });
  panel = second.editor;
  closePanel = () => {
    second.unmount();
    if (panelStore !== window.doc) panelStore.dispose();
    closePanel = () => {};
  };
  doc.resetHistory();
  panelStore.resetHistory();
  await settle();
}

const block = (editor: TestAffineEditorContainer, id: string) =>
  editor.host!.querySelector<HTMLElement>(`[data-block-id="${id}"]`);

const textIn = (editor: TestAffineEditorContainer, id: string) =>
  block(editor, id)
    ?.querySelector('.inline-editor')
    ?.textContent?.replaceAll('​', '');

const texts = (id: string) => [textIn(page, id), textIn(panel, id)];

async function caretAtEnd(editor: TestAffineEditorContainer, id: string) {
  await userEvent.click(block(editor, id)!.querySelector('.inline-editor')!);
  await userEvent.keyboard('{End}');
  await settle();
}

async function type(keys: string) {
  await userEvent.keyboard(keys);
  await settle();
}

const caretIn = (editor: TestAffineEditorContainer) =>
  editor.contains(document.getSelection()?.anchorNode ?? null);

const toolbarShown = (editor: TestAffineEditorContainer) => {
  const widget = editor.std.view.getWidget(
    AFFINE_TOOLBAR_WIDGET,
    editor.doc.root!.id
  ) as (HTMLElement & { toolbar?: HTMLElement }) | null;
  return widget?.toolbar?.dataset.open !== undefined;
};

const UNDO = '{Control>}z{/Control}';

describe.each(Object.keys(WAYS))('%s: page behind, page in the panel', way => {
  beforeEach(() => openPanel(way, 'page'));

  test('an edit in one shows in the other', async () => {
    await caretAtEnd(panel, firstId);
    await type('-panel');
    expect(texts(firstId)).toEqual(['first-panel', 'first-panel']);
    await caretAtEnd(page, secondId);
    await type('-page');
    expect(texts(secondId)).toEqual(['second-page', 'second-page']);
    expect(errors).toEqual([]);
  });

  test('the caret, the selection and the keyboard stay in the focused one', async () => {
    await caretAtEnd(panel, firstId);
    await type('a');
    expect(caretIn(panel), 'caret in the panel').toBe(true);
    expect(panel.std.event.active).toBe(true);
    expect(page.std.event.active).toBe(false);
    await caretAtEnd(page, secondId);
    await type('b{Enter}c');
    expect(caretIn(page), 'caret in the page').toBe(true);
    expect(page.std.event.active).toBe(true);
    expect(panel.std.event.active).toBe(false);
    expect(doc.getModelById(noteId)!.children).toHaveLength(THREE);
    expect(texts(firstId)).toEqual(['firsta', 'firsta']);
    expect(errors).toEqual([]);
  });

  // The selection lives on the store: the reason to give the panel its own.
  test('a selection made in one is made in the other only on a shared store', async () => {
    const { selection } = panel.std;
    selection.setGroup('note', [
      selection.create(BlockSelection, { blockId: firstId }),
    ]);
    await settle();
    expect(page.std.selection.value).toHaveLength(way === 'one store' ? 1 : 0);
  });

  test('Backspace on a selected block deletes it once', async () => {
    await caretAtEnd(panel, firstId);
    await type('{Escape}');
    expect(panel.std.selection.filter(BlockSelection)).toHaveLength(1);
    await type('{Backspace}');
    expect(doc.getModelById(firstId)).toBeNull();
    expect(doc.getModelById(secondId)).not.toBeNull();
    expect(block(page, firstId)).toBeNull();
    expect(block(panel, firstId)).toBeNull();
    expect(errors).toEqual([]);
  });

  test('one slash menu, for the focused one', async () => {
    await caretAtEnd(panel, secondId);
    await type('{Enter}/');
    const menus = document.querySelectorAll('affine-slash-menu');
    expect(menus).toHaveLength(1);
    await type('heading 1{Enter}');
    const headed = doc.getModelById(noteId)!.children.at(-1)!;
    expect((headed.props as { type?: string }).type).toBe('h1');
    expect(headed.text?.toString()).toBe('');
    expect(caretIn(panel)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('one format toolbar, of the focused one', async () => {
    await caretAtEnd(panel, firstId);
    await type('{Shift>}{Home}{/Shift}');
    expect(toolbarShown(panel)).toBe(true);
    expect(toolbarShown(page)).toBe(false);
  });

  test('an undo undoes one gesture, once', async () => {
    await caretAtEnd(panel, firstId);
    await type('1');
    panelStore.captureSync();
    await type('2');
    expect(texts(firstId)).toEqual(['first12', 'first12']);
    await type(UNDO);
    expect(texts(firstId)).toEqual(['first1', 'first1']);
    await type(UNDO);
    expect(texts(firstId)).toEqual(['first', 'first']);
    await type(UNDO);
    expect(texts(firstId)).toEqual(['first', 'first']);
    expect(errors).toEqual([]);
  });

  test('undone in the panel, not undone again from the page', async () => {
    await caretAtEnd(page, secondId);
    await type('-page');
    await caretAtEnd(panel, firstId);
    doc.captureSync();
    panelStore.captureSync();
    await type('-panel');
    await type(UNDO);
    expect(texts(firstId)).toEqual(['first', 'first']);
    expect(texts(secondId)).toEqual(['second-page', 'second-page']);
    await caretAtEnd(page, secondId);
    await type(UNDO);
    expect(texts(firstId)).toEqual(['first', 'first']);
    expect(texts(secondId)).toEqual(['second', 'second']);
    expect(errors).toEqual([]);
  });

  test('a deletion undone in the panel is not brought back twice', async () => {
    await caretAtEnd(panel, firstId);
    await type('{Escape}');
    await type('{Backspace}');
    await type(UNDO);
    expect(texts(firstId)).toEqual(['first', 'first']);
    await caretAtEnd(page, secondId);
    await type(UNDO);
    expect(doc.getModelById(noteId)!.children).toHaveLength(BOTH);
    expect(texts(firstId)).toEqual(['first', 'first']);
    expect(errors).toEqual([]);
  });

  test('closing the panel leaves the page working', async () => {
    await caretAtEnd(panel, firstId);
    await type('-panel');
    closePanel();
    await settle();
    await caretAtEnd(page, secondId);
    await type('-page');
    expect(textIn(page, firstId)).toBe('first-panel');
    expect(textIn(page, secondId)).toBe('second-page');
    await type(UNDO);
    expect(textIn(page, secondId)).toBe('second');
    await type('{Enter}/');
    expect(document.querySelectorAll('affine-slash-menu')).toHaveLength(1);
    await type('{Escape}');
    expect(errors).toEqual([]);
  });
});

describe.each(Object.keys(WAYS))(
  '%s: page behind, canvas in the panel',
  way => {
    beforeEach(() => openPanel(way, 'edgeless'));

    const canvas = () => getDocRootBlock(panelStore, panel, 'edgeless');
    const surface = () => canvas().gfx.surface!;
    const addShape = (x: number) =>
      surface().addElement({
        type: 'shape',
        shapeType: 'rect',
        xywh: `[${x},300,80,60]`,
      });

    test('an edit in one shows in the other', async () => {
      await caretAtEnd(page, firstId);
      await type('-page');
      expect(texts(firstId)).toEqual(['first-page', 'first-page']);
      expect(caretIn(page)).toBe(true);
      expect(errors).toEqual([]);
    });

    test('letters typed in the page never reach the canvas under the pointer', async () => {
      const tool = canvas().gfx.tool.currentToolName$.peek();
      await caretAtEnd(page, firstId);
      await userEvent.hover(panel.host!);
      await type('stm');
      expect(texts(firstId)).toEqual(['firststm', 'firststm']);
      expect(canvas().gfx.tool.currentToolName$.peek()).toBe(tool);
      expect(errors).toEqual([]);
    });

    test('Delete on the canvas: the shape and its connector go, one undo', async () => {
      const from = addShape(0);
      const to = addShape(SHAPE_GAP);
      const link = surface().addElement({
        type: 'connector',
        source: { id: from },
        target: { id: to },
      });
      await settle();
      doc.resetHistory();
      panelStore.resetHistory();
      const count = () => surface().elementModels.length;
      expect(count()).toBe(THREE);
      panel.host!.focus();
      canvas().gfx.selection.set({ elements: [from, link], editing: false });
      await settle();
      await type('{Delete}');
      expect(count()).toBe(1);
      expect(block(page, firstId), 'the page keeps its text').not.toBeNull();
      await type(UNDO);
      expect(count()).toBe(THREE);
      expect(panelStore.canUndo).toBe(false);
      expect(errors).toEqual([]);
    });

    test('a group emptied on the canvas goes once', async () => {
      const ids = [addShape(0), addShape(SHAPE_GAP)];
      surface().addElement({
        type: 'group',
        children: Object.fromEntries(ids.map(id => [id, true])),
        title: 'Group',
      });
      await settle();
      doc.resetHistory();
      panelStore.resetHistory();
      let writes = 0;
      const count = () => writes++;
      doc.spaceDoc.on('update', count);
      ids.forEach(id => surface().deleteElement(id));
      await settle();
      doc.spaceDoc.off('update', count);
      expect(surface().elementModels).toHaveLength(0);
      expect(errors).toEqual([]);
      // Two deletions and the group's: the second store's cascade writes none.
      expect(writes).toBe(THREE);
      panelStore.undo();
      expect(surface().elementModels).toHaveLength(THREE);
      expect(errors).toEqual([]);
    });

    test('closing the canvas leaves the page working', async () => {
      closePanel();
      await settle();
      await caretAtEnd(page, secondId);
      await type('-page');
      expect(textIn(page, secondId)).toBe('second-page');
      expect(errors).toEqual([]);
    });
  }
);

describe.each(Object.keys(WAYS))('%s: a base page twice', way => {
  type DatabasePage = HTMLElement & {
    store: Store;
    extensions: ExtensionType[];
    hostBlockId: string;
  };

  test('a row added in one shows in the other, one undo removes it', async () => {
    const hostId = doc.addBlock(
      'affine:database',
      { title: new Text('Portfolio') },
      noteId
    );
    const writer = new DatabaseBlockDataSource(
      doc.getModelById(hostId) as DatabaseBlockModel
    );
    writer.viewManager.viewAdd('table');
    writer.rowAdd('end');
    writer.dispose();
    const extensions = page.pageSpecs;
    page.remove();
    const other = WAYS[way]();
    doc.resetHistory();
    other.resetHistory();
    const mount = (store: Store) => {
      const element = document.createElement(
        'affine-database-page'
      ) as DatabasePage;
      Object.assign(element, { store, extensions, hostBlockId: hostId });
      element.style.height = '360px';
      document.body.append(element);
      return element;
    };
    const [behind, beside] = [mount(doc), mount(other)];
    try {
      await settle();
      const rows = () =>
        [behind, beside].map(
          element =>
            element.querySelectorAll('data-view-table-row, affine-database-row')
              .length
        );
      const before = rows();
      expect(before[0]).toBeGreaterThan(0);
      expect(before[1]).toBe(before[0]);

      const add = new DatabaseBlockDataSource(
        other.getModelById(hostId) as DatabaseBlockModel
      );
      add.rowAdd('end');
      add.dispose();
      await settle();
      expect(rows()).toEqual(before.map(count => count + 1));
      other.undo();
      await settle();
      expect(rows()).toEqual(before);

      beside.remove();
      if (other !== doc) other.dispose();
      const again = new DatabaseBlockDataSource(
        doc.getModelById(hostId) as DatabaseBlockModel
      );
      again.rowAdd('end');
      again.dispose();
      await settle();
      expect(rows()[0]).toBe(before[0] + 1);
      expect(errors).toEqual([]);
    } finally {
      behind.remove();
      beside.remove();
    }
  });
});
