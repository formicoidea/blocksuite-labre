import { afterEach, expect, it, vi } from 'vitest';

import { VirtualScrollContainer } from '../view-presets/table/pc-virtual/virtual/virtual-scroll.js';

/**
 * The virtual table measures its offset in the page again every second.
 *
 * What it would have caught: that timer going on after the table is gone, one
 * more for each table opened, and each keeping its table in memory.
 */

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('stops measuring its place once disposed', () => {
  vi.useFakeTimers();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  );
  const scroller = document.createElement('div');
  const container = new VirtualScrollContainer({
    xScrollContainer: scroller,
    yScrollContainer: scroller,
  });
  scroller.append(container.content);
  container.init();
  vi.advanceTimersByTime(3000);
  expect(vi.getTimerCount()).toBe(1);
  container.dispose();
  expect(vi.getTimerCount()).toBe(0);
});
