import { TranslationExtension } from '@labre/affine/shared/services';
import { afterEach, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { deepQueryAll } from '../utils/deep-query.js';
import { setupEditor } from '../utils/setup.js';

/**
 * GUARD — the first cell of the frame tool's menu is as wide as its word.
 *
 * What it would have caught: a cell cut for "Custom" (60px), which a longer
 * translation overflowed on both sides.
 */

let cleanup: (() => void) | undefined;

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

/** The menu's cells and divider, and its word, as drawn. */
async function openFrameMenu(custom?: string) {
  cleanup = await setupEditor('edgeless', [
    TranslationExtension({
      t: key =>
        key === 'com.labre.frame.dense-menu.custom' ? custom : undefined,
    }),
  ]);
  await wait(300);
  deepQueryAll(document.body, '.edgeless-frame-button')[0].click();
  await wait(500);
  const menu = deepQueryAll(document.body, 'edgeless-frame-menu')[0];
  const [content] = deepQueryAll(menu.shadowRoot!, '.menu-content');
  const items = [...content.children].map(item => item.getBoundingClientRect());
  const word = document.createRange();
  word.selectNodeContents(content.children[0]);
  const [strip] = deepQueryAll(menu.shadowRoot!, '.menu-container-scrollable');
  return { items, word: word.getClientRects(), strip };
}

const gaps = (items: DOMRect[]) =>
  items.slice(1).map((item, index) => item.left - items[index].right);

test.each([
  ['its English word', undefined],
  ['a longer translation', 'Personnalisé'],
  ['a translation of two words', 'Taille personnalisée'],
])('the first cell holds %s', async (_, custom) => {
  const { items, word, strip } = await openFrameMenu(custom);
  const [cell] = items;
  // One line (the template's whitespace may add an empty rect).
  const lines = [...word].filter(rect => rect.width > 0);
  expect(new Set(lines.map(rect => rect.top)).size).toBe(1);
  const left = Math.min(...lines.map(rect => rect.left));
  const right = Math.max(...lines.map(rect => rect.right));
  expect(left - cell.left).toBeGreaterThanOrEqual(8);
  expect(cell.right - right).toBeGreaterThanOrEqual(8);
  // 60px and its borders: what the English word has always had.
  if (custom === undefined) expect(cell.width).toBe(62);
  else expect(cell.width).toBeGreaterThan(62);
  expect(cell.height).toBe(26);
  // The divider and the four formats keep their gaps and widths.
  expect(gaps(items)).toEqual(
    [14, 14, 14, 14, 14].map(gap => expect.closeTo(gap, 0))
  );
  expect(items.slice(2).map(item => item.width)).toEqual([42, 42, 42, 42]);
  expect(strip.scrollWidth).toBeLessThanOrEqual(strip.clientWidth);
});
