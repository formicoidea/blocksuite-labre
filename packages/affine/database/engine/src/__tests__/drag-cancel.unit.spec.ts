import { afterEach, describe, expect, it, vi } from 'vitest';

import { startDrag } from '../core/utils/drag.js';

/**
 * A drag the browser takes away ends like one the reader gives up.
 *
 * A touch turned into a scroll, a call, a pen out of range: the browser sends
 * `pointercancel` and no `pointerup`.
 *
 * What it would have caught:
 * - the preview left on the page and the table still scrolling by itself;
 * - the row dropped where the cancelled gesture happened to be;
 * - a listener left behind, so the next move drags again.
 */

afterEach(() => {
  document.body.style.cursor = '';
});

describe('a drag the browser cancels', () => {
  it('is cleared, drops nothing and stops listening', () => {
    const ops = {
      onDrag: vi.fn(),
      onMove: vi.fn(),
      onDrop: vi.fn(),
      onClear: vi.fn(),
    };
    startDrag(new MouseEvent('pointerdown'), ops);
    window.dispatchEvent(new PointerEvent('pointercancel'));
    expect(ops.onClear).toHaveBeenCalledTimes(1);
    expect(document.body.style.cursor).toBe('');

    window.dispatchEvent(new PointerEvent('pointermove'));
    window.dispatchEvent(new PointerEvent('pointerup'));
    window.dispatchEvent(new PointerEvent('pointercancel'));
    expect(ops.onMove).not.toHaveBeenCalled();
    expect(ops.onDrop).not.toHaveBeenCalled();
    expect(ops.onClear).toHaveBeenCalledTimes(1);
  });
});
