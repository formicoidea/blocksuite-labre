/**
 * A page's card dropped from another document is a plain link there; moved
 * inside its document, it keeps its mark (ADR 0071).
 *
 * What it would have caught: the card kept `origin: true` in the document it was
 * dropped in, so that deleting it there sent the page to the trash once the page
 * had been moved under that document.
 */
import {
  EmbedLinkedDocBlockSchemaExtension,
  NoteBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import type { BlockStdScope } from '@labre/std';
import { Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { expect, test } from 'vitest';

import { newIdCrossDoc } from '../middleware/new-id-cross-doc.js';

test.each([
  ['another document', 'another-doc', true, false],
  ['another document, unmarked', 'another-doc', undefined, false],
  ['its own document', 'target', true, true],
])('dropped from %s', async (_, pageId, origin, expected) => {
  const workspace = new TestWorkspace({ id: 'dropped-card' });
  workspace.storeExtensions = [
    RootBlockSchemaExtension,
    NoteBlockSchemaExtension,
    EmbedLinkedDocBlockSchemaExtension,
  ];
  workspace.meta.initialize();
  const store = workspace.createDoc('target').getStore();
  let note = '';
  store.load(() => {
    const root = store.addBlock('affine:page', { title: new Text('p') });
    note = store.addBlock('affine:note', {}, root);
  });

  const std = { store, workspace } as unknown as BlockStdScope;
  await store.getTransformer([newIdCrossDoc(std)]).snapshotToSlice(
    {
      type: 'slice',
      workspaceId: workspace.id,
      pageId,
      content: [
        {
          type: 'block',
          id: 'card',
          flavour: 'affine:embed-linked-doc',
          props: { pageId: 'child', style: 'list', origin },
          children: [],
        },
      ],
    },
    store,
    note
  );

  const dropped = store
    .getModelsByFlavour('affine:embed-linked-doc')
    .map(({ props }) => (props as { origin?: boolean }).origin);
  expect(dropped).toEqual([expected]);
});
