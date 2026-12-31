import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createPopper } from '../create-popper.js';

/**
 * A closed menu leaves the screen, whatever its slide was doing.
 *
 * What it would have caught: the removal waited for `transitionend` alone. A
 * menu closed in the frame it opened never moved, so no transition ended, and
 * the enter frame still queued then slid it in for good; the same for a menu
 * hidden mid-slide, or with no transition at all.
 */
const DURATION = 230;

describe('createPopper', () => {
  let reference: HTMLElement;
  const onClose = vi.fn();
  const onDispose = vi.fn();
  const open = () =>
    createPopper('div', reference, { duration: DURATION, onClose, onDispose });
  const shown = () => reference.shadowRoot!.childElementCount;

  beforeEach(() => {
    vi.useFakeTimers();
    reference = document.createElement('div');
    reference.attachShadow({ mode: 'open' });
    document.body.append(reference);
  });
  afterEach(() => {
    reference.remove();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  test('closed in the frame it opened, it neither slides in nor stays', () => {
    const popper = open();
    popper.dispose();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDispose).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(popper.element.style.transform).not.toBe('translateY(0)');
    vi.advanceTimersByTime(DURATION);
    expect(shown()).toBe(0);
    expect(onDispose).toHaveBeenCalledTimes(1);
  });

  test('closed with no transition to end, it is removed all the same', () => {
    const popper = open();
    vi.advanceTimersByTime(1000);
    popper.dispose();
    popper.element.dispatchEvent(new Event('transitioncancel'));
    vi.advanceTimersByTime(DURATION * 2);
    expect(shown()).toBe(0);
    expect(onDispose).toHaveBeenCalledTimes(1);
  });

  test('removed once: the transition, then the clock, then a second close', () => {
    const popper = open();
    vi.advanceTimersByTime(1000);
    popper.dispose();
    popper.element.dispatchEvent(new Event('transitionend'));
    expect(onDispose).toHaveBeenCalledTimes(1);

    // The clock of the first must not take the second one away.
    const next = open();
    expect(next).not.toBe(popper);
    popper.dispose();
    vi.advanceTimersByTime(DURATION * 2);
    expect(shown()).toBe(1);
    expect(next.element.isConnected).toBe(true);
    expect(onDispose).toHaveBeenCalledTimes(1);
  });

  test('reopened while it leaves, it stays, and closes again', () => {
    const popper = open();
    vi.advanceTimersByTime(1000);
    popper.dispose();
    vi.advanceTimersByTime(DURATION / 2);
    expect(open()).toBe(popper);
    vi.advanceTimersByTime(1000);
    expect(shown()).toBe(1);
    expect(popper.element.style.transform).toBe('translateY(0)');
    expect(onDispose).not.toHaveBeenCalled();

    // Reopened, then closed before the frame that would slide it back in.
    popper.dispose();
    open();
    popper.dispose();
    vi.advanceTimersByTime(DURATION * 2);
    expect(shown()).toBe(0);
    expect(onDispose).toHaveBeenCalledTimes(1);
  });
});
