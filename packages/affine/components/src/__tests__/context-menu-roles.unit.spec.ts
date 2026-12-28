/**
 * GUARD: what a menu says to a screen reader.
 *
 * The menus drew their check mark and their arrow and said nothing: the panel
 * and its entries were plain boxes, and the highlight the arrows move, while
 * the focus stays in the search field, was never announced. A host rebuilt
 * the roles from outside, by watching the DOM.
 *
 * What it would have caught:
 * - a panel without `menu`, or without a name: its title, its search, the
 *   entry or the button it opened from, else a word of its own;
 * - an entry without `menuitem`, or a picked one read as any other;
 * - several entries that can be picked together read as a list of which one
 *   is;
 * - a checkbox or a switch whose state does not follow its signal;
 * - the highlighted entry not named by the search field;
 * - a sub-menu entry that does not say it opens a menu, or that it is open.
 */
import { signal } from '@preact/signals-core';
import { html } from 'lit';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@floating-ui/dom', async importOriginal => {
  const actual = await importOriginal<typeof import('@floating-ui/dom')>();
  return {
    ...actual,
    autoUpdate: () => () => {},
    computePosition: () =>
      Promise.resolve({
        x: 0,
        y: 0,
        placement: 'bottom' as const,
        strategy: 'absolute' as const,
        middlewareData: {},
      }),
  };
});

import {
  effects,
  menu,
  type MenuOptions,
  popMenu,
  popupTargetFromElement,
  renderSubMenu,
} from '../context-menu/index.js';

beforeAll(() => {
  effects();
});

beforeEach(() => {
  document.body.replaceChildren();
});

type Lit = HTMLElement & { updateComplete: Promise<unknown> };

const drawn = async (panel: Element | null | undefined) => {
  if (!panel) throw new Error('no menu is open');
  await (panel as Lit).updateComplete;
  for (const entry of panel.querySelectorAll('[data-focusable]')) {
    await (entry as Lit).updateComplete;
  }
  return panel as Lit;
};

async function open(options: MenuOptions) {
  const anchor = document.createElement('div');
  document.body.append(anchor);
  const { menu: opened } = popMenu(popupTargetFromElement(anchor), { options });
  return { opened, panel: await drawn(opened.menuElement) };
}

const select = () => {};
const entries = (panel: Element) => [
  ...panel.querySelectorAll('[data-focusable]'),
];
const roles = (panel: Element) =>
  entries(panel).map(entry => [
    entry.getAttribute('role'),
    entry.getAttribute('aria-checked'),
  ]);

describe('a menu for a screen reader', () => {
  test('is a menu named by its title, or by its search', async () => {
    const titled = await open({ title: { text: 'Sort' }, items: [] });
    expect(titled.panel.getAttribute('role')).toBe('menu');
    expect(titled.panel.getAttribute('aria-label')).toBe('Sort');
    const search = await open({
      search: { placeholder: 'Find a page' },
      items: [],
    });
    expect(search.panel.getAttribute('aria-label')).toBe('Find a page');
    expect(
      search.panel.querySelector('input')?.getAttribute('aria-label')
    ).toBe('Find a page');
  });

  test('without either, is named by its button, or by a word', async () => {
    const named = async (html: string) => {
      document.body.innerHTML = html;
      const { menu: opened } = popMenu(
        popupTargetFromElement(document.querySelector<HTMLElement>('.at')!),
        { options: { items: [] } }
      );
      return (await drawn(opened.menuElement)).getAttribute('aria-label');
    };
    expect(
      await named('<div role="button" class="at" aria-label="More"></div>')
    ).toBe('More');
    expect(await named('<button>Sort by <i class="at"></i></button>')).toBe(
      'Sort by'
    );
    // The text of a cell is what someone wrote, not the name of a menu.
    expect(await named('<div class="at">A long text</div>')).toBe('Options');
  });

  test('tells an action, a pick, picks and switches apart', async () => {
    const checked = signal(false);
    const { panel } = await open({
      items: [
        menu.action({ name: 'Delete', select }),
        menu.action({ name: 'Ascending', isSelected: true, select }),
        menu.action({ name: 'Descending', isSelected: false, select }),
        menu.action({
          name: 'Page',
          isSelected: true,
          multiple: true,
          select,
        }),
        menu.checkbox({ name: 'Wrap', checked, select: on => !on }),
        menu.toggleSwitch({ name: 'Show', on: true, onChange: () => {} }),
      ],
    });
    expect(roles(panel)).toEqual([
      ['menuitem', null],
      ['menuitemradio', 'true'],
      ['menuitemradio', 'false'],
      ['menuitemcheckbox', 'true'],
      ['menuitemcheckbox', 'false'],
      ['menuitemcheckbox', 'true'],
    ]);
    checked.value = true;
    await drawn(panel);
    expect(roles(panel)[4]).toEqual(['menuitemcheckbox', 'true']);
  });

  test('names the entry the arrows highlight', async () => {
    const { opened, panel } = await open({
      items: [
        menu.action({ name: 'One', select }),
        menu.action({ name: 'Two', select }),
      ],
    });
    const field = panel.querySelector('input')!;
    const named = () =>
      document.getElementById(
        field.getAttribute('aria-activedescendant') ?? 'none'
      );
    expect(named()).toBeNull();
    opened.focusNext();
    expect(named()).toBe(entries(panel)[0]);
    opened.focusNext();
    expect(named()).toBe(entries(panel)[1]);
  });

  test('a sub-menu is announced, named by its entry, and said open', async () => {
    const { panel } = await open({
      items: [
        menu.subMenu({
          name: 'Type',
          options: { items: [menu.action({ name: 'Text', select })] },
        }),
      ],
    });
    const entry = entries(panel)[0] as HTMLElement;
    expect(entry.getAttribute('role')).toBe('menuitem');
    expect(entry.getAttribute('aria-haspopup')).toBe('menu');
    expect(entry.getAttribute('aria-expanded')).toBe('false');
    entry.click();
    const child = await drawn(document.querySelectorAll('affine-menu')[1]);
    expect(entry.getAttribute('aria-expanded')).toBe('true');
    expect(child.getAttribute('aria-labelledby')).toBe(entry.id);
    (child as unknown as { menu: { close(): void } }).menu.close();
    expect(entry.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('the desktop sub-menu hover guard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 0, toFake: ['Date'] });
    return () => {
      vi.useRealTimers();
    };
  });

  const submenu = () =>
    menu.subMenu({ name: 'Show tag list', options: { items: [] } });
  const press = (panel: HTMLElement, key: string) =>
    panel
      .querySelector('input')!
      .dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

  test.each([54, 74, 100, 101])(
    'Enter opens the highlighted sub-menu at %i ms',
    async elapsed => {
      const { opened, panel } = await open({ items: [submenu()] });
      vi.setSystemTime(elapsed);
      press(panel, 'ArrowDown');
      press(panel, 'Enter');
      expect(entries(panel)[0]?.getAttribute('aria-expanded')).toBe('true');
      expect(document.querySelectorAll('affine-menu')).toHaveLength(2);
      opened.close();
    }
  );

  test('hover waits through 100 ms while a click opens immediately', async () => {
    const { opened, panel } = await open({ items: [submenu()] });
    const row = entries(panel)[0] as HTMLElement;
    row.click();
    expect(row.getAttribute('aria-expanded')).toBe('true');
    opened.closeSubMenu();
    for (const elapsed of [54, 100, 101]) {
      vi.setSystemTime(elapsed);
      row.dispatchEvent(new MouseEvent('mouseenter'));
      expect(row.getAttribute('aria-expanded')).toBe(
        elapsed === 101 ? 'true' : 'false'
      );
    }
    opened.close();
  });

  test('Enter opens the choices without running the separate click action', async () => {
    const select = vi.fn();
    const { opened, panel } = await open({
      items: [
        parent =>
          renderSubMenu(
            {
              content: () => html`Options`,
              options: { items: [] },
              select,
            },
            parent
          ),
      ],
    });
    press(panel, 'ArrowDown');
    press(panel, 'Enter');
    expect(select).not.toHaveBeenCalled();
    const row = entries(panel)[0] as HTMLElement;
    expect(row.getAttribute('aria-expanded')).toBe('true');
    opened.closeSubMenu();
    row.click();
    expect(select).toHaveBeenCalledTimes(1);
    expect(opened.closed).toBe(true);
  });
});
