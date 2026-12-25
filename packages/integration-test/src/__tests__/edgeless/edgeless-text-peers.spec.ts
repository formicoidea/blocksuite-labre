/**
 * Who stores the box of an edgeless text when several clients draw it (#921).
 *
 * The author of a change measures it. A client that only receives the change
 * stores nothing: it used to store its own measure, which
 *
 * - beat the move the author made next, since a box is one value: the text
 *   jumped back to where it was;
 * - became the viewer's next Ctrl+Z, which could take the box away for
 *   everyone;
 * - differed with the viewer's zoom and fonts.
 *
 * One exception, outside the history: people typing in the same text at once
 * each measure it without the other's last words, so whoever is in the text
 * measures what arrives. What a gesture corrects is
 * `edgeless-text-gesture.spec.ts`.
 */
import { TestWorkspace } from '@labre/store/test';
import { beforeEach, describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { TestAffineEditorContainer } from '../../index.js';
import { getTestStoreManager } from '../../store.js';
import {
  addText,
  type Client,
  drawn,
  expectBox,
  layoutOf,
  look,
  me as mine,
  modelOf,
  rootOf,
  select,
  setupTextEditor,
  storedBox,
  type,
  until,
  yBlock,
} from '../utils/edgeless-text.js';

const NETWORK = 'network';

let cleanups: (() => void)[] = [];

beforeEach(async () => {
  cleanups = [await setupTextEditor()];
  return () => cleanups.reverse().forEach(cleanup => cleanup());
});

const textOf = ({ store }: Client, paragraph: string) =>
  store.getBlock(paragraph)!.model.text!.toString();

const enter = (client: Client, id: string) => select(client, [id], true);

/** Every box this client writes itself, by the name given. */
const logBoxes = (client: Client, id: string, name: string, log: string[]) =>
  yBlock(client.store, id).observe((event, { origin }) => {
    if (origin !== NETWORK && event.keysChanged.has('prop:xywh')) {
      log.push(name);
    }
  });

/**
 * A second person: their own document and editor, and a wire between the two
 * that `cut` holds and `deliver` empties. Their client id is the highest there
 * is, so whatever they write at the same time as `me` wins.
 */
async function joinPeer(css = '') {
  const me = mine();
  const workspace = new TestWorkspace({ id: 'peer' });
  workspace.storeExtensions = getTestStoreManager().get('store');
  workspace.meta.initialize();
  const doc = workspace.createDoc('doc:home');
  const [ours, theirs] = [me.store.doc.spaceDoc, doc.spaceDoc];
  theirs.clientID = 0xffffffff;
  Y.applyUpdate(theirs, Y.encodeStateAsUpdate(ours), NETWORK);
  const store = doc.getStore();
  store.load();

  const app = document.createElement('div');
  app.className = 'peer';
  app.style.cssText = 'width:100%;height:600px';
  const style = document.createElement('style');
  style.textContent = `.peer .edgeless-text-block-container { ${css} }`;
  const editor = new TestAffineEditorContainer();
  editor.doc = store;
  editor.mode = 'edgeless';
  editor.edgelessSpecs = window.editor.edgelessSpecs;
  editor.pageSpecs = window.editor.pageSpecs;
  app.append(style, editor);
  document.body.append(app);
  await editor.updateComplete;

  let online = true;
  const deliver = () => {
    const toThem = Y.encodeStateAsUpdate(ours, Y.encodeStateVector(theirs));
    const toMe = Y.encodeStateAsUpdate(theirs, Y.encodeStateVector(ours));
    Y.applyUpdate(theirs, toThem, NETWORK);
    Y.applyUpdate(ours, toMe, NETWORK);
  };
  const onUpdate = (_: Uint8Array, origin: unknown) => {
    // Later than the change, as a network is.
    if (origin !== NETWORK && online) {
      requestAnimationFrame(() => online && deliver());
    }
  };
  ours.on('update', onUpdate);
  theirs.on('update', onUpdate);
  deliver();
  cleanups.push(() => {
    online = false;
    app.remove();
    store.dispose();
    workspace.dispose();
  });

  const peer: Client = { store, editor };
  await look(me, 1);
  await look(peer, 1);
  return {
    me,
    peer,
    deliver,
    cut: () => (online = false),
    mend: () => {
      online = true;
      deliver();
    },
  };
}

// To the box, another font is another line height.
const OTHER_FONT = 'padding-bottom: 7px;';

/** Both have the same document, and nothing more is on its way. */
const settled = async (...clients: Client[]) => {
  const states = () =>
    clients.map(({ store }) =>
      JSON.stringify([...Y.encodeStateVector(store.doc.spaceDoc)])
    );
  let before: string[] = [];
  await until(async () => {
    await drawn();
    const now = states();
    const quiet = now.every((state, i) => state === before[i]);
    before = now;
    expect(quiet).toBe(true);
    const [first, ...others] = clients.map(({ store }) =>
      JSON.stringify(store.doc.spaceDoc.getMap('blocks').toJSON())
    );
    others.forEach(other => expect(other).toBe(first));
  });
};

describe('the box of a text two people see', () => {
  test.for([
    { name: 'another zoom', css: '' },
    { name: 'another font', css: OTHER_FONT },
  ])('is its author’s alone, with $name', async ({ css }) => {
    const { id, paragraph } = await addText();
    const { me, peer } = await joinPeer(css);
    await look(peer, 2.5);

    const log: string[] = [];
    logBoxes(me, id, 'me', log);
    logBoxes(peer, id, 'peer', log);
    peer.store.resetHistory();
    for (const line of ['one\n', 'two\n', 'three\n']) {
      type(me, paragraph, line);
      await settled(me, peer);
    }

    expect(log).toEqual(['me', 'me', 'me']);
    if (css) expect(layoutOf(peer, id).h).not.toBe(layoutOf(me, id).h);
    expectBox(me, id);
    expect(peer.store.canUndo).toBe(false);
  });

  test('moves with its author, who types then moves it', async () => {
    const { id, paragraph } = await addText();
    const { me, peer, cut, deliver, mend } = await joinPeer();

    cut();
    type(me, paragraph);
    // The words arrive first, their box later: the peer draws them meanwhile.
    deliver();
    await drawn();
    const [, , w, h] = JSON.parse(storedBox(me, id)!);
    const moved = `[500,350,${w},${h}]` as const;
    me.store.updateBlock(modelOf(me, id), { xywh: moved });
    mend();
    await settled(me, peer);

    expect(storedBox(me, id)).toBe(moved);
    expect(storedBox(peer, id)).toBe(moved);
    expectBox(me, id, [500, 350]);
  });

  test.for([
    { name: 'the same font', css: '' },
    { name: 'two fonts', css: OTHER_FONT },
  ])('holds what both typed at once, with $name', async ({ css }) => {
    const { id, paragraph } = await addText();
    const { me, peer, cut, mend } = await joinPeer(css);
    enter(me, id);
    enter(peer, id);
    await settled(me, peer);
    me.store.resetHistory();
    peer.store.resetHistory();

    cut();
    type(me, paragraph, 'mine\n');
    type(peer, paragraph, 'theirs\n');
    await drawn();
    const log: string[] = [];
    logBoxes(me, id, 'me', log);
    logBoxes(peer, id, 'peer', log);
    mend();
    await settled(me, peer);

    // Each corrected their box once at most, then nobody answered the other.
    expect(log.length).toBeLessThanOrEqual(2);
    const expectShared = () => {
      if (!css) expectBox(me, id);
      expect(JSON.parse(storedBox(me, id)!).slice(0, 2)).toEqual([400, 300]);
    };
    expectShared();

    // The correction is no step of theirs: one Ctrl+Z, their own words.
    peer.store.undo();
    await settled(me, peer);
    expect(peer.store.canUndo).toBe(false);
    expect(textOf(me, paragraph)).toBe('mine\nHello');
    expectShared();

    expect(peer.store.canRedo).toBe(true);
    peer.store.redo();
    await settled(me, peer);
    expect(textOf(me, paragraph)).toHaveLength(17);
    expectShared();
  });

  test('stays where it is when one of two who typed at once undoes', async () => {
    // Yjs restores no value when the one it would restore lies under one
    // written meanwhile by someone else: the text was left with no box, at the
    // origin for everyone. My write wins here, so it is mine that is undone.
    const { id, paragraph } = await addText({ hasMaxWidth: true });
    const { me, peer, cut, mend } = await joinPeer();
    peer.store.doc.spaceDoc.clientID = 1;
    enter(me, id);
    enter(peer, id);
    await settled(me, peer);
    me.store.resetHistory();

    const absent: string[] = [];
    cut();
    type(me, paragraph, 'mine\n');
    type(peer, paragraph, 'theirs\n');
    await drawn();
    // The same size on both sides: no correction comes after the two boxes.
    select(me, []);
    select(peer, []);
    mend();
    await settled(me, peer);
    for (const client of [me, peer]) {
      yBlock(client.store, id).observe(() => {
        const { left, top } = client.editor.host!.view.getBlock(id)!.style;
        absent.push(`${left} ${top}`);
      });
    }

    me.store.undo();
    await settled(me, peer);
    expect(textOf(peer, paragraph)).toBe('theirs\nHello');
    expectBox(me, id);
    expectBox(peer, id);
    expect(absent.every(place => place === '400px 300px')).toBe(true);
    expect(me.store.canUndo).toBe(false);

    me.store.redo();
    await settled(me, peer);
    expectBox(me, id);
  });

  test('is shown where it was when a peer leaves it with no box', async () => {
    // An older version of the editor does not put the box back.
    const { id, paragraph } = await addText();
    const { spaceDoc } = window.doc.doc;
    await look(mine(), 1);
    window.doc.resetHistory();
    spaceDoc.transact(
      () => yBlock(window.doc, id).delete('prop:xywh'),
      NETWORK
    );
    await drawn();
    expect(storedBox(mine(), id)).toBeUndefined();
    const { left, top } = window.editor.host!.view.getBlock(id)!.style;
    expect([left, top]).toEqual(['400px', '300px']);
    expect(rootOf(mine()).gfx.selection.selectedIds).toEqual([]);

    type(mine(), paragraph);
    await drawn();
    expectBox(mine(), id);
  });
});
