/**
 * « Turn into linked page » keeps the blocks in their order.
 *
 * Each block was pasted in the new page without waiting for the one before: a
 * block with children takes longer to come in, so A with three children, B, C
 * became B, C, A. The real page editor, whose clipboard does the pasting.
 */
import { convertSelectedBlocksToLinkedDoc } from '@labre/affine-block-embed';
import { type BlockModel, Text, toDraftModel } from '@labre/store';
import { expect, test, vi } from 'vitest';

import { FileServer, mountPage } from './utils/mounted-page.js';

type Outline = [text: string | undefined, children: Outline[]];
const outline = ({ text, children }: BlockModel): Outline => [
  text?.toString(),
  children.map(outline),
];

test('a block with children stays before the ones that follow it', async () => {
  const { std, store, paragraph, leave } = await mountPage(new FileServer());
  try {
    const note = store.getParent(paragraph.id)!;
    const line = (text: string, parent: string) =>
      store.addBlock('affine:paragraph', { text: new Text(text) }, parent);
    const a = line('A', note.id);
    ['1', '2', '3'].forEach(text => line(text, a));
    const selected = [a, line('B', note.id), line('C', note.id)].map(id =>
      toDraftModel(store.getModelById(id)!)
    );

    const linked = await convertSelectedBlocksToLinkedDoc(
      std,
      store,
      selected,
      'Title'
    );
    const page = () => linked!.root!.children.at(-1)!.children.map(outline);
    await vi.waitFor(() => expect(page()).toHaveLength(3), {
      timeout: 5_000,
    });
    expect(page()).toEqual([
      [
        'A',
        [
          ['1', []],
          ['2', []],
          ['3', []],
        ],
      ],
      ['B', []],
      ['C', []],
    ]);
  } finally {
    leave();
  }
});
