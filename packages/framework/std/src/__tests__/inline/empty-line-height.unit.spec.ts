/**
 * An empty line is exactly one line high, whatever `white-space` the host gives
 * the editor.
 *
 * What it would have caught: `v-line` rendered its empty line from a template
 * with a line break before and after the `<div>`. Under `white-space: pre-wrap`,
 * which the canvas text and connector label editors set, those breaks are text
 * to lay out: the line was five lines high with its caret on the third, so Enter
 * sent the caret three lines down instead of one.
 */
import { afterEach, expect, test } from 'vitest';
import * as Y from 'yjs';

import { effects } from '../../effects.js';
import { InlineEditor } from '../../inline/index.js';

effects();

const LINE_HEIGHT = 20;

let unmount: (() => void) | undefined;

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

test.each(['normal', 'pre-wrap', 'break-spaces'])(
  'empty lines take one line under white-space: %s',
  async whiteSpace => {
    const yText = new Y.Doc().getText('text');
    yText.insert(0, 'a\n\nb\n');
    const root = document.createElement('div');
    root.style.lineHeight = `${LINE_HEIGHT}px`;
    root.style.whiteSpace = whiteSpace;
    document.body.append(root);
    const editor = new InlineEditor(yText);
    editor.mount(root);
    unmount = () => {
      editor.unmount();
      root.remove();
    };
    await editor.waitForUpdate();

    const lines = Array.from(root.querySelectorAll('v-line'));
    expect(lines.map(line => line.getBoundingClientRect().height)).toEqual(
      lines.map(() => LINE_HEIGHT)
    );

    const texts = lines.map(line => line.querySelector('[data-v-text]')!);
    const top = texts[0].getBoundingClientRect().top;
    expect(texts.map(text => text.getBoundingClientRect().top - top)).toEqual(
      texts.map((_, index) => index * LINE_HEIGHT)
    );
  }
);
