import { computePosition, platform } from '@floating-ui/dom';
import { expect, test } from 'vitest';

import { WINDOW_PADDING } from '../context-menu/fit-window.js';
import {
  nestedSubMenuPosition,
  subMenuMiddleware,
} from '../context-menu/sub-menu.js';

// Real Floating UI middleware, with the layout measurements supplied for
// happy-dom. At 390px the six presets opened at x = 17 - 16 - 180 = -179.
function place(
  width: number,
  reference: DOMRect,
  options: Parameters<typeof computePosition>[2],
  panelWidth = 180
) {
  const floating = new DOMRect(0, 0, panelWidth, 218);
  return computePosition(
    document.createElement('button'),
    document.createElement('div'),
    {
      ...options,
      platform: {
        ...platform,
        getElementRects: () => ({ reference, floating }),
        getDimensions: () => floating,
        getClippingRect: () => new DOMRect(0, 0, width, 640),
        convertOffsetParentRelativeRectToViewportRelativeRect: ({ rect }) =>
          rect,
      },
    }
  );
}

test.each([360, 390])(
  'submenus fit a %ipx viewport even when neither side has room',
  async width => {
    for (const options of [
      nestedSubMenuPosition(undefined),
      nestedSubMenuPosition('left'),
      { strategy: 'fixed' as const, middleware: subMenuMiddleware },
    ]) {
      for (const panelWidth of [180, 288]) {
        const { x, y } = await place(
          width,
          new DOMRect(17, 358, width - 30, 30),
          options,
          panelWidth
        );
        expect(x).toBeGreaterThanOrEqual(WINDOW_PADDING);
        expect(x + panelWidth).toBeLessThanOrEqual(width - WINDOW_PADDING);
        expect(y).toBeGreaterThanOrEqual(WINDOW_PADDING);
        expect(y + 218).toBeLessThanOrEqual(640 - WINDOW_PADDING);
      }
    }
  }
);

test('a nested menu still follows its parent when both sides fit', async () => {
  const entry = new DOMRect(600, 120, 200, 30);
  const left = await place(1440, entry, nestedSubMenuPosition('left'));
  const right = await place(1440, entry, nestedSubMenuPosition('right'));
  expect(left.x + 180).toBeLessThan(entry.left);
  expect(right.x).toBeGreaterThan(entry.right);
});
