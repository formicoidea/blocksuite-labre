/**
 * The `@` popover says "No page found" instead of opening as an empty box.
 *
 * What it would have caught: since `@` references existing pages only (the
 * "New Doc" group left the default menus), a query that matches nothing, or a
 * host `getMenus` whose corpus is not loaded yet, rendered a popover with no
 * line at all, which read as a broken menu (seen on the Labre app, P7).
 *
 * And Enter pressed on that line threw « Cannot read properties of undefined
 * (reading 'action') » (recette of 2026-12-30).
 */
import { render } from 'lit';
import { describe, expect, it, vi } from 'vitest';

import type { LinkedMenuGroup } from '../config.js';
import { LinkedDocPopover } from '../linked-doc-popover.js';

const TAG = 'test-linked-doc-popover';
if (!customElements.get(TAG)) customElements.define(TAG, LinkedDocPopover);

function rendered(groups: LinkedMenuGroup[]) {
  const popover = new LinkedDocPopover();
  popover.context = {
    std: { getOptional: () => null },
  } as unknown as LinkedDocPopover['context'];
  (
    popover as unknown as { _linkedDocGroup: LinkedMenuGroup[] }
  )._linkedDocGroup = groups;
  const host = document.createElement('div');
  render(popover.render(), host);
  return host;
}

describe('the @ popover with nothing to offer', () => {
  it('says so when every group is empty', () => {
    const host = rendered([{ name: 'Link to Page', items: [] }]);
    expect(
      host.querySelector('[data-testid="linked-doc-no-result"]')?.textContent
    ).toContain('No page found');
  });

  it('does nothing on Enter', async () => {
    const eventSource = document.createElement('div');
    const popover = new LinkedDocPopover();
    vi.spyOn(popover, 'render').mockReturnValue(null as never);
    vi.spyOn(popover, 'willUpdate').mockReturnValue();
    const close = vi.fn();
    popover.context = {
      close,
      config: { getMenus: () => Promise.resolve([]) },
      inlineEditor: { eventSource, getInlineRange: () => null },
      startRange: null,
      std: { host: document.createElement('div') },
    } as unknown as LinkedDocPopover['context'];
    document.body.append(popover, eventSource);
    const errors: string[] = [];
    const onError = (event: ErrorEvent) => {
      event.preventDefault();
      errors.push(event.message);
    };
    window.addEventListener('error', onError);

    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      cancelable: true,
    });
    close.mockClear();
    eventSource.dispatchEvent(enter);

    window.removeEventListener('error', onError);
    popover.remove();
    eventSource.remove();
    expect(enter.defaultPrevented, 'the popover took the key').toBe(true);
    expect(errors).toEqual([]);
    expect(close).not.toHaveBeenCalled();
  });

  it('says nothing more when a group has a match', () => {
    const host = rendered([
      {
        name: 'Link to Page',
        items: [
          { key: 'a', name: 'A page', icon: null as never, action: () => {} },
        ],
      },
    ]);
    expect(
      host.querySelector('[data-testid="linked-doc-no-result"]')
    ).toBeNull();
  });
});
