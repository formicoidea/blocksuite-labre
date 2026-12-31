/**
 * In Firefox, Delete at the start of a line removed nothing, or the wrong text.
 * For a forward deletion Firefox walks the START of the `beforeinput` target
 * range back over the invisible nodes that precede the line (Lit markers,
 * template whitespace); its END is right, graphemes and words included. These
 * specs would have caught the three shapes recorded in Firefox 157:
 * - first line of a paragraph: the start is a whitespace text node outside the
 *   inline root, the range did not resolve and nothing was deleted;
 * - document title: the start is the inline root, read as the end of the first
 *   text, so everything but the first character was deleted;
 * - line after a soft break: same start, so the line break was deleted instead
 *   of the character.
 *
 * Only chromium runs here, so the Firefox target ranges are synthesised.
 */
import { afterEach, describe, expect, test, vi } from 'vitest';
import * as Y from 'yjs';

import { effects } from '../../effects.js';
import { InlineEditor } from '../../inline/index.js';

effects();

type Point = [node: Node, offset: number];
type WithBeforeInput = { _onBeforeInput(event: InputEvent): Promise<void> };

let teardown = () => {};
afterEach(() => teardown());

async function setup(
  text: string,
  options?: ConstructorParameters<typeof InlineEditor>[1]
) {
  const yText = new Y.Doc().getText('text');
  yText.insert(0, text);
  const editor = new InlineEditor(yText, options);
  const container = document.createElement('div');
  const whitespace = document.createTextNode('\n      ');
  const root = document.createElement('div');
  container.append(whitespace, root);
  document.body.append(container);
  editor.mount(root);
  await editor.waitForUpdate();

  teardown = () => {
    document.getSelection()?.removeAllRanges();
    editor.unmount();
    container.remove();
  };

  const point = (index: number): Point => {
    const range = editor.toDomRange({ index, length: 0 });
    if (!range) throw new Error('range not resolvable');
    return [range.startContainer, range.startOffset];
  };

  /** Fires with a caret at `caret`; it and `end` are an index or a point. */
  const fire = async (
    inputType: string,
    caret: number | Point,
    start: Point,
    end: number | Point
  ) => {
    document
      .getSelection()!
      .setPosition(...(typeof caret === 'number' ? point(caret) : caret));
    const [endContainer, endOffset] =
      typeof end === 'number' ? point(end) : end;
    await (editor.eventService as unknown as WithBeforeInput)._onBeforeInput({
      inputType,
      data: null,
      dataTransfer: null,
      preventDefault: vi.fn(),
      getTargetRanges: () => [
        {
          startContainer: start[0],
          startOffset: start[1],
          endContainer,
          endOffset,
        },
      ],
    } as unknown as InputEvent);
  };

  /** The inline root, at the offset of a line: the start Firefox reports. */
  const rootStart = (line: number): Point => [
    root,
    Array.from(root.childNodes).indexOf(root.querySelectorAll('v-line')[line]),
  ];

  return { editor, fire, point, root, rootStart, whitespace };
}

describe('Delete at the start of a line (Firefox target ranges)', () => {
  test('the target range starts outside the inline root', async () => {
    const { editor, fire, whitespace } = await setup('hello world');
    await fire('deleteContentForward', 0, [whitespace, 0], 1);
    expect(editor.yTextString).toBe('ello world');
    expect(editor.getInlineRange()).toEqual({ index: 0, length: 0 });
  });

  test('the target range starts at the inline root', async () => {
    const { editor, fire, rootStart } = await setup('hello world');
    await fire('deleteContentForward', 0, rootStart(0), 1);
    expect(editor.yTextString).toBe('ello world');
  });

  test('after a soft break, the character goes and the break stays', async () => {
    const { editor, fire, rootStart } = await setup('abc\ndef');
    await fire('deleteContentForward', 4, rootStart(1), 5);
    expect(editor.yTextString).toBe('abc\nef');
    expect(editor.getInlineRange()).toEqual({ index: 4, length: 0 });
  });

  test.each([
    ['surrogate pair', '😀'],
    ['joined emoji', '👩‍👩‍👧'],
    ['combining mark', 'é'],
  ])('one press removes one whole grapheme: %s', async (_, grapheme) => {
    const { editor, fire, whitespace } = await setup(`${grapheme}b`);
    await fire('deleteContentForward', 0, [whitespace, 0], grapheme.length);
    expect(editor.yTextString).toBe('b');
  });

  test.each([
    ['deleteWordForward', 6, 'world\nnext'],
    ['deleteSoftLineForward', 11, '\nnext'],
    ['deleteHardLineForward', 11, '\nnext'],
  ])('%s removes up to the end of its target', async (type, end, expected) => {
    const { editor, fire, whitespace } = await setup('hello world\nnext');
    await fire(type, 0, [whitespace, 0], end);
    expect(editor.yTextString).toBe(expected);
  });
});

describe('Delete before an embed (a mention)', () => {
  const EMBED = { insert: ' ', attributes: { reference: true } };
  const TEXT = { insert: 'xyz' };
  test.each([
    ['in a text', [{ insert: 'abc ' }, EMBED, TEXT], 4, 'abc xyz'],
    ['at the start', [EMBED, TEXT], 0, 'xyz'],
    ['before another one', [EMBED, EMBED, TEXT], 0, ' xyz'],
    ['between two', [EMBED, EMBED, TEXT], 1, ' xyz'],
  ])('%s, it goes alone', async (_, delta, caret, expected) => {
    const { editor, fire, point, root } = await setup('', {
      isEmbed: d => !!(d.attributes as { reference?: true })?.reference,
    });
    editor.yText.applyDelta(delta);
    await editor.waitForUpdate();
    // As recorded in Firefox 157: the target runs past the embed, into 'x'.
    const end = editor.yTextLength - 2;
    await fire('deleteContentForward', point(caret), [root, 0], end);
    expect(editor.yTextString).toBe(expected);
    expect(editor.getInlineRange()).toEqual({ index: caret, length: 0 });
  });
});

describe('guards: deletions whose target range is right', () => {
  test('Delete in the middle of a line', async () => {
    const { editor, fire, point } = await setup('hello world');
    await fire('deleteContentForward', 4, point(4), 5);
    expect(editor.yTextString).toBe('hell world');
  });

  test('a caret on the inline root does not replace a right target', async () => {
    const { editor, fire, point, rootStart } = await setup('hello world');
    await fire('deleteContentForward', rootStart(0), point(0), 1);
    expect(editor.yTextString).toBe('ello world');
  });

  test('Delete at the end of a line joins the next one', async () => {
    const { editor, fire, point } = await setup('abc\ndef');
    await fire('deleteContentForward', 3, point(3), 4);
    expect(editor.yTextString).toBe('abcdef');
  });

  test('Delete before an embed removes it (Chromium targets the v-element)', async () => {
    const { editor, fire, root } = await setup('a x', {
      isEmbed: delta => !!delta.attributes?.code,
    });
    editor.yText.format(1, 1, { code: true });
    await editor.waitForUpdate();
    const embed = root.querySelector('[data-v-embed="true"]')!.parentElement!;
    await fire('deleteContentForward', 1, [embed, 0], [embed, 2]);
    expect(editor.yTextString).toBe('ax');
  });

  test('a backward deletion still starts where its target does', async () => {
    const { editor, fire, point } = await setup('hello world');
    await fire('deleteWordBackward', 11, point(6), 11);
    expect(editor.yTextString).toBe('hello ');
  });

  test('Backspace after a soft break joins the previous line', async () => {
    const { editor, fire, point } = await setup('abc\ndef');
    await fire('deleteContentBackward', 4, point(3), 4);
    expect(editor.yTextString).toBe('abcdef');
  });
});
