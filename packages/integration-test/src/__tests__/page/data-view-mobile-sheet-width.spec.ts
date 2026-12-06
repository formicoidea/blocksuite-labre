import { page } from '@vitest/browser/context';
import { afterAll, describe, expect, test, vi } from 'vitest';

/**
 * Issue #802: on a 375px phone the data-view bottom sheet (`mobile-menu`)
 * was 391px wide, its header ended at 383px, and "Done" and the "Enable
 * wrap" toggle were cut. The sheet is `width: 100%` plus 8px of horizontal
 * padding, and its rows are `width: 100%` plus a padding: on a content box
 * both overflow. Upstream and the playground hide it because their page
 * sets a global border box; the Labre host does not, and a library
 * component must not depend on host CSS. This page (`renderer.html`) sets
 * none, so it measures what a host without one sees.
 *
 * What it would have caught:
 * - the sheet, its header, a toggle row or "Done" past the right edge;
 * - "Done" as a 22px line of text instead of a 44px touch target.
 *
 * `IS_MOBILE` reads the user agent once at import: it is mocked so the
 * phone path (popMobileMenu) runs. The suite shares one page, so the
 * viewport is restored afterwards.
 */
vi.mock('@labre/global/env', async importOriginal => ({
  ...(await importOriginal<typeof import('@labre/global/env')>()),
  IS_MOBILE: true,
}));

import {
  menu,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine/components/context-menu';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

const PHONE_WIDTH = 375;
const PHONE_HEIGHT = 812;
const DESKTOP_WIDTH = 1024;
const DESKTOP_HEIGHT = 768;
const SETTLE_MS = 150;
const TOUCH_TARGET = 44;

const right = (el: Element) => el.getBoundingClientRect().right;

afterAll(async () => {
  document.querySelectorAll('mobile-menu').forEach(m => m.remove());
  await page.viewport(DESKTOP_WIDTH, DESKTOP_HEIGHT);
});

describe('#802 the mobile sheet on a 375px screen', () => {
  test('fits the viewport, Done is a full touch target', async () => {
    const cleanup = await setupEditor('page');
    try {
      await page.viewport(PHONE_WIDTH, PHONE_HEIGHT);
      await wait(SETTLE_MS);
      const handler = popMenu(popupTargetFromElement(document.body), {
        options: {
          title: { text: 'Property type' },
          items: [
            menu.toggleSwitch({
              name: 'Enable wrap',
              on: false,
              onChange: () => {},
              testId: 'guard-802-wrap',
            }),
          ],
        },
      });
      try {
        await wait(SETTLE_MS);
        const sheet = document.querySelector('mobile-menu');
        expect(sheet).not.toBe(null);
        const header = sheet!.firstElementChild as HTMLElement;
        const done = sheet!.querySelector('[data-testid="mobile-menu-done"]')!;
        const row = sheet!.querySelector('.mobile-menu-button')!;
        const toggle = sheet!.querySelector('toggle-switch')!;

        expect(getComputedStyle(sheet!).boxSizing).toBe('border-box');
        expect(getComputedStyle(row).boxSizing).toBe('border-box');
        expect(right(sheet!)).toBeLessThanOrEqual(PHONE_WIDTH);
        expect(right(header)).toBeLessThanOrEqual(PHONE_WIDTH);
        expect(right(row)).toBeLessThanOrEqual(PHONE_WIDTH);
        expect(right(toggle)).toBeLessThanOrEqual(PHONE_WIDTH);
        expect(right(done)).toBeLessThanOrEqual(PHONE_WIDTH);
        expect(
          Math.round(done.getBoundingClientRect().height)
        ).toBeGreaterThanOrEqual(TOUCH_TARGET);
      } finally {
        handler.close();
      }
    } finally {
      await page.viewport(DESKTOP_WIDTH, DESKTOP_HEIGHT);
      cleanup();
    }
  });
});
