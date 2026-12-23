/**
 * « Create linked page » on a read-only document creates no page (#906).
 *
 * The gesture asks for a title, then creates the new document, then writes the
 * card and removes the blocks in this one. On a document that is read-only by
 * then, the store refused the last two steps after the first was done: a page
 * nobody linked stayed in the workspace, holding a copy of the blocks, under a
 * toast announcing the linked page. The title prompt stays open as long as the
 * person wants, so a lock has time to come; and `Mod-Shift-l` never asked, so
 * a document read-only from the start did it too.
 */
import { SurfaceBlockSchemaExtension } from '@labre/affine-block-surface';
import {
  EmbedLinkedDocBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  CHROME_NOTHING_CHANGED,
  NotificationProvider,
} from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';
import { type Slice, Text, toDraftModel } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { quickActionConfig } from '../quick-action';

afterEach(() => {
  vi.restoreAllMocks();
});

function openPage() {
  const workspace = new TestWorkspace({ id: 'linked-doc-readonly' });
  workspace.storeExtensions = [
    RootBlockSchemaExtension,
    SurfaceBlockSchemaExtension,
    NoteBlockSchemaExtension,
    ParagraphBlockSchemaExtension,
    EmbedLinkedDocBlockSchemaExtension,
  ];
  workspace.meta.initialize();
  const store = workspace.createDoc('page').getStore();
  let paragraphId = '';
  store.load(() => {
    const root = store.addBlock('affine:page', { title: new Text('') });
    const note = store.addBlock('affine:note', {}, root);
    paragraphId = store.addBlock(
      'affine:paragraph',
      { text: new Text('a') },
      note
    );
  });

  const paragraph = store.getModelById(paragraphId)!;
  const prompt = Promise.withResolvers<string | null>();
  const asked = vi.fn(() => prompt.promise);
  const notified = vi.fn();
  const said = vi.fn();
  const selected = {
    selectedModels: [paragraph],
    draftedModels: Promise.resolve([toDraftModel(paragraph)]),
  };
  const chain = { pipe: () => chain, run: () => [true, selected] };
  const std = {
    store,
    command: { chain: () => chain },
    selection: { clear: vi.fn() },
    clipboard: {
      sliceToSnapshot: (slice: Slice) =>
        store.getTransformer().sliceToSnapshot(slice),
      pasteBlockSnapshot: vi.fn(async () => undefined),
    },
    getOptional: (id: unknown) =>
      id === NotificationProvider
        ? { prompt: asked, notifyWithUndoAction: notified, toast: said }
        : null,
  } as unknown as BlockStdScope;

  const createLinkedDoc = () => quickActionConfig[0]!.action(std);
  return {
    workspace,
    store,
    paragraphId,
    prompt,
    asked,
    notified,
    said,
    createLinkedDoc,
    /** The page the card names. */
    newId: () =>
      (
        store.getBlocksByFlavour('affine:embed-linked-doc')[0]?.model.props as
          | { pageId: string }
          | undefined
      )?.pageId,
  };
}

/** Past the microtasks the gesture chains after the prompt's answer. */
const settled = () => new Promise(resolve => setTimeout(resolve));

describe('« Create linked page » (Mod-Shift-l) on a read-only document', () => {
  test('locked while the title is asked: no page, and it is said', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const page = openPage();
    try {
      page.createLinkedDoc();
      page.store.readonly = true;
      page.prompt.resolve('Title');
      await settled();

      expect.soft([...page.workspace.docs.keys()]).toEqual(['page']);
      expect.soft(page.notified).not.toHaveBeenCalled();
      expect.soft(page.said.mock.calls).toEqual([[CHROME_NOTHING_CHANGED[1]]]);
      expect.soft(page.store.getBlock(page.paragraphId)).toBeDefined();
    } finally {
      page.workspace.dispose();
    }
  });

  test('cancelled on a page locked meanwhile: nothing to say', async () => {
    const page = openPage();
    try {
      page.createLinkedDoc();
      page.store.readonly = true;
      page.prompt.resolve(null);
      await settled();

      expect.soft(page.said).not.toHaveBeenCalled();
      expect.soft([...page.workspace.docs.keys()]).toEqual(['page']);
    } finally {
      page.workspace.dispose();
    }
  });

  test('read-only from the start: no title asked', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const page = openPage();
    try {
      page.store.readonly = true;
      page.createLinkedDoc();
      page.prompt.resolve('Title');
      await settled();

      expect.soft(page.asked).not.toHaveBeenCalled();
      expect.soft([...page.workspace.docs.keys()]).toEqual(['page']);
    } finally {
      page.workspace.dispose();
    }
  });

  test('still writable: one page, its card in place of the block', async () => {
    const page = openPage();
    try {
      page.createLinkedDoc();
      page.prompt.resolve('Title');
      await settled();

      expect([...page.workspace.docs.keys()]).toEqual(['page', page.newId()]);
      expect(page.notified).toHaveBeenCalledTimes(1);
      expect(page.store.getBlock(page.paragraphId)).toBeUndefined();
      expect(
        page.store.getBlocksByFlavour('affine:embed-linked-doc')
      ).toHaveLength(1);
    } finally {
      page.workspace.dispose();
    }
  });
});
