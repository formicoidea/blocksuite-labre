import {
  type FeaturedEntry,
  FeaturedExtension,
  type ThreadMark,
  ThreadMarksExtension,
} from '@labre/affine/shared/services';
import { Text } from '@labre/store';
import { signal } from '@preact/signals-core';
import { userEvent } from 'vitest/browser';
import { afterEach, assert, expect, test, vi } from 'vitest';

import { addNote, getDocRootBlock, getSurface } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * P6. The unit specs stub geometry. Only a mounted editor can show whether a
 * flag covers a discussion, moves on keyboard focus, or ignores the host's
 * blue across the widget's shadow boundary.
 */
let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

async function mount(mode: 'page' | 'edgeless') {
  const featured$ = signal<readonly FeaturedEntry[]>([]);
  const marks$ = signal<readonly ThreadMark[]>([]);
  cleanup = await setupEditor(mode, [
    FeaturedExtension({ featured$, feature: () => {} }),
    ThreadMarksExtension({ marks$, openThread: () => {} }),
  ]);
  return async (id: string) => {
    const page = mode === 'page';
    const root = page
      ? getDocRootBlock(window.doc, window.editor, 'page')
      : getDocRootBlock(window.doc, window.editor, 'edgeless');
    featured$.value = [
      {
        id: 'release',
        target: page
          ? { kind: 'blocks', blockIds: [id] }
          : { kind: 'frame', frameId: id },
      },
    ];
    const setCount = (count: number) => {
      marks$.value = [
        { targetType: 'block', targetId: id, count, unread: false },
      ];
    };
    setCount(12);
    const find = (widget: string, selector: string) => {
      const host = root.widgetComponents[widget] as HTMLElement | undefined;
      const element = host?.shadowRoot?.querySelector<HTMLElement>(selector);
      assert(element, selector);
      return element;
    };
    return vi.waitFor(
      () => ({
        setCount,
        flag: find(
          'affine-featured-marks-widget',
          '[data-testid="featured-mark"]'
        ),
        edge: find(
          'affine-featured-marks-widget',
          page ? '.featured-bar' : '.featured-frame'
        ),
        thread: find(
          'affine-thread-marks-widget',
          '[data-testid="thread-mark"]'
        ),
      }),
      { timeout: 5000 }
    );
  };
}

async function checkAppearance(
  flag: HTMLElement,
  edge: HTMLElement,
  paint: 'backgroundColor' | 'borderTopColor'
) {
  // Change the token while mounted to catch a hard-coded light theme.
  let shadow = 'none';
  for (const blue of ['rgb(37, 99, 235)', 'rgb(126, 167, 242)']) {
    window.editor.style.setProperty('--labre-featured-color', blue);
    expect(getComputedStyle(flag).color).toBe(blue);
    const style = getComputedStyle(edge);
    expect(style[paint]).toBe(blue);
    expect(style.boxShadow).not.toBe('none');
    expect(style.boxShadow).not.toBe(shadow);
    shadow = style.boxShadow;
    expect(style.animationName).toBe('none');
  }
  const before = flag.getBoundingClientRect();
  await userEvent.keyboard('{Shift}');
  flag.focus({ preventScroll: true });
  expect(flag.matches(':focus-visible')).toBe(true);
  expect(getComputedStyle(flag).outlineStyle).not.toBe('none');
  expect(flag.getBoundingClientRect().toJSON()).toEqual(before.toJSON());
}

test.each([12, 123456])(
  'the page flag clears a discussion of %i messages and the bar stays left',
  async count => {
    const mark = await mount('page');
    const id = window.doc.addBlock(
      'affine:paragraph',
      { text: new Text('Release on 15 January') },
      addNote(window.doc)
    );
    const { flag, edge, thread, setCount } = await mark(id);
    // Both widgets paint on animation frames. Wait for the flag to clear
    // the initial counter, then the wider counter after a live update.
    const clearOfCounter = () => {
      const current = thread.getBoundingClientRect();
      const rect = flag.getBoundingClientRect();
      expect(
        Math.max(rect.left - current.right, rect.top - current.bottom)
      ).toBeGreaterThan(0);
    };
    await vi.waitFor(clearOfCounter, { timeout: 5000 });
    if (count !== 12) {
      const initialWidth = thread.getBoundingClientRect().width;
      setCount(count);
      await vi.waitFor(
        () => {
          expect(thread.getBoundingClientRect().width).toBeGreaterThan(
            initialWidth
          );
          clearOfCounter();
        },
        { timeout: 5000 }
      );
    }
    const block = window.editor.std.view.getBlock(id);
    assert(block);
    const text = block.getBoundingClientRect();
    const bar = edge.getBoundingClientRect();
    const counter = thread.getBoundingClientRect();
    const badge = flag.getBoundingClientRect();
    expect(bar.right).toBeLessThan(text.left);
    expect(Math.abs(bar.top - text.top)).toBeLessThan(2);
    expect(Math.abs(bar.bottom - text.bottom)).toBeLessThan(2);
    expect(counter.left).toBeGreaterThanOrEqual(text.right);
    expect(badge.left).toBeGreaterThan(text.right);
    // Counts have no display cap. Only a long count can force the badge onto
    // the next line in this desktop layout.
    if (count === 12) {
      expect(Math.abs(badge.top - counter.top)).toBeLessThan(2);
    }
    expect(badge.right).toBeLessThanOrEqual(
      window.editor.getBoundingClientRect().right
    );
    await checkAppearance(flag, edge, 'backgroundColor');
    const style = getComputedStyle(flag);
    const ring =
      parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
    expect(
      Math.max(badge.left - counter.right, badge.top - counter.bottom)
    ).toBeGreaterThanOrEqual(ring);
  }
);

test('the frame flag sits outside the upper left corner, opposite the discussion', async () => {
  const mark = await mount('edgeless');
  const root = getDocRootBlock(window.doc, window.editor, 'edgeless');
  const id = window.doc.addBlock(
    'affine:frame',
    { title: new Text('Release'), xywh: '[0,0,320,180]' },
    getSurface(window.doc, window.editor).model.id
  );
  const viewport = root.gfx.viewport;
  viewport.setCenter(160, 90);
  const { flag, edge, thread } = await mark(id);
  const frame = edge.getBoundingClientRect();
  const badge = flag.getBoundingClientRect();
  const counter = thread.getBoundingClientRect();
  const [x, y] = viewport.toViewCoord(0, 0);
  expect(Math.abs(frame.left - (x + viewport.left))).toBeLessThan(2);
  expect(Math.abs(frame.top - (y + viewport.top))).toBeLessThan(2);
  expect(badge.right).toBeLessThan(frame.left);
  expect(frame.left - badge.right).toBeLessThan(badge.width);
  expect(Math.abs(badge.top - frame.top)).toBeLessThan(2);
  expect(Math.abs(counter.left + counter.width / 2 - frame.right)).toBeLessThan(
    2
  );
  await checkAppearance(flag, edge, 'borderTopColor');
});
