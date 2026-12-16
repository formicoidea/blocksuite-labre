import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel, RootBlockModel } from '@labre/affine/model';
import type { EditorHost } from '@labre/std';
import type { InlineEditor } from '@labre/std/inline';
import type { ExtensionType, Store } from '@labre/store';
import { Text } from '@labre/store';
import { html, type TemplateResult } from 'lit';
import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { pointerMoveTo } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **The page title of a database's full page writes nothing to the note**
 * (`<doc-title .bodyBlockId>`, ADR 0035 amendment of 2026-10-14, B13; labre
 * ADR-0046).
 *
 * The full page draws the database block alone; the document's note also
 * holds the schema blocks (`labre:sources`). The title's Enter split the
 * title into a first paragraph of that note and its ArrowDown created one,
 * paragraphs the page never draws, in front of what carries the sources:
 * the host had to swallow both keys in capture.
 *
 * What it would have caught:
 * - Enter or ArrowDown in the title adding a block (or writing anything)
 *   once the title names its body block;
 * - ArrowDown not handing the caret to that block (its first cell);
 * - Enter on a kanban, gallery or list doing nothing: it puts the first
 *   card's or row's title in editing, writing nothing (recette of 1.1; a
 *   table selects its first cell, as before);
 * - the default title losing its 0.48 behaviour: Enter adds a first
 *   paragraph, ArrowDown creates one when the note has no text block;
 * - Tab kept in the title of a base's full page, so the keyboard never
 *   reached the database's views bar and view toolbar (#678), or Shift+Tab
 *   from there not coming back to the title;
 * - Tab leaving the title of an ordinary document (the title keeps it, as
 *   upstream does and as its paragraphs keep it to indent).
 */

type DatabasePage = HTMLElement & {
  store: Store;
  extensions: ExtensionType[];
  hostBlockId: string;
  heading: HTMLElement | null;
};

type Title = HTMLElement & {
  doc: Store;
  titleActions?: () => TemplateResult;
  bodyBlockId: string | undefined;
  inlineEditor: InlineEditor | null;
};

let cleanup: (() => void) | undefined;

afterEach(() => {
  document.getSelection()?.removeAllRanges();
  cleanup?.();
  cleanup = undefined;
});

/** A note holding a database with one view and a row, as a base's document. */
function writeDatabaseNote(mode = 'table') {
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const hostId = doc.addBlock(
    'affine:database',
    { title: new Text('Portfolio') },
    noteId
  );
  const writer = new DatabaseBlockDataSource(
    doc.getModelById(hostId) as DatabaseBlockModel
  );
  writer.viewManager.viewAdd(mode);
  writer.rowAdd('end');
  writer.dispose();
  doc.resetHistory();
  return { noteId, hostId };
}

const titleText = () => (doc.root as RootBlockModel).props.title.toString();

const noteChildren = (noteId: string) =>
  doc.getModelById(noteId)!.children.map(child => child.id);

async function press(title: Title, key: string) {
  title.inlineEditor!.focusEnd();
  await wait(50);
  await userEvent.keyboard(key);
  await wait(100);
}

describe('<doc-title> on a database full page (bodyBlockId)', () => {
  let page: DatabasePage;
  let title: Title;
  let noteId = '';
  let hostId = '';
  let writes = 0;

  async function mount(mode = 'table') {
    cleanup = await setupEditor('page');
    ({ noteId, hostId } = writeDatabaseNote(mode));

    // As a host mounts it: the title as the page's heading, in its viewport.
    const app = window.editor.parentElement!;
    const extensions = window.editor.pageSpecs;
    window.editor.remove();
    title = document.createElement('doc-title') as Title;
    title.doc = doc;
    title.bodyBlockId = hostId;
    page = document.createElement('affine-database-page') as DatabasePage;
    page.style.height = '600px';
    page.store = doc;
    page.extensions = extensions;
    page.hostBlockId = hostId;
    page.heading = title;
    app.append(page);
    await wait(200);
    writes = 0;
    const watch = doc.slots.blockUpdated.subscribe(() => writes++);
    const previous = cleanup;
    cleanup = () => {
      watch.unsubscribe();
      page.remove();
      previous();
    };
  }

  test('Enter and ArrowDown add nothing and write nothing', async () => {
    await mount();
    const before = {
      root: doc.root!.children.map(child => child.id),
      note: noteChildren(noteId),
      title: titleText(),
    };
    for (const key of ['{Enter}', '{ArrowDown}', '{Enter}{Enter}']) {
      await press(title, key);
      expect(
        {
          root: doc.root!.children.map(child => child.id),
          note: noteChildren(noteId),
          title: titleText(),
        },
        key
      ).toEqual(before);
    }
    expect(writes, 'nothing written').toBe(0);
  });

  test('Tab leaves the title for the views bar, Shift+Tab comes back', async () => {
    await mount();
    await press(title, '{Tab}');
    // The database's first stop: the current view's tab, then "+" and the
    // view toolbar (`database-bars-keyboard.spec.ts`).
    const tab = page.querySelector<HTMLElement>(
      '[data-testid="database-view-tab"]'
    );
    await vi.waitFor(() => expect(document.activeElement).toBe(tab));

    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await vi.waitFor(() =>
      expect(title.contains(document.activeElement)).toBe(true)
    );
    expect(writes, 'nothing written').toBe(0);
  });

  test('ArrowDown hands the caret to the body block', async () => {
    await mount();
    await press(title, '{ArrowDown}');
    const std = page.querySelector<EditorHost>('editor-host')!.std;
    const held = std.selection.value.find(
      selection => selection.type === 'database'
    );
    expect(held?.blockId, 'a selection in the database').toBe(hostId);
    expect(title.inlineEditor!.getInlineRange()).toBe(null);
  });

  test('Enter on a kanban puts the first card title in editing', async () => {
    await mount('kanban');
    await press(title, '{Enter}');
    const std = page.querySelector<EditorHost>('editor-host')!.std;
    const held = std.selection.value.find(
      selection => selection.type === 'database'
    ) as { viewSelection?: Record<string, unknown> } | undefined;
    const rowId = doc.getModelById(hostId)!.children[0]!.id;
    expect(held?.viewSelection).toMatchObject({
      selectionType: 'cell',
      cardId: rowId,
      isEditing: true,
    });
    expect(writes, 'nothing written').toBe(0);
  });

  for (const mode of ['gallery', 'list']) {
    test(`Enter on a ${mode} puts the first row title in editing`, async () => {
      await mount(mode);
      await press(title, '{Enter}');
      const rowId = doc.getModelById(hostId)!.children[0]!.id;
      const row = [
        ...page.querySelectorAll<HTMLElement>(
          `dv-${mode}-view-ui [data-row-id]`
        ),
      ].find(element => element.dataset.rowId === rowId);
      expect(
        row?.querySelector('dv-standalone-cell[data-editing="true"]'),
        'the first title edits'
      ).not.toBeNull();
      expect(title.inlineEditor!.getInlineRange()).toBe(null);
      expect(writes, 'nothing written').toBe(0);
    });
  }
});

describe('<doc-title> without bodyBlockId (0.48)', () => {
  test('Enter adds a first paragraph to the note', async () => {
    cleanup = await setupEditor('page');
    const { noteId } = writeDatabaseNote();
    await wait(200);
    const title = window.editor.querySelector<Title>('doc-title')!;
    const before = noteChildren(noteId);
    await press(title, '{Enter}');
    const after = noteChildren(noteId);
    expect(after).toHaveLength(before.length + 1);
    expect(doc.getModelById(after[0]!)?.flavour).toBe('affine:paragraph');
  });

  test('Tab stays in the title', async () => {
    cleanup = await setupEditor('page');
    const { noteId } = writeDatabaseNote();
    const title = await vi.waitFor(() => {
      const element = window.editor.querySelector<Title>('doc-title');
      expect(element?.inlineEditor).toBeTruthy();
      return element!;
    });
    const before = { note: noteChildren(noteId), title: titleText() };
    await press(title, '{Tab}');
    expect(title.contains(document.activeElement), 'the focus').toBe(true);
    expect(title.inlineEditor!.getInlineRange(), 'the caret').not.toBe(null);
    expect({ note: noteChildren(noteId), title: titleText() }).toEqual(before);
  });

  test('Shift+Tab reveals and focuses the host action above an ordinary title', async () => {
    cleanup = await setupEditor('page');
    writeDatabaseNote();
    const title = await vi.waitFor(() => {
      const element = window.editor.querySelector<Title>('doc-title');
      expect(element?.inlineEditor).toBeTruthy();
      return element!;
    });
    await pointerMoveTo('.affine-page-viewport', 0.5, 0.9);
    await press(title, '{Shift>}{Tab}{/Shift}');
    expect(title.contains(document.activeElement)).toBe(true);

    title.titleActions = () => html`<button>Add icon</button>`;
    const actions = await vi.waitFor(() => {
      const row = title.querySelector<HTMLElement>('.doc-title-actions');
      expect(row?.querySelector('button')).toBeTruthy();
      expect(getComputedStyle(row!).opacity).toBe('0');
      return row!;
    });
    await press(title, '{Shift>}{Tab}{/Shift}');
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(actions.querySelector('button'));
      expect(getComputedStyle(actions).opacity).toBe('1');
    });
  });

  test('ArrowDown creates a paragraph when the note has no text block', async () => {
    cleanup = await setupEditor('page');
    const { noteId } = writeDatabaseNote();
    await wait(200);
    const title = window.editor.querySelector<Title>('doc-title')!;
    const before = noteChildren(noteId);
    await press(title, '{ArrowDown}');
    const after = noteChildren(noteId);
    expect(after).toHaveLength(before.length + 1);
    expect(doc.getModelById(after[0]!)?.flavour).toBe('affine:paragraph');
  });
});
