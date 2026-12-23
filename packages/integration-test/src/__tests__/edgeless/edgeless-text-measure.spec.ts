/**
 * The stored box of an edgeless text is the size its text is laid out at,
 * times its `scale`, whoever measures it and from wherever (#921, upstream
 * AFFiNE #16109).
 *
 * It was read off the screen, `getBoundingClientRect()` over the zoom, which
 * is the layout size only for an upright block whose transform is current:
 *
 * - a rotated block stored the box AROUND the rotation (220x50 became 220x191
 *   at 45 degrees), on the next edit or the next opening;
 * - a block that left the screen keeps the transform of the zoom it left at,
 *   so a peer who was looking elsewhere stored a box off by the ratio of the
 *   two zooms, for everyone;
 * - the 50px minimum width was multiplied by the zoom;
 * - the division's rounding differs per zoom, so an undo at another zoom wrote
 *   a new box, and that write emptied the redo stack.
 *
 * And the client of someone who only watches a peer type recorded its own
 * measure as an undo step.
 *
 * The expected size is `offsetWidth` / `offsetHeight`, which no transform
 * changes.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import type { EdgelessTextBlockModel } from '@labre/affine/model';
import { Bound } from '@labre/global/gfx';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

describe('the stored box of an edgeless text', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const look = async (zoom: number, center: [number, number] = [110, 25]) => {
    edgeless.gfx.viewport.setViewport(zoom, center);
    await wait(100);
  };

  const addText = async (props: Record<string, unknown> = {}) => {
    const id = window.doc.addBlock(
      'affine:edgeless-text',
      { xywh: '[0,0,220,26]', ...props },
      edgeless.service.surface.id
    );
    const paragraph = window.doc.addBlock(
      'affine:paragraph',
      { type: 'text', text: new Text('Hello') },
      id
    );
    await wait(100);
    const model = window.doc.getBlock(id)!.model as EdgelessTextBlockModel;
    return { id, model, paragraph };
  };

  const type = async (paragraph: string) => {
    window.doc.getBlock(paragraph)!.model.text!.insert('one\n', 0);
    await wait(100);
  };

  /** A peer types in the same paragraph; its update arrives as a remote one. */
  const peerTypes = async (paragraph: string) => {
    const space = window.doc.doc.spaceDoc;
    const peer = new Y.Doc();
    Y.applyUpdate(peer, Y.encodeStateAsUpdate(space));
    const block = peer.getMap<Y.Map<unknown>>('blocks').get(paragraph)!;
    (block.get('prop:text') as Y.Text).insert(0, 'one\n');
    Y.applyUpdate(
      space,
      Y.encodeStateAsUpdate(peer, Y.encodeStateVector(space)),
      'remote'
    );
    peer.destroy();
    await wait(100);
  };

  const expectLayoutSize = ({
    id,
    model,
  }: {
    id: string;
    model: EdgelessTextBlockModel;
  }) => {
    const laidOut = window.editor
      .host!.view.getBlock(id)!
      .querySelector<HTMLElement>('.edgeless-text-block-container')!;
    const { scale, xywh } = model.props;
    const { w, h } = Bound.deserialize(xywh);
    expect(laidOut.offsetHeight, 'two lines').toBeGreaterThan(40);
    expect({ w, h }).toEqual({
      w: laidOut.offsetWidth * scale,
      h: laidOut.offsetHeight * scale,
    });
  };

  test.for([
    { zoom: 0.5, scale: 1 },
    { zoom: 1, scale: 2 },
    { zoom: 2, scale: 0.5 },
    { zoom: 6, scale: 1 },
  ])(
    'is the layout size at zoom $zoom, scale $scale',
    async ({ zoom, scale }) => {
      const text = await addText({ scale });
      await look(zoom);
      await type(text.paragraph);
      expectLayoutSize(text);
    }
  );

  test.for([false, true])(
    'is the unrotated size of a rotated text (fixed width: %s)',
    async hasMaxWidth => {
      const text = await addText({ rotate: 45, hasMaxWidth });
      await look(1);
      await type(text.paragraph);
      expectLayoutSize(text);
    }
  );

  test('stays right when a peer types while this client looks elsewhere', async () => {
    const text = await addText();
    await look(1);
    await look(1, [50_000, 0]);
    await look(0.5, [50_000, 0]);
    await peerTypes(text.paragraph);
    expectLayoutSize(text);
  });

  test('an undo at another zoom can be redone', async () => {
    const text = await addText();
    await look(0.7);
    window.doc.resetHistory();
    await type(text.paragraph);
    await look(1.3);

    window.doc.undo();
    await wait(100);
    expect(window.doc.canRedo).toBe(true);

    window.doc.redo();
    await wait(100);
    expectLayoutSize(text);
  });

  test('a peer’s typing leaves no undo step here', async () => {
    // This client measures the peer's text too, often before the peer's own
    // box arrives. Tracked, that write became this user's next Ctrl+Z, which
    // took the box back under a text they never touched.
    const text = await addText();
    await look(1);
    window.doc.resetHistory();
    await peerTypes(text.paragraph);
    expectLayoutSize(text);
    expect(window.doc.canUndo).toBe(false);
  });

  test('a move made before typing can still be undone', async () => {
    // Green before the fix. Taking EVERY measured write out of the history
    // breaks it: an undo does not restore a key an untracked write replaced.
    const text = await addText();
    await look(1);
    window.doc.resetHistory();
    window.doc.updateBlock(text.model, { xywh: '[40,60,220,26]' });
    window.doc.captureSync();
    await type(text.paragraph);
    window.doc.undo();
    await wait(100);
    window.doc.undo();
    await wait(100);
    expect(text.model.props.xywh).toBe('[0,0,220,26]');
  });

  test('a readonly client stores nothing', async () => {
    const text = await addText();
    await look(2);
    const before = text.model.props.xywh;
    window.doc.readonly = true;
    await peerTypes(text.paragraph);
    expect(text.model.props.xywh).toBe(before);
  });
});
