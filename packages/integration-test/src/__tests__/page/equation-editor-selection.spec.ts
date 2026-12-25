/**
 * Closing the equation editor leaves the user where they were working
 * (issue #922, upstream toeverything/AFFiNE#16100).
 *
 * The editor is a portal holding the focus. Closing it removed the focused
 * element and gave the selection back to nobody:
 * - an equation block, selected before its editor opened, was not selected
 *   any more once the formula was confirmed: the focus was on `<body>` and
 *   the next keystroke was lost;
 * - an inline equation confirmed without a change lost its caret the same way;
 * - an inline equation that had changed took the caret back even when the
 *   editor was closed by a click in another paragraph, so what was typed next
 *   landed beside the equation, not where the user had clicked.
 * The same click in the paragraph of the equation needs the caret recorded
 * before the formula is written: a real click fires before its
 * `selectionchange`, and the line redrawn in between dropped a caret nobody
 * knew of, so the text landed at the start of the document.
 * That redraw also puts a selection made from right to left back the other way
 * round, so its direction is given back after it.
 * The formula is written in the paragraph's own text: it used to be replaced by
 * a copy, which dropped what a collaborator had typed there meanwhile and left
 * undo without the previous formula.
 * Escape did nothing at all: it closes like Enter and keeps the formula,
 * except during a composition, where both keys are the input method's.
 *
 * Real mouse and keyboard: the focus moves are the browser's own.
 */
import { BlockSelection, TextSelection } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import { Text } from '@labre/store';
import { cdp, userEvent } from 'vitest/browser';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import * as Y from 'yjs';

import { wait } from '../utils/common.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

const SETTLE_MS = 200;
const VIEW_X = 400;
const VIEW_Y = 200;
const AFTER_B = 3;
const EDITOR = 'latex-editor-menu';
const CONFIRM_BUTTON = '.latex-editor-confirm span';

type Mode = 'edgeless' | 'page';

const click = async (selector: string) => {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`nothing at ${selector}`);
  await userEvent.click(element);
  await wait(SETTLE_MS);
};

const press = async (keys: string) => {
  await userEvent.keyboard(keys);
  await wait(SETTLE_MS);
};

const editorOpened = () =>
  vi.waitFor(() =>
    expect(document.activeElement?.closest(EDITOR)).toBeTruthy()
  );

const editorClosed = () =>
  vi.waitFor(() => expect(document.querySelector(EDITOR)).toBeNull());

const CLOSE = {
  Enter: () => press('{Enter}'),
  Escape: () => press('{Escape}'),
  'the confirm button': () => click(CONFIRM_BUTTON),
};
const CLOSINGS = Object.keys(CLOSE) as (keyof typeof CLOSE)[];

const textOf = (id: string) => doc.getBlock(id)?.model.text?.toString();

const formulaOf = (id: string) =>
  doc
    .getBlock(id)
    ?.model.text?.toDelta()
    .map(({ attributes }) => (attributes as { latex?: string })?.latex)
    .find(Boolean);

/** A note holding a paragraph; the caller adds what the test edits. */
async function mount(mode: Mode) {
  onTestFinished(await setupEditor(mode));
  const noteId = doc.addBlock(
    'affine:note',
    { xywh: '[0,0,800,400]' },
    doc.root
  );
  const paragraphId = doc.addBlock(
    'affine:paragraph',
    { text: new Text('above') },
    noteId
  );
  return { noteId, paragraphId };
}

/** Editing the note is what a double click on it does on the canvas. */
async function enter(mode: Mode, noteId: string) {
  await wait(SETTLE_MS);
  if (mode === 'page') return;
  const gfx = editor.host!.std.get(GfxControllerIdentifier);
  gfx.viewport.setViewport(1, [VIEW_X, VIEW_Y]);
  gfx.selection.set({ elements: [noteId], editing: true });
  await wait(SETTLE_MS);
}

/** A finger's tap at the end of `element`: its mouse events come in one go. */
async function tapEnd(element: Element) {
  const frame = window.frameElement!.getBoundingClientRect();
  const scale = frame.width / window.innerWidth;
  const box = element.getBoundingClientRect();
  const x = frame.left + (box.right - 1) * scale;
  const y = frame.top + (box.top + box.height / 2) * scale;
  const session = cdp() as unknown as {
    send: (method: string, params: object) => Promise<unknown>;
  };
  const touch = (type: string, touchPoints: object[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [{ x, y }]);
  await touch('touchEnd', []);
}

const clickEnd = (element: Element) =>
  userEvent.click(element, {
    position: {
      x: element.getBoundingClientRect().width - 1,
      y: element.getBoundingClientRect().height / 2,
    },
  });

describe.each(['page', 'edgeless'] as const)('equation editor, %s', mode => {
  test.each(CLOSINGS)(
    'a block confirmed with %s is selected again, and the next key acts on it',
    async closing => {
      const { noteId } = await mount(mode);
      const equationId = doc.addBlock('affine:latex', { latex: 'a' }, noteId);
      await enter(mode, noteId);
      const isSelected = () =>
        editor
          .host!.selection.filter(BlockSelection)
          .some(({ blockId }) => blockId === equationId);

      await click('.latex-block-container');
      // On the canvas the first press can go to the note's own caret.
      if (!isSelected()) await click('.latex-block-container');
      expect(isSelected()).toBe(true);
      await click('.latex-block-container');
      await editorOpened();
      await press('x');
      await CLOSE[closing]();
      await editorClosed();

      expect(doc.getBlock(equationId)?.model.props).toMatchObject({
        latex: 'ax',
      });
      expect.soft(isSelected()).toBe(true);

      // Enter on a selected block opens a paragraph under it.
      await press('{Enter}');
      await press('next');
      const note = doc.getBlock(noteId)!.model;
      const below = note.children[note.children.length - 1];
      expect(below?.text?.toString()).toBe('next');
    }
  );

  test('Tab indents the equation block that was just confirmed', async () => {
    const { noteId, paragraphId } = await mount(mode);
    const equationId = doc.addBlock('affine:latex', { latex: 'a' }, noteId);
    await enter(mode, noteId);
    await click('.latex-block-container');
    if (!document.querySelector(EDITOR)) await click('.latex-block-container');
    if (!document.querySelector(EDITOR)) await click('.latex-block-container');
    await editorOpened();
    await press('{Enter}');
    await editorClosed();
    // Indenting reads the native range first: on the canvas the one the editor
    // left on the host would hide the selected block.
    await press('{Tab}');
    expect(doc.getBlock(equationId)?.model.parent?.id).toBe(paragraphId);
  });

  const mountInline = async () => {
    const { noteId, paragraphId } = await mount(mode);
    const text = new Text('ab');
    const equationId = doc.addBlock('affine:paragraph', { text }, noteId);
    text.insert(' ', 1, { latex: 'a' } as never);
    await enter(mode, noteId);
    await click('affine-latex-node');
    await editorOpened();
    return { paragraphId, equationId };
  };

  test.each(CLOSINGS)(
    'an inline equation confirmed unchanged with %s gives the caret back after it',
    async closing => {
      const { equationId } = await mountInline();
      await CLOSE[closing]();
      await editorClosed();
      await press('Z');
      expect(textOf(equationId)).toBe('a Zb');
    }
  );

  test.each(CLOSINGS)(
    'an inline equation changed and confirmed with %s keeps the formula and puts the caret after it',
    async closing => {
      const { equationId } = await mountInline();
      const yText = () => doc.getBlock(equationId)?.model.text?.yText;
      const before = yText();
      doc.resetHistory();
      await press('x');
      await CLOSE[closing]();
      await editorClosed();
      expect(formulaOf(equationId)).toBe('ax');
      await press('{Control>}z{/Control}');
      expect(formulaOf(equationId)).toBe('a');
      await press('{Control>}y{/Control}');
      expect(formulaOf(equationId)).toBe('ax');
      await press('Z');
      expect(textOf(equationId)).toBe('a Zb');
      expect(formulaOf(equationId)).toBe('ax');
      expect(yText()).toBe(before);
    }
  );

  test.each(['Enter', 'Escape'])(
    '%s during a composition leaves the editor open',
    async key => {
      await mountInline();
      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          isComposing: true,
          bubbles: true,
          composed: true,
        })
      );
      await wait(SETTLE_MS);
      expect(document.querySelector(EDITOR)).not.toBeNull();
    }
  );

  test.each([
    { gesture: 'a click', act: clickEnd },
    { gesture: 'a tap', act: tapEnd },
  ])(
    '$gesture in its own paragraph closes a changed inline equation and keeps the caret there',
    async ({ act }) => {
      const { equationId } = await mountInline();
      await press('x');
      const last = [
        ...document.querySelectorAll(`[data-block-id="${equationId}"] v-text`),
      ].at(-1)!;
      expect(last.textContent).toContain('b');
      await act(last);
      await editorClosed();
      await wait(SETTLE_MS);
      await press('Z');
      expect(doc.getBlock(equationId)?.model.text?.toDelta()).toEqual([
        { insert: 'a' },
        { insert: ' ', attributes: { latex: 'ax' } },
        { insert: 'bZ' },
      ]);
    }
  );

  test.each([
    { formula: 'a changed', typed: 'x' },
    { formula: 'an unchanged', typed: '' },
  ])(
    'text selected from right to left closes $formula inline equation and keeps its direction',
    async ({ typed }) => {
      const { equationId } = await mountInline();
      doc.getBlock(equationId)!.model.text!.insert('cdefgh', AFTER_B);
      await wait(SETTLE_MS);
      if (typed) await press(typed);
      [
        ...document.querySelectorAll(`[data-block-id="${equationId}"] v-text`),
      ].at(-1)!.id = 'last-text';
      await pointerMoveTo('#last-text', 0.9, 0.5);
      await pointerDown();
      await pointerMoveTo('#last-text', 0.5, 0.5);
      await pointerUp();
      await editorClosed();
      await wait(SETTLE_MS);

      const held = () => editor.host!.selection.find(TextSelection)!;
      const { from, reverse } = held();
      expect(from.length).toBeGreaterThan(0);
      expect.soft(reverse).toBe(true);
      // The end that moves is the left one, where the gesture stopped.
      await press('{Shift>}{ArrowLeft}{/Shift}');
      expect(held().from).toMatchObject({
        index: from.index - 1,
        length: from.length + 1,
      });
    }
  );

  test('what a collaborator types beside the equation while it is edited is kept', async () => {
    const { equationId } = await mountInline();
    const { spaceDoc } = doc;
    const peer = new Y.Doc();
    onTestFinished(() => peer.destroy());
    Y.applyUpdate(peer, Y.encodeStateAsUpdate(spaceDoc));
    const blocks = peer.getMap('blocks') as Y.Map<Y.Map<unknown>>;
    const peerText = () => blocks.get(equationId)!.get('prop:text') as Y.Text;

    // Both sides write before either hears of the other.
    await press('x');
    await press('{Enter}');
    await editorClosed();
    peerText().insert(0, 'start ');
    peerText().insert(peerText().length, ' end');
    Y.applyUpdate(spaceDoc, Y.encodeStateAsUpdate(peer), 'peer');
    Y.applyUpdate(peer, Y.encodeStateAsUpdate(spaceDoc));
    await wait(SETTLE_MS);

    expect(textOf(equationId)).toBe('start a b end');
    expect(formulaOf(equationId)).toBe('ax');
    expect(peerText().toDelta()).toEqual(
      doc.getBlock(equationId)!.model.text!.toDelta()
    );
  });

  test('a click in another paragraph closes a changed inline equation and keeps the caret there', async () => {
    const { paragraphId, equationId } = await mountInline();
    await press('x');
    await click(`[data-block-id="${paragraphId}"] v-text`);
    await editorClosed();
    await press('Z');
    expect.soft(textOf(equationId)).toBe('a b');
    expect(textOf(paragraphId)).toContain('Z');
  });
});
