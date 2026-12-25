/**
 * When a client corrects the box of an edgeless text it did not change (#921).
 *
 * A box can be wrong or absent when a text opens: a client with no screen
 * wrote it, or an older version did. Opening and looking write nothing. The
 * box is corrected by the first gesture of someone who can write on this text
 * (a click on it, editing, moving, resizing, rotating it), before the gesture
 * reads it, so an undo brings back the place the text was at.
 *
 * It was once repaired two seconds after the opening. That wrote wrong boxes
 * over right ones: a font still to be loaded gives another height, a text off
 * screen collapses to its least width. And it hid the moves made before it
 * from the history.
 */
import { FontFamily } from '@labre/affine/model';
import { insertEdgelessTextCommand } from '@labre/affine/gfx/text';
import { Bound } from '@labre/global/gfx';
import { beforeEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';

import {
  addText,
  drawn,
  expectBox,
  fontIsIn,
  fontLoader,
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
  yBlock,
} from '../utils/edgeless-text.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';

const NETWORK = 'network';
const MISSING = '/no-such-font.woff2';

let updates = 0;

/** Leave the canvas, let `whileClosed` write as someone else, come back. */
const reopen = async (whileClosed: () => void = () => {}) => {
  const { editor, store } = me();
  editor.mode = 'page';
  await editor.updateComplete;
  store.doc.spaceDoc.transact(whileClosed, NETWORK);
  store.resetHistory();
  editor.mode = 'edgeless';
  await editor.updateComplete;
  await fontIsIn(FontFamily.Inter);
  await look(me(), 1);
  updates = 0;
  store.doc.spaceDoc.on('update', () => updates++);
};

/** A text of one line at (400, 300), opened with `box` for a box. */
const openWith = async (
  box: string | undefined,
  props: Record<string, unknown> = {},
  text?: string
) => {
  const added = await addText(props, text);
  await reopen(() => {
    const block = yBlock(window.doc, added.id);
    if (box) block.set('prop:xywh', box);
    else block.delete('prop:xywh');
  });
  return added;
};

/** Every font asked for has come, or failed. */
const allFontsAreIn = async () => {
  await fontLoader().ready.catch(() => {});
  await drawn();
};

/** Move the mouse to a point of the canvas. */
const pointAt = async (x: number, y: number, steps = 1) => {
  const root = rootOf(me());
  root.dataset.gestureCanvas = 'current';
  const { width, height } = root.getBoundingClientRect();
  const [vx, vy] = root.gfx.viewport.toViewCoord(x, y);
  await pointerMoveTo(
    '[data-gesture-canvas="current"]',
    vx / width,
    vy / height,
    steps
  );
};

const click = async (x: number, y: number) => {
  await pointAt(x, y);
  await pointerDown();
  await pointerUp();
  await drawn();
};

const drag = async (to: [number, number]) => {
  await pointerDown();
  await drawn();
  await pointAt(...to, 8);
  await drawn();
  await pointerUp();
  await drawn();
};

const WRONG = '[400,300,320,90]';

/** Two editors in turn, each up to seven seconds before it asks for Lora. */
const TWICE_LATE = 30_000;

describe('opening a text', () => {
  beforeEach(() => setupTextEditor());

  test(
    'keeps a right box whose font is still to come',
    async () => {
      const { id, paragraph } = await addText(
        { fontFamily: FontFamily.Lora, hasMaxWidth: true },
        LONG
      );
      await fontIsIn(FontFamily.Lora);
      type(me(), paragraph);
      await until(() => expectBox(me(), id));
      const right = storedBox(me(), id);

      await reopen();
      // Otherwise this proves nothing: the fallback has another height.
      expect(layoutOf(me(), id).h).not.toBe(modelOf(me(), id).h);
      await allFontsAreIn();
      expectBox(me(), id);
      expect(storedBox(me(), id)).toBe(right);
      expect(updates).toBe(0);
    },
    TWICE_LATE
  );

  test('keeps a right box looked at, then left off screen', async () => {
    const { id, paragraph } = await addText({}, LONG);
    type(me(), paragraph);
    await until(() => expectBox(me(), id));
    expect(modelOf(me(), id).w).toBeGreaterThan(221);
    const right = storedBox(me(), id);

    await reopen();
    await look(me(), 1, [50_000, 0]);
    expect(layoutOf(me(), id).w, 'collapsed').toBe(220);
    await allFontsAreIn();
    await look(me(), 1);
    expect(storedBox(me(), id)).toBe(right);
    expect(updates).toBe(0);
  });

  test.for([
    { name: 'wrong', box: WRONG },
    { name: 'absent', box: undefined },
  ])('writes nothing over a box that is $name', async ({ box }) => {
    const { id } = await openWith(box, { rotate: 45 });
    await look(me(), 2);
    await look(me(), 0.5);
    // Programmatic, as a resized window or a panel does; and a marquee.
    select(me(), [id]);
    await allFontsAreIn();
    expect(storedBox(me(), id)).toBe(box);
    expect(updates).toBe(0);
  });

  test('shows the text whole, and nothing is written', async () => {
    const other = await addText({ xywh: '[800,300,220,26]' });
    // As a client with no screen writes one: a guess for the height.
    const { id } = await openWith(
      '[400,300,320,50]',
      { hasMaxWidth: true, xywh: '[400,300,320,50]' },
      LONG + LONG
    );
    const { gfx } = rootOf(me());
    const { h } = layoutOf(me(), id);
    expect(h).toBeGreaterThan(100);

    // The pointer and a marquee, on its last line.
    expect(gfx.getElementByPoint(410, 300 + h - 10)?.id).toBe(id);
    const marquee = new Bound(350, 300 + h - 20, 100, 60);
    expect(gfx.getElementsByBound(marquee).map(({ id }) => id)).toEqual([id]);

    // The selection frame.
    select(me(), [id]);
    await drawn();
    const frames = document.querySelector(
      'edgeless-selected-rect'
    )!.shadowRoot!;
    const expectWhole = (selector: string) => {
      const { width, height } = frames
        .querySelector(selector)!
        .getBoundingClientRect();
      expect(Math.abs(width - 320)).toBeLessThan(4);
      expect(Math.abs(height - h)).toBeLessThan(4);
    };
    expectWhole('.affine-edgeless-selected-rect');
    // And its own outline among several.
    select(me(), [id, other.id]);
    await drawn();
    expectWhole('.element-handle');
    select(me(), []);

    // Its last lines, when the first ones are above the screen.
    const { height: screen } = gfx.viewport;
    await look(me(), 1, [500, 300 + h - 30 + screen / 2]);
    const block = window.editor.host!.view.getBlock(id)!;
    expect(block.style.visibility).toBe('visible');

    expect(storedBox(me(), id)).toBe('[400,300,320,50]');
    expect(updates).toBe(0);

    // A click on the last line is a click on this text.
    await look(me(), 1);
    await click(410, 300 + h - 10);
    expectBox(me(), id);
    expect(modelOf(me(), id).externalXYWH).toBeUndefined();
  });

  test('leaves a move made at once in the history', async () => {
    const { id } = await openWith(WRONG, { rotate: 45 });
    window.doc.updateBlock(modelOf(me(), id), { xywh: '[600,400,320,90]' });
    await allFontsAreIn();
    expectBox(me(), id, [600, 400]);
    window.doc.undo();
    await drawn();
    expectBox(me(), id);
    expect(window.doc.canUndo).toBe(false);
    // The undo brought the wrong box back, which was then corrected.
    window.doc.redo();
    await drawn();
    expectBox(me(), id, [600, 400]);
    expect(window.doc.canRedo).toBe(false);
  });

  test('shows it where a peer moved it while it was off screen', async () => {
    const box = '[400,300,320,50]';
    const { id } = await openWith(box, { hasMaxWidth: true, xywh: box }, LONG);
    const { h } = layoutOf(me(), id);
    expect(h).toBeGreaterThan(60);
    await look(me(), 1, [50_000, 0]);
    const moved = '[500,400,320,50]';
    window.doc.doc.spaceDoc.transact(
      () => yBlock(window.doc, id).set('prop:xywh', moved),
      NETWORK
    );
    await look(me(), 1);
    const [x, y, w, height] = JSON.parse(modelOf(me(), id).externalXYWH!);
    expect([x, y, w]).toEqual([500, 400, 320]);
    expect(Math.abs(height - h)).toBeLessThan(1);
    expect(storedBox(me(), id)).toBe(moved);
  });
});

describe('the first gesture on a text whose box is wrong', () => {
  beforeEach(() => setupTextEditor());

  /** One Ctrl+Z takes the gesture back, and only it. */
  const expectOneStepBack = async (id: string) => {
    window.doc.undo();
    await drawn();
    expectBox(me(), id);
    expect(window.doc.canUndo).toBe(false);
    expect(window.doc.canRedo).toBe(true);
  };

  test('a click corrects it, outside the history', async () => {
    const { id } = await openWith(WRONG, { rotate: 45 });
    await click(510, 313);
    expect(rootOf(me()).gfx.selection.has(id)).toBe(true);
    expectBox(me(), id);
    expect(updates).toBe(1);
    expect(window.doc.canUndo).toBe(false);
    await click(510, 313);
    expect(updates).toBe(1);
  });

  test.for(['readonly', 'locked', 'held by a peer'])(
    'a click on a text that is %s writes nothing',
    async state => {
      const { id } = await openWith(WRONG, {
        lockedBySelf: state === 'locked',
      });
      const { selection } = rootOf(me()).gfx;
      if (state === 'readonly') window.doc.readonly = true;
      if (state === 'held by a peer') selection.remoteSelectedSet.add(id);
      await click(510, 313);
      // A click selects nothing on a document that cannot be written.
      expect(selection.has(id)).toBe(state !== 'readonly');
      expect(storedBox(me(), id)).toBe(WRONG);
      expect(updates).toBe(0);
    }
  );

  test('entering it corrects it, outside the history', async () => {
    const { id, paragraph } = await openWith(WRONG);
    select(me(), [id], true);
    await drawn();
    expectBox(me(), id);
    expect(window.doc.canUndo).toBe(false);
    type(me(), paragraph);
    await drawn();
    expectBox(me(), id);
    await expectOneStepBack(id);
  });

  test('a drag moves a right box, and is undone to where it was', async () => {
    const { id } = await openWith(WRONG);
    select(me(), [id]);
    await pointAt(410, 313);
    await drag([510, 413]);
    expectBox(me(), id, [500, 400]);
    await expectOneStepBack(id);
  });

  test('an arrow key moves a right box', async () => {
    const { id } = await openWith(WRONG);
    select(me(), [id]);
    await userEvent.keyboard('{ArrowRight}');
    await drawn();
    expectBox(me(), id, [401, 300]);
  });

  test.for(['resize', 'rotate'])(
    'a %s starts from a right box',
    async gesture => {
      const { id } = await openWith(WRONG);
      select(me(), [id]);
      await drawn();
      await pointerMoveTo(
        `.handle[aria-label="bottom-right"] .${gesture}`,
        0.5,
        0.5,
        1
      );
      await drag(gesture === 'resize' ? [840, 404] : [500, 500]);
      const { rotate, scale } = modelOf(me(), id).props;
      if (gesture === 'resize') expect(scale).toBeGreaterThan(1.2);
      else expect(rotate).not.toBe(0);
      const [x, y] = JSON.parse(storedBox(me(), id)!);
      expect([Math.round(x), Math.round(y)]).toEqual([400, 300]);
      expectBox(me(), id, [x, y]);
      await expectOneStepBack(id);
    }
  );

  test('an edit that leaves the size as it was corrects it', async () => {
    const { id } = await openWith(WRONG);
    window.doc.updateBlock(modelOf(me(), id), { textAlign: 'right' as never });
    await drawn();
    expectBox(me(), id);
    await expectOneStepBack(id);
  });

  test('waits for the font the text is written in', async () => {
    const { id } = await openWith(
      WRONG,
      { fontFamily: FontFamily.Lora, hasMaxWidth: true },
      LONG
    );
    await click(510, 313);
    expect(updates).toBe(0);
    await allFontsAreIn();
    expect(updates, 'the font is no gesture').toBe(0);
    await click(510, 313);
    expectBox(me(), id);
    expect(updates).toBe(1);
  });

  test('comes too late for the history to lose a move', async () => {
    // Moved before its font came, so with its wrong size; corrected after.
    const { id } = await openWith(WRONG, { fontFamily: FontFamily.Lora });
    select(me(), [id]);
    await pointAt(410, 313);
    await drag([510, 413]);
    expect(storedBox(me(), id)).toBe('[500,400,320,90]');
    await allFontsAreIn();
    select(me(), []);
    await click(610, 413);
    expectBox(me(), id, [500, 400]);
    await expectOneStepBack(id);
  });
});

describe('a text whose font never comes', () => {
  beforeEach(() => setupTextEditor({ lora: MISSING }));

  test('is not measured in the fallback', async () => {
    const { id, paragraph } = await openWith(WRONG, {
      fontFamily: FontFamily.Lora,
    });
    await allFontsAreIn();
    await click(510, 313);
    type(me(), paragraph);
    await drawn();
    expect(storedBox(me(), id)).toBe(WRONG);
  });
});

describe('a new text whose font is missing', () => {
  beforeEach(() => setupTextEditor({ inter: MISSING, lora: MISSING }));

  // A new text starts 50px wide and takes the width of its words until it is
  // left, or until an input method ends: from then on the width is its own.
  test.for(
    [FontFamily.Lora, FontFamily.Inter].flatMap(fontFamily =>
      ['left', 'composed'].map(end => ({ fontFamily, end }))
    )
  )(
    'keeps the width of its words: $fontFamily, $end',
    async ({ fontFamily, end }) => {
      await allFontsAreIn();
      await look(me(), 1);
      window.editor.std.command.exec(insertEdgelessTextCommand, {
        x: 400,
        y: 300,
      });
      const [model] = window.doc.getModelsByFlavour('affine:edgeless-text');
      const { id } = model;
      window.doc.updateBlock(model, { fontFamily });
      const { selection } = rootOf(me()).gfx;
      await until(() => expect(selection.selectedIds).toEqual([id]));
      type(me(), model.children[0].id, LONG);
      await until(() => expect(layoutOf(me(), id).w).toBeGreaterThan(221));
      await drawn();
      const { w, h } = layoutOf(me(), id);

      if (end === 'left') select(me(), []);
      else
        window.editor
          .host!.view.getBlock(id)!
          .dispatchEvent(new CompositionEvent('compositionend'));
      await drawn();
      expect(modelOf(me(), id).props.hasMaxWidth).toBe(true);
      expect(layoutOf(me(), id)).toEqual({ w, h });
      expectBox(me(), id);
    }
  );
});
