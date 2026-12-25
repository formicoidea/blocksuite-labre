import { signal } from '@preact/signals-core';
import { cdp } from 'vitest/browser';
import { afterEach, describe, expect, test } from 'vitest';

import { setupEditor } from '../utils/setup.js';

/**
 * **The two decimals buttons of a number's format are a finger wide.**
 *
 * They measured 24 pixels a side whatever the pointer, in both tables (the
 * plain one and the virtual one, each with its own bar).
 *
 * What it would have caught:
 * - a button under 44 pixels on a touch screen;
 * - a mouse's menu growing with it.
 */

const TOUCH_PX = 44;
const MOUSE_PX = 24;
const BARS = [
  'affine-database-number-format-bar',
  'virtual-database-number-format-bar',
];

const session = () =>
  cdp() as unknown as {
    send: (method: string, params: object) => Promise<unknown>;
  };
const touch = (enabled: boolean) =>
  session().send('Emulation.setTouchEmulationEnabled', { enabled });

let cleanup: (() => void) | undefined;

afterEach(async () => {
  await touch(false);
  cleanup?.();
  cleanup = undefined;
});

async function sizes(tag: string) {
  const bar = document.createElement(tag) as HTMLElement & {
    column: unknown;
    updateComplete: Promise<unknown>;
  };
  bar.column = { data$: signal({ decimal: 1 }) };
  document.body.append(bar);
  await bar.updateComplete;
  const boxes = [...bar.shadowRoot!.querySelectorAll('button')].map(button =>
    button.getBoundingClientRect()
  );
  bar.remove();
  return boxes.map(({ width, height }) => [width, height]);
}

describe('the decimals buttons', () => {
  test.each(BARS)('%s: a finger wide on touch only', async tag => {
    cleanup = await setupEditor('page');
    await touch(true);
    expect(matchMedia('(pointer: coarse)').matches).toBe(true);
    expect(await sizes(tag)).toEqual([
      [TOUCH_PX, TOUCH_PX],
      [TOUCH_PX, TOUCH_PX],
    ]);
    await touch(false);
    expect(await sizes(tag)).toEqual([
      [MOUSE_PX, MOUSE_PX],
      [MOUSE_PX, MOUSE_PX],
    ]);
  });
});
