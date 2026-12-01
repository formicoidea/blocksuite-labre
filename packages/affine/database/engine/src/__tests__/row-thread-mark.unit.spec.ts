import { render, type TemplateResult } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { DataViewRootUILogic } from '../core/data-view.js';
import { englishWording } from '../core/utils/wording.js';
import type { SingleView } from '../core/view-manager/single-view.js';
import {
  clickOnThreadMark,
  renderRowThreadMark,
  type RowThreadMark,
} from '../core/view/row-thread-mark.js';

/**
 * A row's discussion bubble (PO request of 2026-12-01): drawn only for a row
 * the host marks with a count above 0, the count shown, the accent when
 * unread, and a click asks for the row's discussion as "Discuss" does.
 *
 * What it would have caught: a bubble on every row (a host with the seam
 * but no mark), a bubble for a count of 0, or a click that also opens the
 * row (the click bubbling to the row or card underneath).
 */

afterEach(() => {
  document.body.innerHTML = '';
});

const view = {} as SingleView;
/** Any count above 0: the host's number of discussions on the row. */
const SOME = 3;

function mount(mark: RowThreadMark | undefined, withSeam = true) {
  const discussRow = vi.fn();
  const root = {
    config: withSeam ? { discussRow, rowThreadMark: () => mark } : {},
  } as unknown as DataViewRootUILogic;
  const host = document.createElement('div');
  const rowClick = vi.fn();
  host.addEventListener('click', rowClick);
  document.body.append(host);
  render(
    renderRowThreadMark(root, view, 'row-1', englishWording) as TemplateResult,
    host
  );
  const bubble = host.querySelector<HTMLElement>(
    '[data-testid="dv-row-thread-mark"]'
  );
  return { bubble, discussRow, rowClick };
}

describe('a row discussion bubble', () => {
  it('draws nothing without the seam, a mark, or a count', () => {
    expect(mount({ count: SOME, unread: false }, false).bubble).toBeNull();
    expect(mount(undefined).bubble).toBeNull();
    expect(mount({ count: 0, unread: true }).bubble).toBeNull();
  });

  it('shows the count, the accent when unread, and the discuss label', () => {
    const { bubble } = mount({ count: SOME, unread: true });
    expect(bubble?.textContent?.trim()).toBe(String(SOME));
    expect(bubble?.hasAttribute('data-unread')).toBe(true);
    expect(bubble?.getAttribute('aria-label')).toBe('Discuss');
    expect(
      mount({ count: 1, unread: false }).bubble?.hasAttribute('data-unread')
    ).toBe(false);
  });

  it('opens the row discussion, and only that', () => {
    const { bubble, discussRow, rowClick } = mount({ count: 1, unread: false });
    bubble!.click();
    expect(discussRow).toHaveBeenCalledWith({ view, rowId: 'row-1' });
    expect(rowClick).not.toHaveBeenCalled();
  });

  // Round 2 of the review: a read-only kanban card opens its row from a
  // capture listener, which hears the click before the bubble stops it.
  it('is told apart by a capture listener', () => {
    const { bubble } = mount({ count: 1, unread: false });
    const host = bubble!.parentElement!;
    const seen: boolean[] = [];
    host.addEventListener('click', e => seen.push(clickOnThreadMark(e)), {
      capture: true,
    });
    bubble!.querySelector('span')!.click();
    host.click();
    expect(seen).toEqual([true, false]);
  });
});
