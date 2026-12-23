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
 * Two exceptions, both outside the history. People typing in the same text at
 * once each measure it without the other's last words, so whoever is in the
 * text measures what arrives. And a text opened with a box nobody measured
 * (written by a client with no screen, or by an older version) is repaired
 * once its document is quiet.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import type { EdgelessTextBlockModel } from '@labre/affine/model';
import { Bound } from '@labre/global/gfx';
import { type Store, Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { beforeEach, describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { TestAffineEditorContainer } from '../../index.js';
import { getTestStoreManager } from '../../store.js';
import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/** Past the delay a text waits before its box is checked at opening. */
const OPENED = 2300;
const NETWORK = 'network';

type Client = { store: Store; editor: TestAffineEditorContainer };

let cleanups: (() => void)[] = [];

beforeEach(async () => {
  cleanups = [await setupEditor('edgeless')];
  return () => cleanups.reverse().forEach(cleanup => cleanup());
});

const modelOf = ({ store }: Client, id: string) =>
  store.getBlock(id)!.model as EdgelessTextBlockModel;

const boxOf = (client: Client, id: string) =>
  Bound.deserialize(modelOf(client, id).props.xywh);

const yBlock = (store: Store, id: string) =>
  store.doc.spaceDoc.getMap<Y.Map<unknown>>('blocks').get(id)!;

const layoutOf = ({ editor }: Client, id: string) => {
  const { offsetWidth: w, offsetHeight: h } = editor
    .host!.view.getBlock(id)!
    .querySelector<HTMLElement>('.edgeless-text-block-container')!;
  return { w, h };
};

const look = (client: Client, zoom: number) => {
  getDocRootBlock(
    client.store,
    client.editor,
    'edgeless'
  ).gfx.viewport.setViewport(zoom, [110, 25]);
};

const enter = (client: Client, id: string) => {
  const root: EdgelessRootBlockComponent = getDocRootBlock(
    client.store,
    client.editor,
    'edgeless'
  );
  root.gfx.selection.set({ elements: [id], editing: true });
};

const addText = (store: Store, props: Record<string, unknown> = {}) => {
  const surface = store.getModelsByFlavour('affine:surface')[0];
  const id = store.addBlock(
    'affine:edgeless-text',
    { xywh: '[0,0,220,26]', ...props },
    surface
  );
  const paragraph = store.addBlock(
    'affine:paragraph',
    { type: 'text', text: new Text('Hello') },
    id
  );
  return { id, paragraph };
};

const type = ({ store }: Client, paragraph: string, line = 'one\n') =>
  store.getBlock(paragraph)!.model.text!.insert(line, 0);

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
  const me: Client = { store: window.doc, editor: window.editor };
  const workspace = new TestWorkspace({ id: 'peer' });
  workspace.storeExtensions = getTestStoreManager().get('store');
  workspace.meta.initialize();
  const doc = workspace.createDoc('doc:home');
  const [mine, theirs] = [me.store.doc.spaceDoc, doc.spaceDoc];
  theirs.clientID = 0xffffffff;
  Y.applyUpdate(theirs, Y.encodeStateAsUpdate(mine), NETWORK);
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
    const toThem = Y.encodeStateAsUpdate(mine, Y.encodeStateVector(theirs));
    const toMe = Y.encodeStateAsUpdate(theirs, Y.encodeStateVector(mine));
    Y.applyUpdate(theirs, toThem, NETWORK);
    Y.applyUpdate(mine, toMe, NETWORK);
  };
  const onUpdate = (_: Uint8Array, origin: unknown) => {
    if (origin !== NETWORK && online) setTimeout(() => online && deliver(), 20);
  };
  mine.on('update', onUpdate);
  theirs.on('update', onUpdate);
  deliver();
  cleanups.push(() => {
    online = false;
    app.remove();
    store.dispose();
    workspace.dispose();
  });

  const peer: Client = { store, editor };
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

describe('the box of a text two people see', () => {
  test.for([
    { name: 'another zoom', css: '' },
    { name: 'another font', css: OTHER_FONT },
  ])('is its author’s alone, with $name', async ({ css }) => {
    const { id, paragraph } = addText(window.doc);
    const { me, peer } = await joinPeer(css);
    look(me, 1);
    look(peer, 2.5);
    await wait(OPENED);

    const log: string[] = [];
    logBoxes(me, id, 'me', log);
    logBoxes(peer, id, 'peer', log);
    peer.store.resetHistory();
    for (const line of ['one\n', 'two\n', 'three\n']) {
      type(me, paragraph, line);
      await wait(150);
    }
    await wait(OPENED);

    expect(log).toEqual(['me', 'me', 'me']);
    if (css) expect(layoutOf(peer, id).h).not.toBe(layoutOf(me, id).h);
    expect(boxOf(me, id)).toMatchObject(layoutOf(me, id));
    expect(boxOf(peer, id)).toEqual(boxOf(me, id));
    expect(peer.store.canUndo).toBe(false);
  });

  test('moves with its author, who types then moves it', async () => {
    const { id, paragraph } = addText(window.doc);
    const { me, peer, cut, deliver, mend } = await joinPeer();
    look(me, 1);
    look(peer, 1);
    await wait(OPENED);

    cut();
    type(me, paragraph);
    // The words arrive first, their box later: the peer draws them meanwhile.
    deliver();
    await wait(150);
    const { w, h } = boxOf(me, id);
    const moved = new Bound(500, 300, w, h).serialize();
    me.store.updateBlock(modelOf(me, id), { xywh: moved });
    mend();
    await wait(300);

    expect(modelOf(me, id).props.xywh).toBe(moved);
    expect(modelOf(peer, id).props.xywh).toBe(moved);
    expect(boxOf(me, id)).toMatchObject(layoutOf(me, id));
  });

  test.for([
    { name: 'the same font', css: '' },
    { name: 'two fonts', css: OTHER_FONT },
  ])('holds what both typed at once, with $name', async ({ css }) => {
    const { id, paragraph } = addText(window.doc);
    const { me, peer, cut, mend } = await joinPeer(css);
    look(me, 1);
    look(peer, 1);
    await wait(OPENED);
    enter(me, id);
    enter(peer, id);
    await wait(100);
    me.store.resetHistory();
    peer.store.resetHistory();

    cut();
    type(me, paragraph, 'mine\n');
    type(peer, paragraph, 'theirs\n');
    await wait(150);
    const log: string[] = [];
    logBoxes(me, id, 'me', log);
    logBoxes(peer, id, 'peer', log);
    mend();
    await wait(1000);

    // Each corrected their box once at most, then nobody answered the other.
    expect(log.length).toBeLessThanOrEqual(2);
    expect(boxOf(peer, id)).toEqual(boxOf(me, id));
    if (!css) expect(boxOf(me, id)).toMatchObject(layoutOf(me, id));

    // The correction is no step of theirs: one Ctrl+Z, their own words.
    peer.store.undo();
    await wait(300);
    expect(peer.store.canUndo).toBe(false);
    expect(me.store.getBlock(paragraph)!.model.text!.toString()).toBe(
      'mine\nHello'
    );
    expect(yBlock(me.store, id).get('prop:xywh')).toBeTruthy();
    expect(boxOf(peer, id)).toEqual(boxOf(me, id));
    if (!css) expect(boxOf(me, id)).toMatchObject(layoutOf(me, id));

    expect(peer.store.canRedo).toBe(true);
    peer.store.redo();
    await wait(300);
    expect(me.store.getBlock(paragraph)!.model.text!.length).toBe(17);
    expect(boxOf(peer, id)).toEqual(boxOf(me, id));
    if (!css) expect(boxOf(me, id)).toMatchObject(layoutOf(me, id));
  });
});

describe('the box of a text opened', () => {
  const reopen = async (whileClosed: () => void) => {
    window.editor.mode = 'page';
    await window.editor.updateComplete;
    whileClosed();
    window.doc.resetHistory();
    window.editor.mode = 'edgeless';
    await window.editor.updateComplete;
    await wait(100);
  };
  const me = (): Client => ({ store: window.doc, editor: window.editor });

  /** Someone with no screen, or whose edits arrive late. */
  const fromAfar = (edit: (doc: Y.Doc) => void) => {
    const { spaceDoc } = window.doc.doc;
    const doc = new Y.Doc();
    Y.applyUpdate(doc, Y.encodeStateAsUpdate(spaceDoc));
    edit(doc);
    const update = Y.encodeStateAsUpdate(doc, Y.encodeStateVector(spaceDoc));
    Y.applyUpdate(spaceDoc, update, NETWORK);
    doc.destroy();
  };

  test.for([
    { name: 'wrong', box: '[40,60,880,296]', corner: [40, 60] },
    { name: 'absent', box: undefined, corner: [0, 0] },
  ])(
    'is repaired outside the history when it is $name',
    async ({ box, corner }) => {
      const { id } = addText(window.doc, { rotate: 45 });
      await wait(100);
      await reopen(() =>
        window.doc.doc.spaceDoc.transact(() => {
          if (box) yBlock(window.doc, id).set('prop:xywh', box);
          else yBlock(window.doc, id).delete('prop:xywh');
        }, NETWORK)
      );
      const log: string[] = [];
      logBoxes(me(), id, 'me', log);
      expect(log, 'not before the document is quiet').toEqual([]);
      await wait(OPENED);

      expect(log).toEqual(['me']);
      const { x, y, w, h } = boxOf(me(), id);
      expect([x, y]).toEqual(corner);
      expect({ w, h }).toEqual(layoutOf(me(), id));
      expect(window.doc.canUndo).toBe(false);
    }
  );

  test('is left alone when it is right', async () => {
    // Rotated: reopening one used to store the box around the rotation.
    const { id } = addText(window.doc, { rotate: 45 });
    await wait(100);
    let updates = 0;
    await reopen(() => {
      window.doc.doc.spaceDoc.on('update', () => updates++);
      expect(modelOf(me(), id).props.xywh).toBe('[0,0,220,26]');
    });
    await wait(OPENED);
    expect(updates).toBe(0);
  });

  test('is repaired only once the text can be written', async () => {
    const { id } = addText(window.doc);
    await wait(100);
    window.doc.readonly = true;
    await reopen(() =>
      window.doc.doc.spaceDoc.transact(
        () => yBlock(window.doc, id).set('prop:xywh', '[0,0,50,50]'),
        NETWORK
      )
    );
    await wait(OPENED);
    expect(modelOf(me(), id).props.xywh).toBe('[0,0,50,50]');

    window.doc.readonly = false;
    await wait(OPENED);
    expect(modelOf(me(), id).props.xywh).toBe('[0,0,220,26]');
  });

  test('waits for the edits that arrive after the opening', async () => {
    // The last edits of a peer can reach this client after the page shows:
    // repairing the box it opened with would compete with theirs.
    const { id, paragraph } = addText(window.doc);
    await wait(100);
    await reopen(() =>
      window.doc.doc.spaceDoc.transact(
        () => yBlock(window.doc, id).set('prop:xywh', '[0,0,50,50]'),
        NETWORK
      )
    );
    const log: string[] = [];
    logBoxes(me(), id, 'me', log);
    await wait(1500);
    fromAfar(doc => {
      const blocks = doc.getMap<Y.Map<unknown>>('blocks');
      (blocks.get(paragraph)!.get('prop:text') as Y.Text).insert(0, 'one\n');
      blocks.get(id)!.set('prop:xywh', '[500,300,220,50]');
    });
    await wait(1500 + OPENED);
    expect(log).toEqual([]);
    expect(modelOf(me(), id).props.xywh).toBe('[500,300,220,50]');
  });

  test('is measured when a client with no screen creates the text', async () => {
    const { id } = addText(window.doc);
    await wait(100);
    window.doc.resetHistory();
    let created = '';
    fromAfar(doc => {
      const blocks = doc.getMap<Y.Map<unknown>>('blocks');
      const copy = (from: string, to: string, children: string[]) => {
        const block = new Y.Map<unknown>();
        blocks.get(from)!.forEach((value, key) => {
          if (value instanceof Y.Text) block.set(key, value.clone());
          else if (!(value instanceof Y.AbstractType)) block.set(key, value);
        });
        block.set('sys:id', to);
        block.set('sys:children', Y.Array.from(children));
        blocks.set(to, block);
      };
      const [line] = (
        blocks.get(id)!.get('sys:children') as Y.Array<string>
      ).toArray();
      copy(line, 'far-line', []);
      copy(id, 'far-text', ['far-line']);
      blocks.get('far-text')!.set('prop:xywh', '[300,0,16,16]');
      const surface = window.doc.getModelsByFlavour('affine:surface')[0].id;
      (blocks.get(surface)!.get('sys:children') as Y.Array<string>).push([
        'far-text',
      ]);
      created = 'far-text';
    });
    await wait(OPENED);
    expect(modelOf(me(), created).props.xywh).toBe('[300,0,220,26]');
    expect(window.doc.canUndo).toBe(false);
  });
});
