import type { Store } from '@labre/store';
import { html, nothing } from 'lit';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { DocTitle } from '../doc-title';

/**
 * The host's slots around the page title (labre: optional page icons and a
 * base's description).
 *
 * `nothing` from `titleIcon` draws no cell, so a title without an icon is
 * not offset by an empty one. The actions take the title's top padding, so
 * revealing them moves nothing. A key pressed in an action or in the footer
 * never reaches the title's own handler, where Enter would split the title
 * into a paragraph.
 */
const doc = {
  id: 'doc',
  readonly: false,
  root: null,
  history: { undoManager: null },
} as unknown as Store;

// The title finds its editor beside it, in the page viewport; a fake host
// is enough for its key handler to act.
async function mount(props: Partial<DocTitle>) {
  const viewport = document.createElement('div');
  viewport.className = 'affine-page-viewport';
  const host = Object.assign(document.createElement('editor-host'), {
    std: { event: {}, getOptional: () => null },
  });
  const title = document.createElement('doc-title');
  Object.assign(title, { doc, ...props });
  viewport.append(title, host);
  document.body.append(viewport);
  await title.updateComplete;
  return title;
}

beforeAll(() => {
  if (!customElements.get('doc-title'))
    customElements.define('doc-title', DocTitle);
});

afterEach(() => document.body.replaceChildren());

describe('the title slots', () => {
  it('draws no icon cell when the host answers nothing', async () => {
    const title = await mount({ titleIcon: () => nothing });
    const container = title.querySelector('.doc-title-container');
    expect(title.querySelector('.doc-title-icon')).toBeNull();
    expect(container?.classList).not.toContain('doc-title-container-with-icon');
  });

  it('draws the icon, the actions and the footer a host gives', async () => {
    const seen: [string, boolean][] = [];
    const title = await mount({
      titleIcon: () => html`<b>icon</b>`,
      titleActions: (id, readonly) => {
        seen.push([id, readonly]);
        return html`<button>add</button>`;
      },
      titleFooter: () => html`<textarea></textarea>`,
    });
    const container = title.querySelector('.doc-title-container');
    expect(container?.classList).toContain('doc-title-container-with-icon');
    expect(container?.querySelector('.doc-title-icon b')).not.toBeNull();
    // The actions sit above the title, never in its flex row, so a second
    // row of them pushes the text down instead of covering it.
    const actions = container?.previousElementSibling;
    expect(actions?.className).toBe('doc-title-actions');
    expect(actions?.querySelector('button')).not.toBeNull();
    // The footer is the title's next sibling, never inside its flex row.
    expect(container?.nextElementSibling?.className).toBe('doc-title-footer');
    expect(seen).toEqual([['doc', false]]);
  });

  it('draws no actions or footer for nothing', async () => {
    const title = await mount({
      titleActions: () => nothing,
      titleFooter: () => nothing,
    });
    expect(title.querySelector('.doc-title-actions')).toBeNull();
    expect(title.querySelector('.doc-title-footer')).toBeNull();
  });

  it('lets Shift+Tab reach the actions only while they are present', async () => {
    const title = await mount({
      titleActions: () => html`<button>add</button>`,
    });
    const tab = (shiftKey: boolean) =>
      title.querySelector('rich-text')!.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Tab',
          shiftKey,
          bubbles: true,
          cancelable: true,
        })
      );
    expect(tab(false)).toBe(false);
    expect(tab(true)).toBe(true);
    title.titleActions = () => nothing;
    await title.updateComplete;
    expect(tab(true)).toBe(false);
  });

  it('leaves Enter in an action or the footer to the host', async () => {
    const title = await mount({
      titleActions: () => html`<button>add</button>`,
      titleFooter: () => html`<textarea></textarea>`,
    });
    const prevented = ['button', 'textarea', '.doc-title-container'].map(
      selector => {
        const target = title.querySelector(selector);
        const event = new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          cancelable: true,
        });
        target?.dispatchEvent(event);
        return event.defaultPrevented;
      }
    );
    // The control: Enter on the title itself is still the title's.
    expect(prevented).toEqual([false, false, true]);
  });
});
