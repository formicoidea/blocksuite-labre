/**
 * `Mod-Shift-l`, bound by the root block, asks for the title of the page.
 *
 * The handler read its `doc` constant in the filter written above the
 * declaration: any selected block threw a ReferenceError. The note block binds
 * the same keys and is served first, clearing the selection, so the throw only
 * showed where no note answers.
 */
import {
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import { NotificationProvider } from '@labre/affine-shared/services';
import type { BlockComponent } from '@labre/std';
import { Text, toDraftModel } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { expect, test, vi } from 'vitest';

import { PageKeyboardManager } from '../keyboard/keyboard-manager.js';

test('asks for a title when a block of a note is selected', () => {
  const workspace = new TestWorkspace({ id: 'create-linked-doc-hotkey' });
  workspace.storeExtensions = [
    RootBlockSchemaExtension,
    NoteBlockSchemaExtension,
    ParagraphBlockSchemaExtension,
  ];
  workspace.meta.initialize();
  try {
    const store = workspace.createDoc('page').getStore();
    let paragraphId = '';
    store.load(() => {
      const root = store.addBlock('affine:page', { title: new Text('') });
      const note = store.addBlock('affine:note', {}, root);
      paragraphId = store.addBlock('affine:paragraph', {}, note);
    });
    const paragraph = store.getModelById(paragraphId)!;
    const chain = {
      pipe: () => chain,
      run: () => [
        true,
        {
          selectedModels: [paragraph],
          draftedModels: Promise.resolve([toDraftModel(paragraph)]),
        },
      ],
    };
    const prompt = vi.fn(async () => null);
    let keymap: Record<string, () => void> = {};
    const root = {
      store,
      host: { store },
      std: {
        store,
        command: { chain: () => chain },
        getOptional: (id: unknown) =>
          id === NotificationProvider ? { prompt } : null,
      },
      bindHotKey: (bound: Record<string, () => void>) => {
        keymap = bound;
      },
    } as unknown as BlockComponent;
    new PageKeyboardManager(root);

    keymap['Mod-Shift-l']!();

    expect(prompt).toHaveBeenCalledTimes(1);
  } finally {
    workspace.dispose();
  }
});
