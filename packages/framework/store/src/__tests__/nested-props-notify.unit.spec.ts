/**
 * A nested value tells the store when it changes, wherever it came from.
 *
 * What it would have caught:
 * - an object a peer, an undo or a redo put in an array of a block, then
 *   edited in place: the document changed and nothing was told, so the screen
 *   kept the old value (a database's view deleted, brought back, then edited);
 * - `blockUpdated` sent for a nested write before `prop$` had the new value,
 *   when a write of the whole prop sends it after: a listener drew, or moved
 *   the focus, from the state that had just gone.
 */
import { describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { ReactiveFlatYMap } from '../reactive/flat-native-y/index.js';
import { createYProxy, Text } from '../reactive/index.js';
import { createAutoIncrementIdGenerator } from '../test/index.js';
import { TestWorkspace } from '../test/test-workspace.js';
import {
  type RootBlockModel,
  RootBlockSchemaExtension,
} from './test-schema.js';
import { Subject } from 'rxjs';

type Item = { label: string; tags?: string[] };

function open() {
  const workspace = new TestWorkspace({
    id: 'nested-props-notify',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  workspace.storeExtensions = [RootBlockSchemaExtension];
  workspace.meta.initialize();
  const store = workspace.createDoc('doc').getStore();
  store.load(() => {
    store.addBlock('affine:page', {
      title: new Text('t'),
      style: {},
      items: [{ label: 'one' }],
    });
  });
  const page = store.root as RootBlockModel;
  const items = () => page.props.items as Item[];
  /** What each `blockUpdated` found in the model and in its signal. */
  const heard: { key: string; props: unknown; signal: unknown }[] = [];
  store.slots.blockUpdated.subscribe(event => {
    if (event.type !== 'update') return;
    const { key } = event.props;
    const copy = (value: unknown) => JSON.parse(JSON.stringify(value));
    heard.push({
      key,
      props: copy(Reflect.get(page.props, key)),
      signal: copy(Reflect.get(page.props, `${key}$`).value),
    });
  });
  /** A peer edits the same document. */
  const peer = (edit: (block: Y.Map<unknown>) => void) => {
    const doc = new Y.Doc();
    Y.applyUpdate(doc, Y.encodeStateAsUpdate(store.spaceDoc));
    edit(doc.getMap<Y.Map<unknown>>('blocks').get(page.id)!);
    Y.applyUpdate(store.spaceDoc, Y.encodeStateAsUpdate(doc), 'remote');
    doc.destroy();
  };
  const expectHeard = (items: Item[]) => {
    expect(page.props.items).toEqual(items);
    expect(page.props.items$.value).toEqual(items);
    expect(heard.at(-1)).toEqual({ key: 'items', props: items, signal: items });
    heard.length = 0;
  };
  return { store, page, items, heard, peer, expectHeard };
}

const itemsOf = (block: Y.Map<unknown>) =>
  block.get('prop:items') as Y.Array<Y.Map<unknown>>;

const peerAdds = (block: Y.Map<unknown>) => {
  const item = new Y.Map<unknown>([['label', 'theirs']]);
  item.set('tags', Y.Array.from(['a']));
  itemsOf(block).push([item]);
};

describe('an item a peer added', () => {
  test('is heard when it is edited here', () => {
    const { store, items, peer, expectHeard } = open();
    peer(peerAdds);
    expectHeard([{ label: 'one' }, { label: 'theirs', tags: ['a'] }]);
    store.transact(() => {
      items()[1]!.label = 'mine';
    });
    expectHeard([{ label: 'one' }, { label: 'mine', tags: ['a'] }]);
    store.transact(() => {
      items()[1]!.tags!.push('b');
    });
    expectHeard([{ label: 'one' }, { label: 'mine', tags: ['a', 'b'] }]);
  });

  test('is heard when the peer edits it afterwards', () => {
    const { peer, expectHeard } = open();
    peer(peerAdds);
    peer(block => itemsOf(block).get(1).set('label', 'again'));
    expectHeard([{ label: 'one' }, { label: 'again', tags: ['a'] }]);
  });
});

test('an item deleted then brought back is heard when edited, here or by a peer', () => {
  const { store, items, peer, expectHeard } = open();
  store.captureSync();
  store.transact(() => {
    items().splice(0, 1);
  });
  expectHeard([]);
  store.undo();
  expectHeard([{ label: 'one' }]);
  store.captureSync();
  store.transact(() => {
    items()[0]!.label = 'edited';
  });
  expectHeard([{ label: 'edited' }]);
  peer(block => itemsOf(block).get(0).set('label', 'by a peer'));
  expectHeard([{ label: 'by a peer' }]);
});

test('an object a peer put in an object is heard too', () => {
  const { store, page, heard, peer } = open();
  peer(block =>
    (block.get('prop:style') as Y.Map<unknown>).set(
      'nested',
      new Y.Map([['depth', 1]])
    )
  );
  heard.length = 0;
  store.transact(() => {
    (page.props.style.nested as { depth: number }).depth = 2;
  });
  const style = { nested: { depth: 2 } };
  expect(heard).toEqual([{ key: 'style', props: style, signal: style }]);
});

test('a flat block hears an item a peer added to one of its arrays', () => {
  const doc = new Y.Doc();
  const map = doc.getMap<unknown>('flat');
  map.set('prop:items', new Y.Array());
  const heard: string[] = [];
  const flat = new ReactiveFlatYMap(map, new Subject<void>(), key => {
    heard.push(key);
  });
  const peer = new Y.Doc();
  Y.applyUpdate(peer, Y.encodeStateAsUpdate(doc));
  (peer.getMap('flat').get('prop:items') as Y.Array<unknown>).push([
    new Y.Map([['label', 'theirs']]),
  ]);
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(peer), 'remote');
  heard.length = 0;
  (flat.proxy.items as Item[])[0]!.label = 'mine';
  expect(heard).toEqual(['items']);
});

test('a bare proxy hears an item a peer added', () => {
  const doc = new Y.Doc();
  const list = doc.getArray<Y.Map<unknown>>('list');
  let heard = 0;
  const proxy = createYProxy<Item[]>(list, { onChange: () => heard++ });
  doc.transact(() => list.push([new Y.Map([['label', 'theirs']])]), {
    force: true,
  });
  heard = 0;
  proxy[0]!.label = 'mine';
  expect(heard).toBe(1);
});
