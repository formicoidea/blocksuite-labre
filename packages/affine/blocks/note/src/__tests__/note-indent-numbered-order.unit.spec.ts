/**
 * Numbered list order after a note-level indent / dedent — issue #765,
 * upstream AFFiNE#15968.
 *
 * Tab and Shift+Tab on a list item go through the list block's own commands,
 * which renumber. The note's generic `indentBlock` / `dedentBlock` (selected
 * blocks, Shift+Tab to root, any flavour) moved the blocks and left `order`
 * as it was: indenting the second of 1/2/3 drew 1, 2 (child), 3 instead of
 * 1, 1 (child), 2, and dedenting it back kept the stale numbers. Both
 * commands now renumber the moved block and the series it left.
 *
 * The commands run on a real in-memory store; `std` is reduced to what they
 * read (the store, and `command.exec` for the to-root variant).
 */
import {
  type ListBlockModel,
  ListBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import type { Command } from '@labre/std';
import { type Store, Text } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { describe, expect, it } from 'vitest';

import { dedentBlock } from '../commands/dedent-block.js';
import { dedentBlocksToRoot } from '../commands/dedent-blocks-to-root.js';
import { indentBlock } from '../commands/indent-block.js';

/** The orders of an unbroken series of three items. */
const SERIES = [1, 2, 3];
/** The second item indented under the first: it restarts, the third follows the first. */
const SECOND_INDENTED = [1, 1, 2];

/**
 * A note holding the numbered list 1, 2, 3, or, `indented`, its second item
 * already under the first and numbered as such (1, 1, 2): the dedent cases
 * start from a correct document, not from the indent under test.
 */
function numberedList(indented = false) {
  const workspace = new TestWorkspace({
    id: 'note-indent-numbered-order',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  workspace.meta.initialize();
  const store = workspace.createDoc('doc0').getStore({
    id: 'doc0',
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      ParagraphBlockSchemaExtension,
      ListBlockSchemaExtension,
    ],
  });
  let ids: string[] = [];
  store.load(() => {
    const root = store.addBlock('affine:page', {});
    const note = store.addBlock('affine:note', {}, root);
    const seed = indented ? SECOND_INDENTED : SERIES;
    ids = SERIES.map((n, i) =>
      store.addBlock(
        'affine:list',
        { type: 'numbered', order: seed[i], text: new Text(`item ${n}`) },
        note
      )
    );
    const [first, second] = ids.map(id => store.getModelById(id));
    if (indented && first && second) store.moveBlocks([second], first);
  });
  return { store, ids };
}

function run<T extends object>(store: Store, command: Command<T>, input: T) {
  const std = {
    store,
    command: {
      exec: <U extends object>(cmd: Command<U>, args: U) =>
        cmd({ ...args, std } as never, () => {}),
    },
  };
  command({ ...input, std } as never, () => {});
}

function orders(store: Store, ids: string[]) {
  return ids.map(
    id => (store.getBlock(id)?.model as ListBlockModel).props.order
  );
}

describe('note indent / dedent of a numbered list item', () => {
  it('indent restarts the moved item and renumbers the series it left', () => {
    const { store, ids } = numberedList();
    const [first, second] = ids;
    run(store, indentBlock, { blockId: second });
    expect(store.getParent(second)?.id).toBe(first);
    expect(orders(store, ids)).toEqual(SECOND_INDENTED);
  });

  it('dedent puts the item back in the series', () => {
    const { store, ids } = numberedList(true);
    const [, second] = ids;
    run(store, dedentBlock, { blockId: second });
    expect(orders(store, ids)).toEqual(SERIES);
  });

  it('dedent to root renumbers through the same command', () => {
    const { store, ids } = numberedList(true);
    const [, second] = ids;
    run(store, dedentBlocksToRoot, { blockIds: [second] });
    expect(orders(store, ids)).toEqual(SERIES);
  });
});
