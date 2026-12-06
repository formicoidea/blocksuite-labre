/**
 * Issue #802: on a 375px phone the data-view bottom sheet (`mobile-menu`)
 * was 391px wide, its header ended at 383px, and "Done" and the "Enable
 * wrap" toggle were cut. The sheet is `width: 100%` plus 8px of horizontal
 * padding, and its rows are `width: 100%` plus a padding: on a content box
 * both overflow. Upstream and the playground hide it because their page
 * sets a global border box; the Labre host does not, and a library
 * component must not depend on host CSS.
 *
 * What it would have caught:
 * - the sheet, its header, a toggle row or "Done" past the right edge
 *   (391, 383, 383, 375 and 373px before the fix);
 * - "Done" as a 20px line of text instead of a 44px touch target.
 *
 * Why a browser-mode spec that mounts the sheet itself: the layout needs a
 * real engine (happy-dom computes no boxes), and the phone path of
 * `popMenu` is chosen by the module-level `IS_MOBILE`, which only a module
 * mock can flip; the integration suite shares one page across specs, where
 * a mock is order-dependent and leaks. The sheet and its rows are the
 * phone components themselves (`mobile-menu`, `mobile-menu-button`), drawn
 * in a 375px box with no global reset, which is what a phone host without
 * one sees.
 */
import { html } from 'lit';
import { afterEach, beforeAll, describe, expect, test } from 'vitest';

import type { MobileMenuButton } from '../context-menu/button.js';
import { effects } from '../context-menu/index.js';
import { Menu } from '../context-menu/menu.js';
import type { MobileMenuComponent } from '../context-menu/menu-renderer.js';
import { ToggleSwitch } from '../toggle-switch/index.js';

const PHONE_WIDTH = 375;
const PHONE_HEIGHT = 812;
const TOUCH_TARGET = 44;

beforeAll(() => {
  if (!customElements.get('mobile-menu')) effects();
  if (!customElements.get('toggle-switch')) {
    customElements.define('toggle-switch', ToggleSwitch);
  }
});

afterEach(() => {
  document.body.replaceChildren();
});

/** A phone screen: the sheet is absolute, at the bottom of this box. */
const phoneScreen = () => {
  const screen = document.createElement('div');
  screen.style.cssText = `position: relative; width: ${PHONE_WIDTH}px; height: ${PHONE_HEIGHT}px;`;
  document.body.append(screen);
  return screen;
};

/** A "Property type" sheet with one toggle row, as the data view opens. */
const openSheet = async () => {
  const menu = new Menu({
    title: { text: 'Property type' },
    items: [
      owner =>
        html`<mobile-menu-button
          .menu=${owner}
          .data=${{
            content: () =>
              html`<div class="affine-menu-action-text">Enable wrap</div>
                <toggle-switch .on=${false}></toggle-switch>`,
            class: {},
            select: () => false,
          }}
        ></mobile-menu-button>`,
    ],
  });
  const sheet = document.createElement('mobile-menu') as MobileMenuComponent;
  sheet.menu = menu;
  phoneScreen().append(sheet);
  await sheet.updateComplete;
  const row = sheet.querySelector<MobileMenuButton>('mobile-menu-button')!;
  await row.updateComplete;
  return sheet;
};

const right = (el: Element) => el.getBoundingClientRect().right;

describe('#802 the mobile sheet on a 375px screen', () => {
  test('fits the screen without a global border box', async () => {
    const sheet = await openSheet();
    const header = sheet.firstElementChild as HTMLElement;
    const row = sheet.querySelector('.mobile-menu-button')!;
    const toggle = sheet.querySelector('toggle-switch')!;
    const done = sheet.querySelector('[data-testid="mobile-menu-done"]')!;

    expect(getComputedStyle(document.body).boxSizing).toBe('content-box');
    expect(getComputedStyle(sheet).boxSizing).toBe('border-box');
    expect(getComputedStyle(row).boxSizing).toBe('border-box');
    expect(right(sheet)).toBeLessThanOrEqual(PHONE_WIDTH);
    expect(right(header)).toBeLessThanOrEqual(PHONE_WIDTH);
    expect(right(row)).toBeLessThanOrEqual(PHONE_WIDTH);
    expect(right(toggle)).toBeLessThanOrEqual(PHONE_WIDTH);
    expect(right(done)).toBeLessThanOrEqual(PHONE_WIDTH);
  });

  test('makes "Done" a full touch target', async () => {
    const sheet = await openSheet();
    const done = sheet.querySelector('[data-testid="mobile-menu-done"]')!;
    expect(
      Math.round(done.getBoundingClientRect().height)
    ).toBeGreaterThanOrEqual(TOUCH_TARGET);
  });
});
