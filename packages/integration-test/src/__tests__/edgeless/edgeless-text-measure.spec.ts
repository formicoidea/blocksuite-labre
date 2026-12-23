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
 *   so an edit made while looking elsewhere stored a box off by the ratio of
 *   the two zooms;
 * - the 50px minimum width was multiplied by the zoom;
 * - the division's rounding differs per zoom, so an undo at another zoom wrote
 *   a new box, and that write emptied the redo stack.
 *
 * What a second client may write is `edgeless-text-peers.spec.ts`.
 *
 * The expected size is `offsetWidth` / `offsetHeight`, which no transform
 * changes.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import type { EdgelessTextBlockModel } from '@labre/affine/model';
import { insertEdgelessTextCommand } from '@labre/affine/gfx/text';
import { Bound } from '@labre/global/gfx';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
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

  test('is the layout size when the text changes off screen', async () => {
    const text = await addText();
    await look(1);
    await look(1, [50_000, 0]);
    await look(0.5, [50_000, 0]);
    await type(text.paragraph);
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

  test('a new text has its box at once, in the step that created it', async () => {
    await look(2);
    window.doc.resetHistory();
    edgeless.std.command.exec(insertEdgelessTextCommand, { x: 0, y: 0 });
    await wait(200);
    const [text] = window.doc.getModelsByFlavour('affine:edgeless-text');
    expect((text as EdgelessTextBlockModel).props.xywh).toBe('[0,0,220,26]');

    window.doc.undo();
    await wait(100);
    expect(window.doc.getModelsByFlavour('affine:edgeless-text')).toEqual([]);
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

  test('deleting a line gives its height back', async () => {
    const text = await addText();
    await look(1);
    const line = window.doc.addBlock(
      'affine:paragraph',
      { type: 'text', text: new Text('Two') },
      text.id
    );
    await wait(100);
    expectLayoutSize(text);
    window.doc.deleteBlock(window.doc.getBlock(line)!.model);
    await wait(100);
    expect(text.model.props.xywh).toBe('[0,0,220,26]');
  });

  test.for([1, 0.5, 2])(
    'the width handle stops at a card that cannot get narrower, at scale %s',
    async scale => {
      // A linked page's card is 450px at least, in the text's own units. Read
      // in canvas units, that limit refused every width at half scale, and
      // let the card out of its text at 200 %.
      const { id, model } = await addText({
        scale,
        hasMaxWidth: true,
        xywh: `[0,0,${500 * scale},200]`,
      });
      window.doc.addBlock(
        'affine:embed-linked-doc',
        { pageId: 'doc:home', style: 'horizontal' },
        id
      );
      await look(0.5, [250 * scale, 100]);
      const width = () => Bound.deserialize(model.props.xywh).w / scale;
      const dragBy = async (dx: number) => {
        edgeless.gfx.selection.set({ elements: [id], editing: false });
        edgeless.dataset.gestureCanvas = 'current';
        await wait(200);
        const canvas = edgeless.getBoundingClientRect();
        const text = window.editor
          .host!.view.getBlock(id)!
          .querySelector('.edgeless-text-block-container')!
          .getBoundingClientRect();
        const handle = '.handle[aria-label="right"] .resize';
        await pointerMoveTo(handle, 0.5, 0.5, 1);
        await pointerDown();
        await wait(50);
        await pointerMoveTo(
          '[data-gesture-canvas="current"]',
          (text.right + dx * scale * 0.5 - canvas.left) / canvas.width,
          (text.top + text.height / 2 - canvas.top) / canvas.height,
          8
        );
        await pointerUp();
        await wait(200);
      };

      await dragBy(100);
      expect(width(), 'widened').toBeGreaterThan(580);
      const widened = model.props.xywh;
      await dragBy(-300);
      expect(width(), 'stopped').toBeGreaterThanOrEqual(450);
      expect(width(), 'narrowed').toBeLessThan(580);

      window.doc.undo();
      await wait(200);
      expect(model.props.xywh, 'one undo per gesture').toBe(widened);
      expect(window.doc.canRedo).toBe(true);
    }
  );
});
