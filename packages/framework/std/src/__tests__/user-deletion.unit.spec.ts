import type { Store } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as Y from 'yjs';

import {
  runUserDeletion,
  type UserDeletion,
  UserDeletionProvider,
  type UserDeletionService,
} from '../extension/user-deletion.js';
import type { BlockStdScope } from '../scope/index.js';
import {
  HeadingBlockSchemaExtension,
  NoteBlockSchemaExtension,
  RootBlockSchemaExtension,
  SurfaceBlockSchemaExtension,
} from './test-schema.js';

/**
 * The seam that tells the host "the user deleted these blocks" (ADR 0071).
 *
 * What it would have caught:
 * - a deletion told twice (one gesture calling another), block by block, or
 *   without the blocks nested in what was selected;
 * - a block that only changed places during the gesture reported as deleted;
 * - an editor without a provider that behaves differently, an extra undo step
 *   included;
 * - the host's `undo` / `redo` lost after the first undo, or run by the
 *   `restore` the host itself asked for;
 * - a `restore` that takes later edits with it, or that a redo undoes;
 * - a `restore` that writes a block no parent holds, or puts one under two
 *   parents, because a peer deleted or moved something in the meantime.
 */

let store: Store;
let ids: { root: string; note: string; first: string; second: string };
let seq = 0;

beforeEach(() => {
  const workspace = new TestWorkspace({ id: `user-deletion-${seq++}` });
  workspace.meta.initialize();
  store = workspace.createDoc('home').getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      HeadingBlockSchemaExtension,
      SurfaceBlockSchemaExtension,
    ],
  });
  store.load(() => {
    const root = store.addBlock('test:page');
    const note = store.addBlock('test:note', {}, root);
    ids = {
      root,
      note,
      first: store.addBlock('test:heading', { type: 'h1' }, note),
      second: store.addBlock('test:heading', { type: 'h2' }, note),
    };
  });
  store.resetHistory();
});

function stdWith(service?: UserDeletionService) {
  return {
    store,
    getOptional: (id: unknown) =>
      id === UserDeletionProvider ? (service ?? null) : null,
  } as unknown as BlockStdScope;
}

/** A host that keeps what it was told and what the history ran. */
function host() {
  const told: UserDeletion[] = [];
  const ran: string[] = [];
  const std = stdWith({
    onDelete: deletion => {
      told.push(deletion);
      return { undo: () => ran.push('undo'), redo: () => ran.push('redo') };
    },
  });
  return { std, told, ran };
}

/** What another writer does to its own copy, then sends. */
function fromPeer(write: (blocks: Y.Map<Y.Map<unknown>>) => void) {
  const { spaceDoc } = store.doc;
  const peer = new Y.Doc();
  Y.applyUpdate(peer, Y.encodeStateAsUpdate(spaceDoc));
  return () => {
    peer.transact(() => write(peer.getMap('blocks')));
    Y.applyUpdate(spaceDoc, Y.encodeStateAsUpdate(peer), 'remote');
  };
}

const childrenOf = (block: Y.Map<unknown>) =>
  block.get('sys:children') as Y.Array<string>;

function drop(blocks: Y.Map<Y.Map<unknown>>, id: string) {
  blocks.forEach(block => {
    const at = childrenOf(block).toArray().indexOf(id);
    if (at >= 0) childrenOf(block).delete(at);
  });
}

/** Every parent that holds the block, once per place. */
const parentsOf = (id: string) => {
  const parents: string[] = [];
  (store.doc.yBlocks as unknown as Y.Map<Y.Map<unknown>>).forEach(
    (block, parent) =>
      childrenOf(block).forEach(child => {
        if (child === id) parents.push(parent);
      })
  );
  return parents;
};

const headings = () =>
  store.getModelsByFlavour('test:heading').map(model => model.id);

describe('what the host is told', () => {
  test('one call for the gesture, nested blocks and their props included', () => {
    const { std, told } = host();
    runUserDeletion(std, () => store.deleteBlock(ids.note));

    expect(told).toHaveLength(1);
    expect(told[0].store).toBe(store);
    expect(
      told[0].blocks
        .map(({ id, flavour, props }) => [id, flavour, props.type])
        .sort()
    ).toEqual(
      [
        [ids.note, 'test:note', undefined],
        [ids.first, 'test:heading', 'h1'],
        [ids.second, 'test:heading', 'h2'],
      ].sort()
    );
  });

  test('a gesture inside another is the same one', () => {
    const { std, told } = host();
    runUserDeletion(std, () => {
      runUserDeletion(std, () => store.deleteBlock(ids.first));
      store.deleteBlock(ids.second);
    });
    expect(told).toHaveLength(1);
    expect(told[0].blocks.map(({ id }) => id)).toEqual([ids.first, ids.second]);
  });

  test('nothing when the gesture deleted nothing, or outside a gesture', () => {
    const { std, told } = host();
    runUserDeletion(std, () => {
      store.addBlock('test:heading', {}, ids.note);
    });
    store.deleteBlock(ids.first);
    store.undo();
    store.redo();
    expect(told).toEqual([]);
  });

  test('not a block that another writer removes, nor one that moves', () => {
    const { std, told } = host();
    const { spaceDoc } = store.doc;
    const peer = new Y.Doc();
    Y.applyUpdate(peer, Y.encodeStateAsUpdate(spaceDoc));
    peer.transact(() => {
      const blocks = peer.getMap<Y.Map<unknown>>('blocks');
      (blocks.get(ids.note)!.get('sys:children') as Y.Array<string>).delete(1);
      blocks.delete(ids.second);
    });
    runUserDeletion(std, () => {
      Y.applyUpdate(spaceDoc, Y.encodeStateAsUpdate(peer), 'remote');
      expect(store.hasBlock(ids.second)).toBe(false);
      const other = store.addBlock('test:note', {}, ids.root);
      store.moveBlocks(
        [store.getBlock(ids.first)!.model],
        store.getBlock(other)!.model
      );
      store.deleteBlock(ids.note);
    });
    expect(told.map(({ blocks }) => blocks.map(({ id }) => id))).toEqual([
      [ids.note],
    ]);
  });
});

test('without a provider the gesture runs, in the undo step it would have', () => {
  const std = stdWith();
  store.updateBlock(store.getBlock(ids.second)!.model, { type: 'h4' });
  runUserDeletion(std, () => store.deleteBlock(ids.first));
  expect(headings()).toEqual([ids.second]);
  expect(store.history.undoManager.undoStack).toHaveLength(1);
});

describe('what rides on the undo step', () => {
  test('undo and redo run the host’s, every time', () => {
    const { std, ran } = host();
    runUserDeletion(std, () => store.deleteBlock(ids.first));

    store.undo();
    expect(headings()).toContain(ids.first);
    store.redo();
    expect(headings()).not.toContain(ids.first);
    store.undo();
    expect(ran).toEqual(['undo', 'redo', 'undo']);
  });

  test('the edits around the gesture are other steps', () => {
    const { std, ran } = host();
    const type = () =>
      (store.getBlock(ids.second)!.model.props as { type: string }).type;
    store.updateBlock(store.getBlock(ids.second)!.model, { type: 'before' });
    runUserDeletion(std, () => store.deleteBlock(ids.first));
    store.updateBlock(store.getBlock(ids.second)!.model, { type: 'after' });

    store.undo();
    expect([type(), ran]).toEqual(['before', []]);
    store.undo();
    expect([type(), ran]).toEqual(['before', ['undo']]);
  });

  test('a host that throws breaks neither the gesture nor the history', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    runUserDeletion(
      stdWith({
        onDelete: () => ({
          undo: () => {
            throw new Error('undo');
          },
        }),
      }),
      () => store.deleteBlock(ids.first)
    );
    store.undo();
    store.redo();
    store.undo();
    expect(headings()).toContain(ids.first);

    runUserDeletion(
      stdWith({
        onDelete: () => {
          throw new Error('told');
        },
      }),
      () => store.deleteBlock(ids.first)
    );
    expect(headings()).not.toContain(ids.first);
    expect(error).toHaveBeenCalledTimes(3);
  });
});

test.each(['before it', 'inside a captureOnce, before it'])(
  'what code deletes at the end of the step %s is not the user’s',
  where => {
    const { std, told } = host();
    const gesture = () => {
      store.updateBlock(store.getBlock(ids.second)!.model, { type: 'h3' });
      // What the change before entails (ADR 0072), still waiting.
      store.beforeCapture(() => store.deleteBlock(ids.second));
      runUserDeletion(std, () => store.deleteBlock(ids.first));
    };
    if (where === 'before it') gesture();
    else store.captureOnce(gesture);
    expect(told.map(({ blocks }) => blocks.map(({ id }) => id))).toEqual([
      [ids.first],
    ]);
    store.undo();
    expect(store.hasBlock(ids.first)).toBe(true);
    expect(store.hasBlock(ids.second), 'in the step before').toBe(false);
  }
);

describe('restore', () => {
  test('brings the blocks back, keeps later edits, leaves nothing to redo', () => {
    const { std, told, ran } = host();
    const type = () =>
      (store.getBlock(ids.second)!.model.props as { type: string }).type;
    runUserDeletion(std, () => store.deleteBlock(ids.first));
    store.updateBlock(store.getBlock(ids.second)!.model, { type: 'later' });

    expect(told[0].restore()).toBe(true);
    expect(headings()).toContain(ids.first);
    expect(type()).toBe('later');
    expect(store.canRedo).toBe(false);
    expect(store.canUndo).toBe(true);
    expect(ran).toEqual([]);

    store.undo();
    expect(type()).toBe('h2');
    expect(headings()).toContain(ids.first);
    expect(store.canUndo).toBe(false);
    expect(told[0].restore()).toBe(false);
  });

  test('two deletions of one captureOnce each keep their undo and refusal', () => {
    const { told } = host();
    const ran: string[] = [];
    const std = stdWith({
      onDelete: deletion => {
        const name = `${told.push(deletion)}`;
        return { undo: () => ran.push(name) };
      },
    });
    const third = store.addBlock('test:heading', { type: 'h3' }, ids.note);
    store.resetHistory();
    const type = () =>
      (store.getBlock(third)!.model.props as { type: string }).type;
    const write = (value: string) =>
      store.updateBlock(store.getBlock(third)!.model, { type: value });

    store.captureOnce(() => {
      write('one');
      runUserDeletion(std, () => store.deleteBlock(ids.first));
      write('two');
      runUserDeletion(std, () => store.deleteBlock(ids.second));
      write('three');
    });
    expect(told).toHaveLength(2);

    expect(told[1].restore(), 'the second refused').toBe(true);
    expect(headings()).toContain(ids.second);
    expect(headings()).not.toContain(ids.first);
    expect(type(), 'the other writes stay').toBe('three');

    while (store.canUndo) store.undo();
    expect(headings()).toEqual(
      expect.arrayContaining([ids.first, ids.second, third])
    );
    expect(type()).toBe('h3');
    expect(ran).toEqual(['1']);
  });

  test('refuses once undone, and on a read-only document', () => {
    const { std, told } = host();
    runUserDeletion(std, () => store.deleteBlock(ids.first));
    store.readonly = true;
    expect(told[0].restore()).toBe(false);
    expect(headings()).not.toContain(ids.first);
    store.readonly = false;
    store.undo();
    expect(told[0].restore()).toBe(false);
    store.redo();
    expect(told[0].restore()).toBe(true);
    expect(headings()).toContain(ids.first);
  });

  test('the edits just before and just after the deletion stay', () => {
    const { std, told } = host();
    const type = (id: string) =>
      (store.getBlock(id)!.model.props as { type: string }).type;
    const write = (id: string, value: string) =>
      store.updateBlock(store.getBlock(id)!.model, { type: value });
    // All within the 500 ms in which Yjs joins the edits into one step.
    write(ids.second, 'before');
    runUserDeletion(std, () => store.deleteBlock(ids.first));
    const added = store.addBlock('test:heading', { type: 'after' }, ids.note);

    expect(told[0].restore()).toBe(true);
    expect(headings()).toEqual(
      expect.arrayContaining([ids.first, ids.second, added])
    );
    expect(type(ids.second)).toBe('before');
    expect(type(added)).toBe('after');
  });

  test('has nowhere to go when a peer deleted the parent', () => {
    const { std, told } = host();
    runUserDeletion(std, () => store.deleteBlock(ids.first));
    fromPeer(blocks => {
      drop(blocks, ids.note);
      drop(blocks, ids.second);
      blocks.delete(ids.note);
      blocks.delete(ids.second);
    })();
    const left = [...store.doc.yBlocks.keys()];
    expect(told[0].restore()).toBe(false);
    expect([...store.doc.yBlocks.keys()]).toEqual(left);
    expect(headings()).toEqual([]);
    expect(store.canUndo).toBe(false);
  });

  test('brings back what still has a parent, and only that', () => {
    const { std, told } = host();
    const other = store.addBlock('test:note', {}, ids.root);
    const third = store.addBlock('test:heading', {}, other);
    runUserDeletion(std, () => {
      store.deleteBlock(ids.first);
      store.deleteBlock(third);
    });
    fromPeer(blocks => {
      drop(blocks, other);
      blocks.delete(other);
    })();
    expect(told[0].restore()).toBe(true);
    expect(store.hasBlock(ids.first)).toBe(true);
    expect(store.doc.yBlocks.has(third)).toBe(false);
  });

  test.for(['another parent', 'the same parent'])(
    'keeps the place a peer gave the block, in %s',
    where => {
      const { std, told } = host();
      const other = store.addBlock('test:note', {}, ids.root);
      const target = where === 'another parent' ? other : ids.note;
      const move = fromPeer(blocks => {
        drop(blocks, ids.first);
        childrenOf(blocks.get(target)!).push([ids.first]);
      });
      runUserDeletion(std, () => store.deleteBlock(ids.first));
      move();
      expect(told[0].restore()).toBe(true);
      expect(parentsOf(ids.first)).toEqual([target]);
      expect(
        childrenOf(store.doc.yBlocks.get(target) as never).toArray()
      ).toEqual(target === other ? [ids.first] : [ids.second, ids.first]);
      expect(store.getParent(ids.first)?.id).toBe(target);
    }
  );

  test('the same for a block nested in a deleted one', () => {
    const { std, told } = host();
    const other = store.addBlock('test:note', {}, ids.root);
    const move = fromPeer(blocks => {
      drop(blocks, ids.first);
      childrenOf(blocks.get(other)!).push([ids.first]);
    });
    runUserDeletion(std, () => store.deleteBlock(ids.note));
    move();
    expect(told[0].restore()).toBe(true);
    expect(parentsOf(ids.note)).toEqual([ids.root]);
    expect(parentsOf(ids.first)).toEqual([other]);
    expect(parentsOf(ids.second)).toEqual([ids.note]);
  });
});
