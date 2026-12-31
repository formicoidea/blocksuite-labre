import {
  DefaultOpenDocExtension,
  OpenDocExtension,
  type OpenDocTarget,
} from '@labre/affine-shared/services';
import { Container } from '@labre/global/di';
import { DisposableGroup } from '@labre/global/disposable';
import type { BlockStdScope } from '@labre/std';
import type { ExtensionType } from '@labre/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { effects } from '../context-menu/index.js';
import {
  bindOpenDocGestures,
  openDocMenuItems,
} from '../open-doc-dropdown-menu/open-doc-menu.js';

/**
 * The gestures that choose how a page opens, on anything that points at one.
 *
 * What it would have caught: the right button opening the page (`auxclick`
 * is its event too), one gesture opening two pages (a reference inside an
 * embedded view), the browser's menu lost where the library has none to offer
 * (a web link, a caption, a finger), a pan with the middle button that ends in
 * a new tab, a plain click taken from the element, a host that declared no
 * mode growing gestures, the menu of a base inside a view covered by the
 * view's, and a menu left open by the page it was opened from.
 */

effects();

const stdWith = (extension?: ExtensionType) => {
  const container = new Container();
  extension?.setup(container);
  const provider = container.provider();
  return {
    store: { id: 'doc:home' },
    event: { active: true },
    getOptional: provider.getOptional.bind(provider),
  } as unknown as BlockStdScope;
};
const std = stdWith(
  OpenDocExtension({
    items: [
      { type: 'open-in-side-peek' },
      { type: 'open-in-active-view' },
      { type: 'open-in-new-tab' },
    ],
  })
);

let disposables: DisposableGroup;
let el: HTMLElement;
let inner: HTMLElement;
let page: OpenDocTarget | null;
let focused: boolean;
const open = vi.fn();
const outer = vi.fn();

beforeEach(() => {
  disposables = new DisposableGroup();
  document.body.innerHTML =
    '<editor-host><div id="el"><span></span><textarea></textarea></div></editor-host>';
  el = document.querySelector<HTMLElement>('#el')!;
  inner = el.querySelector('span')!;
  page = { pageId: 'doc:child', open };
  focused = false;
  open.mockClear();
  outer.mockClear();
  bindOpenDocGestures(el, {
    std,
    disposables,
    target: () => page,
    focused: () => focused,
  });
  for (const type of ['click', 'auxclick', 'contextmenu'] as const) {
    disposables.addFromEvent(el.parentElement!, type, outer);
  }
});

afterEach(() => {
  disposables.dispose();
  document.body.innerHTML = '';
});

const fire = (
  type: string,
  init: PointerEventInit = {},
  on: EventTarget = inner
) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerType: 'mouse',
    ...init,
  });
  on.dispatchEvent(event);
  return event;
};

const entries = () =>
  Array.from(document.querySelectorAll('affine-menu-button'), entry =>
    entry.getAttribute('data-testid')
  );
const menuIsOpen = () => !!document.querySelector('affine-menu');

describe('a click that names a mode', () => {
  it.each([
    ['Ctrl+click', 'click', { ctrlKey: true }, 'open-in-new-tab'],
    ['Cmd+click', 'click', { metaKey: true }, 'open-in-new-tab'],
    ['a middle click', 'auxclick', { button: 1 }, 'open-in-new-tab'],
    [
      'Ctrl+Alt+click',
      'click',
      { ctrlKey: true, altKey: true },
      'open-in-new-view',
    ],
  ])('%s opens once, and goes no further', (_name, type, init, mode) => {
    const event = fire(type, init);
    expect(open.mock.calls).toEqual([[mode, event]]);
    expect(event.defaultPrevented).toBe(true);
    expect(outer).not.toHaveBeenCalled();
  });

  it.each([
    ['a plain click', 'click', {}],
    ['Alt+click', 'click', { altKey: true }],
    ['the right button', 'auxclick', { button: 2 }],
    ['the back button', 'auxclick', { button: 3 }],
  ])('%s is left alone', (_name, type, init) => {
    const event = fire(type, init);
    expect(open).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    expect(outer).toHaveBeenCalledOnce();
  });

  it('is not the end of a drag or of a pan', () => {
    fire('pointerdown', { button: 1, clientX: 10, clientY: 10 });
    fire('auxclick', { button: 1, clientX: 60, clientY: 10 });
    expect(open).not.toHaveBeenCalled();
    // The browser would follow the `href` of an internal link.
    const click = fire('click', {
      ctrlKey: true,
      clientX: 60,
      clientY: 10,
      detail: 1,
    });
    expect(open).not.toHaveBeenCalled();
    expect(click.defaultPrevented).toBe(true);
    // Enter on a link clicks it at no position, whatever the last press was.
    fire('click', { ctrlKey: true, detail: 0 });
    expect(open).toHaveBeenCalledOnce();
  });

  it('is left to what already answered it inside', () => {
    inner.addEventListener('click', event => event.preventDefault());
    fire('click', { ctrlKey: true });
    expect(open).not.toHaveBeenCalled();
  });
});

describe('the right click', () => {
  it("opens the library's menu with the host's modes", async () => {
    const event = fire('contextmenu', { button: 2 });
    expect(event.defaultPrevented).toBe(true);
    expect(outer).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(entries()).toHaveLength(3));
  });

  it.each([
    ['nothing to open (a web link)', () => (page = null), () => inner],
    [
      'a caption being written',
      () => undefined,
      () => el.querySelector('textarea')!,
    ],
  ])('keeps the browser menu on %s', (_name, arrange, on) => {
    arrange();
    const event = fire('contextmenu', { button: 2 }, on());
    expect(event.defaultPrevented).toBe(false);
    expect(menuIsOpen()).toBe(false);
  });

  it('is left to what already answered it inside', () => {
    inner.addEventListener('contextmenu', event => event.preventDefault());
    fire('contextmenu', { button: 2 });
    expect(menuIsOpen()).toBe(false);
  });

  it('closes its menu with the element it was opened from', () => {
    fire('contextmenu', { button: 2 });
    expect(menuIsOpen()).toBe(true);
    disposables.dispose();
    expect(menuIsOpen()).toBe(false);
  });

  it('gives the focus back when Escape closes the menu', async () => {
    const trigger = el.querySelector('textarea')!;
    trigger.focus();
    fire('contextmenu', { button: 2 });
    await vi.waitFor(() => expect(document.activeElement).not.toBe(trigger));
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    expect(menuIsOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('leaves a long press to the text selection', () => {
    const event = fire('contextmenu', { button: 0, pointerType: 'touch' });
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('the context-menu key', () => {
  // As Chromium sends it.
  const key = () => fire('contextmenu', { button: -1 }, document.body);

  it('opens the menu of what has the focus', () => {
    focused = true;
    expect(key().defaultPrevented).toBe(true);
    expect(menuIsOpen()).toBe(true);
  });

  it('is the browser’s everywhere else', () => {
    expect(key().defaultPrevented).toBe(false);
    expect(menuIsOpen()).toBe(false);
  });
});

describe.each([
  ['no `OpenDocExtension`', undefined],
  ["the library's default", DefaultOpenDocExtension],
])('a host with %s', (_name, extension) => {
  it.each([
    ['click', { ctrlKey: true }],
    ['auxclick', { button: 1 }],
    ['mousedown', { button: 1 }],
    ['contextmenu', { button: 2 }],
  ])('has no gesture on %s', (type, init) => {
    disposables.dispose();
    disposables = new DisposableGroup();
    bindOpenDocGestures(el, {
      std: stdWith(extension),
      disposables,
      target: () => page,
    });
    const event = fire(type, init);
    expect(event.defaultPrevented).toBe(false);
    expect(open).not.toHaveBeenCalled();
    expect(menuIsOpen()).toBe(false);
  });
});

describe('openDocMenuItems', () => {
  it('leaves a disabled entry out', () => {
    const action = { label: 'x', icon: null as never, run: vi.fn() };
    expect(
      openDocMenuItems([
        { ...action, mode: 'open-in-active-view', disabled: true },
        { ...action, mode: 'open-in-new-tab', disabled: false },
      ])
    ).toHaveLength(1);
  });
});
