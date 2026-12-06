import { page } from '@vitest/browser/context';
import { afterAll, describe, expect, test, vi } from 'vitest';

/**
 * Issue #803: in a base's table on a 375px phone, the frozen (sticky) title
 * column kept its stored 260px and took 261px of a 327px scroller. Scrolled
 * sideways it covered the next column, its header and the cell being edited:
 * a value typed there stayed invisible. The view now caps the frozen title
 * at half the table's visible width (the stored width is untouched), the
 * scroller reserves the frozen width as its scroll padding, and a cell
 * entering editing scrolls itself clear of the title.
 *
 * What it would have caught:
 * - a frozen title wider than half the scroller;
 * - a header title and a row title of different widths (columns misaligned);
 * - a second column less than half visible after a half-column scroll
 *   (66 of 180px before the cap);
 * - an edited cell left under the frozen title (its left edge at 105px,
 *   the title ending at 285px).
 *
 * `IS_MOBILE` reads the user agent once at import: it is mocked so the
 * phone table renders. The suite shares one page, so the viewport is
 * restored afterwards.
 */
vi.mock('@labre/global/env', async importOriginal => ({
  ...(await importOriginal<typeof import('@labre/global/env')>()),
  IS_MOBILE: true,
}));

import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { Text } from '@labre/store';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

const PHONE_WIDTH = 375;
const PHONE_HEIGHT = 812;
const DESKTOP_WIDTH = 1024;
const DESKTOP_HEIGHT = 768;
const SETTLE_MS = 150;
const MOUNT_MS = 400;
/** Half a default column (180px): the second column slides under the title. */
const HALF_COLUMN = 90;
/** The share of the scroller the frozen title may take on a phone. */
const MAX_TITLE_SHARE = 0.5;
/** Subpixel rounding between two boxes laid out on the same edge. */
const EPSILON = 1;
/** A full column scroll: the second column starts left of the title edge. */
const FULL_COLUMN = HALF_COLUMN * 2;

const rect = (el: Element) => el.getBoundingClientRect();

const scrollerOf = (el: HTMLElement): HTMLElement => {
  const parent = el.parentElement;
  if (!parent) throw new Error('no horizontal scroller');
  return getComputedStyle(parent).overflowX === 'auto'
    ? parent
    : scrollerOf(parent);
};

afterAll(async () => {
  await page.viewport(DESKTOP_WIDTH, DESKTOP_HEIGHT);
});

describe('#803 the frozen title column on a 375px screen', () => {
  test('stays narrow and never covers the edited cell', async () => {
    const cleanup = await setupEditor('page');
    try {
      await page.viewport(PHONE_WIDTH, PHONE_HEIGHT);
      const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
      const hostId = doc.addBlock(
        'affine:database',
        { title: new Text('Base') },
        noteId
      );
      const writer = new DatabaseBlockDataSource(
        doc.getModelById(hostId) as DatabaseBlockModel
      );
      writer.viewManager.viewAdd('table');
      writer.propertyAdd('end', { type: 'rich-text', name: 'Owner' });
      writer.propertyAdd('end', { type: 'rich-text', name: 'Notes' });
      writer.rowAdd('end');
      writer.dispose();
      await wait(MOUNT_MS);

      const title = document.querySelector<HTMLElement>(
        'mobile-table-header [data-column-index="0"]'
      );
      expect(title, 'the mobile table (IS_MOBILE mocked)').not.toBe(null);
      const stickyTitle = title!.parentElement!;
      const scroller = scrollerOf(stickyTitle);
      const rowTitle = document.querySelector<HTMLElement>(
        'mobile-table-row [data-column-index="0"]'
      )!;
      const second = document.querySelector<HTMLElement>(
        'mobile-table-header [data-column-index="1"]'
      )!;
      const rowSecond = document.querySelector<HTMLElement>(
        'mobile-table-row [data-column-index="1"]'
      )!;

      expect(
        rect(stickyTitle).width / rect(scroller).width
      ).toBeLessThanOrEqual(MAX_TITLE_SHARE);
      expect(Math.abs(rect(title!).width - rect(rowTitle).width)).toBeLessThan(
        EPSILON
      );

      scroller.scrollLeft = HALF_COLUMN;
      await wait(SETTLE_MS);
      const visible =
        Math.min(rect(second).right, rect(scroller).right) -
        Math.max(rect(second).left, rect(stickyTitle).right);
      expect(visible).toBeGreaterThanOrEqual(
        rect(second).width * MAX_TITLE_SHARE
      );

      // A cell entering editing scrolls itself clear of the frozen title.
      scroller.scrollLeft = FULL_COLUMN;
      await wait(SETTLE_MS);
      rowSecond.click();
      await wait(SETTLE_MS);
      expect(rowSecond.dataset['editing']).toBe('true');
      expect(rect(rowSecond).left).toBeGreaterThanOrEqual(
        rect(stickyTitle).right - EPSILON
      );
    } finally {
      await page.viewport(DESKTOP_WIDTH, DESKTOP_HEIGHT);
      cleanup();
    }
  });
});
