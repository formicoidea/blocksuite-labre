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
 * What a second client may write is `edgeless-text-peers.spec.ts`, what a
 * client may correct is `edgeless-text-gesture.spec.ts`.
 *
 * The expected size is `offsetWidth` / `offsetHeight`, which no transform
 * changes.
 */
import { insertEdgelessTextCommand } from '@labre/affine/gfx/text';
import { Bound } from '@labre/global/gfx';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';

import {
  addText,
  drawn,
  expectBox,
  layoutOf,
  LONG,
  look,
  me,
  modelOf,
  rootOf,
  select,
  setupTextEditor,
  storedBox,
  type,
  until,
} from '../utils/edgeless-text.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';

describe('the stored box of an edgeless text', () => {
  beforeEach(() => setupTextEditor());

  const typeALine = async (paragraph: string) => {
    type(me(), paragraph);
    await drawn();
  };

  /** Two lines, in a box that holds them. */
  const expectTwoLines = (id: string) => {
    const { scale } = modelOf(me(), id).props;
    expect(layoutOf(me(), id).h / scale).toBeGreaterThan(40);
    expectBox(me(), id);
  };

  test.for([
    { zoom: 0.5, scale: 1 },
    { zoom: 1, scale: 2 },
    { zoom: 2, scale: 0.5 },
    { zoom: 6, scale: 1 },
  ])(
    'is the layout size at zoom $zoom, scale $scale',
    async ({ zoom, scale }) => {
      const { id, paragraph } = await addText({ scale });
      await look(me(), zoom, [500, 340]);
      await typeALine(paragraph);
      expectTwoLines(id);
    }
  );

  test.for([false, true])(
    'is the unrotated size of a rotated text (fixed width: %s)',
    async hasMaxWidth => {
      const { id, paragraph } = await addText({ rotate: 45, hasMaxWidth });
      await look(me(), 1);
      await typeALine(paragraph);
      expectTwoLines(id);
    }
  );

  test('is left as it is when the text changes off screen', async () => {
    // Off screen a block is laid out without its content: this text is 220px
    // wide there. It was stored so, and no measure came back for it.
    const { id, paragraph } = await addText({}, LONG);
    await look(me(), 1);
    await typeALine(paragraph);
    expectTwoLines(id);
    const before = storedBox(me(), id);
    expect(modelOf(me(), id).w).toBeGreaterThan(221);

    await look(me(), 1, [50_000, 0]);
    await look(me(), 0.5, [50_000, 0]);
    await typeALine(paragraph);
    expect(storedBox(me(), id)).toBe(before);

    await look(me(), 1);
    expect(storedBox(me(), id), 'looking writes nothing').toBe(before);
    select(me(), [id], true);
    await drawn();
    expect(layoutOf(me(), id).h).toBeGreaterThan(60);
    expectBox(me(), id);
  });

  test('an undo at another zoom can be redone', async () => {
    const { id, paragraph } = await addText();
    await look(me(), 0.7);
    window.doc.resetHistory();
    await typeALine(paragraph);
    await look(me(), 1.3);

    window.doc.undo();
    await drawn();
    expect(window.doc.canRedo).toBe(true);

    window.doc.redo();
    await drawn();
    expectTwoLines(id);
  });

  test('a new text has its box at once, in the step that created it', async () => {
    await look(me(), 2);
    window.doc.resetHistory();
    window.editor.std.command.exec(insertEdgelessTextCommand, {
      x: 400,
      y: 300,
    });
    const texts = () => window.doc.getModelsByFlavour('affine:edgeless-text');
    await until(() =>
      expect(rootOf(me()).gfx.selection.selectedIds).toEqual([texts()[0]?.id])
    );
    await drawn();
    expect(storedBox(me(), texts()[0].id)).toBe('[400,300,220,26]');

    window.doc.undo();
    await drawn();
    expect(texts()).toEqual([]);
    expect(window.doc.canUndo).toBe(false);
  });

  test('a move made before typing can still be undone', async () => {
    // Taking every measured write out of the history breaks it: an undo does
    // not restore a key an untracked write replaced.
    const { id, paragraph } = await addText();
    await look(me(), 1);
    window.doc.resetHistory();
    window.doc.updateBlock(modelOf(me(), id), { xywh: '[500,350,220,26]' });
    window.doc.captureSync();
    await typeALine(paragraph);
    window.doc.undo();
    await drawn();
    window.doc.undo();
    await drawn();
    expect(storedBox(me(), id)).toBe('[400,300,220,26]');
  });

  test('deleting a line gives its height back', async () => {
    const { id } = await addText();
    await look(me(), 1);
    const line = window.doc.addBlock(
      'affine:paragraph',
      { type: 'text', text: new Text('Two') },
      id
    );
    await until(() => expectTwoLines(id));
    window.doc.deleteBlock(window.doc.getBlock(line)!.model);
    await drawn();
    expect(storedBox(me(), id)).toBe('[400,300,220,26]');
  });

  test.for([1, 0.5, 2])(
    'the width handle stops at a card that cannot get narrower, at scale %s',
    async scale => {
      // A linked page's card is 450px at least, in the text's own units. Read
      // in canvas units, that limit refused every width at half scale, and
      // let the card out of its text at 200 %.
      const { id } = await addText({
        scale,
        hasMaxWidth: true,
        xywh: `[400,300,${500 * scale},200]`,
      });
      const { props } = modelOf(me(), id);
      const edgeless = rootOf(me());
      window.doc.addBlock(
        'affine:embed-linked-doc',
        { pageId: 'doc:home', style: 'horizontal' },
        id
      );
      await look(me(), 0.5, [400 + 250 * scale, 700]);
      const width = () => Bound.deserialize(props.xywh).w / scale;
      const dragBy = async (dx: number) => {
        // Steps closer than the capture window are one: these are two.
        window.doc.captureSync();
        edgeless.gfx.selection.set({ elements: [id], editing: false });
        edgeless.dataset.gestureCanvas = 'current';
        const handle = '.handle[aria-label="right"] .resize';
        await until(() =>
          expect(
            document
              .querySelector('edgeless-selected-rect')!
              .shadowRoot!.querySelector(handle)
          ).not.toBeNull()
        );
        const canvas = edgeless.getBoundingClientRect();
        const text = window.editor
          .host!.view.getBlock(id)!
          .querySelector('.edgeless-text-block-container')!
          .getBoundingClientRect();
        await pointerMoveTo(handle, 0.5, 0.5, 1);
        await pointerDown();
        await pointerMoveTo(
          '[data-gesture-canvas="current"]',
          (text.right + dx * scale * 0.5 - canvas.left) / canvas.width,
          (text.top + text.height / 2 - canvas.top) / canvas.height,
          3
        );
        await pointerUp();
      };

      await dragBy(100);
      await until(() => expect(width(), 'widened').toBeGreaterThan(580));
      await drawn();
      const widened = props.xywh;
      await dragBy(-300);
      await until(() => expect(width(), 'narrowed').toBeLessThan(580));
      expect(width(), 'stopped').toBeGreaterThanOrEqual(450);

      window.doc.undo();
      await until(() =>
        expect(props.xywh, 'one undo per gesture').toBe(widened)
      );
      expect(window.doc.canRedo).toBe(true);
    }
  );
});
