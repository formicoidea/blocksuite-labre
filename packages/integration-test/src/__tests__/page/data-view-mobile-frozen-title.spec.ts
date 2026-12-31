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
 * - a frozen title wider than half the scroller (261 of 327px before);
 * - a header title and a row title of different widths (columns misaligned);
 * - a second column less than half visible after a half-column scroll
 *   (66 of 180px before the cap);
 * - an edited cell left under the frozen title (its left edge 180px left of
 *   the title's right edge before);
 * - ADR 0070: a second column chosen as frozen that scrolls, or loses its
 *   header on the way, and a title that sticks once unfrozen.
 *
 * The phone table is mounted directly: the view of a real database block
 * (title and two text columns, at their default widths) drawn by the logic
 * its own view meta names for a phone (`renderer.mobileLogic`), in a 327px
 * box inside the editor host, which gives it `std` and the border box every
 * block is drawn in. The data view picks that logic from the module-level
 * `IS_MOBILE`, which only a module mock could flip, and a mock in this suite
 * (one page shared by every spec) is order-dependent and leaks into the
 * specs after it. The fixture and the editor are removed after each test.
 */
import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { Text } from '@labre/store';
import { signal } from '@preact/signals-core';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/** A base on a 375px phone page: the page's gutters leave it 327px. */
const TABLE_WIDTH = 327;
const COLUMN_WIDTH = 180;
/** The share of the table the frozen title may take on a phone. */
const MAX_TITLE_SHARE = 0.5;
/** Half a column: the second column slides under the title. */
const HALF_COLUMN = COLUMN_WIDTH * MAX_TITLE_SHARE;
/** Subpixel rounding between two boxes laid out on the same edge. */
const EPSILON = 1;
const SETTLE_MS = 150;

let teardown: (() => void) | undefined;

afterEach(() => {
  teardown?.();
  teardown = undefined;
});

/** What these tests use of the table's own view, which no barrel exports. */
type FreezableView = {
  properties$: {
    value: { id: string; updateWidth: (width: number) => void }[];
  };
  freezeThrough: (id: string | null) => void;
};
type PhoneTableUI = HTMLElement & { logic: unknown };

async function mountPhoneTable(tableWidth = TABLE_WIDTH) {
  const cleanup = await setupEditor('page');
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const hostId = doc.addBlock(
    'affine:database',
    { title: new Text('Base') },
    noteId
  );
  const source = new DatabaseBlockDataSource(
    doc.getModelById(hostId) as DatabaseBlockModel
  );
  const viewId = source.viewManager.viewAdd('table');
  source.propertyAdd('end', { type: 'rich-text', name: 'Owner' });
  source.propertyAdd('end', { type: 'rich-text', name: 'Notes' });
  source.rowAdd('end');
  const view = source.viewManager.viewGet(viewId);
  const mobileLogic = view?.meta.renderer.mobileLogic;
  if (!view || !mobileLogic) throw new Error('no phone logic for the table');

  const selection$ = signal<unknown>(undefined);
  const root = {
    config: { headerWidget: undefined, virtualPadding$: signal(0) },
    selection$,
    setSelection: (selection: unknown) => {
      selection$.value = selection;
    },
    openDetailPanel: () => {},
  };
  const LogicClass = mobileLogic(view) as unknown as new (
    root: unknown,
    view: unknown
  ) => unknown;
  const ui = document.createElement(
    'mobile-data-view-table-ui'
  ) as PhoneTableUI;
  ui.logic = new LogicClass(root, view);

  const base = document.createElement('div');
  base.style.width = `${tableWidth}px`;
  base.append(ui);
  document.querySelector('editor-host')!.append(base);
  teardown = () => {
    base.remove();
    source.dispose();
    cleanup();
  };
  await wait(SETTLE_MS);

  const query = (selector: string) => ui.querySelector<HTMLElement>(selector)!;
  const title = query('mobile-table-header [data-column-index="0"]');
  const stickyTitle = title.parentElement!;
  const scroller = (function scrollerOf(el: HTMLElement): HTMLElement {
    const parent = el.parentElement!;
    return getComputedStyle(parent).overflowX === 'auto'
      ? parent
      : scrollerOf(parent);
  })(stickyTitle);
  return {
    ui,
    view: view as unknown as FreezableView,
    title,
    stickyTitle,
    scroller,
    rowTitle: query('mobile-table-row [data-column-index="0"]'),
    second: query('mobile-table-header [data-column-index="1"]'),
    rowSecond: query('mobile-table-row [data-column-index="1"]'),
  };
}

const rect = (el: Element) => el.getBoundingClientRect();

describe('#803 the frozen title column on a phone', () => {
  test('takes at most half the table, header and rows aligned', async () => {
    const { title, stickyTitle, rowTitle, scroller } = await mountPhoneTable();
    expect(rect(scroller).width).toBe(TABLE_WIDTH);
    expect(rect(stickyTitle).width / rect(scroller).width).toBeLessThanOrEqual(
      MAX_TITLE_SHARE
    );
    expect(Math.abs(rect(title).width - rect(rowTitle).width)).toBeLessThan(
      EPSILON
    );
  });

  test('leaves the next column visible when scrolled', async () => {
    const { second, stickyTitle, scroller } = await mountPhoneTable();
    scroller.scrollLeft = HALF_COLUMN;
    await wait(SETTLE_MS);
    const visible =
      Math.min(rect(second).right, rect(scroller).right) -
      Math.max(rect(second).left, rect(stickyTitle).right);
    expect(visible).toBeGreaterThanOrEqual(
      rect(second).width * MAX_TITLE_SHARE
    );
  });

  // From a cell fully under the title and from one half under it: with
  // `inline: nearest` the half-covered cell stayed 16px under the title.
  test.each([COLUMN_WIDTH, HALF_COLUMN])(
    'scrolls an edited cell out from under the title (scrolled %ipx)',
    async scrollLeft => {
      const { rowSecond, stickyTitle, scroller } = await mountPhoneTable();
      scroller.scrollLeft = scrollLeft;
      await wait(SETTLE_MS);
      rowSecond.click();
      // The reveal runs in the frame after editing starts; under the full
      // suite's load that frame can come late, so wait for the outcome.
      await vi.waitFor(() => {
        expect(rowSecond.dataset['editing']).toBe('true');
        expect(rect(rowSecond).left).toBeGreaterThanOrEqual(
          rect(stickyTitle).right - EPSILON
        );
      });
    }
  );
});

describe('the columns a person froze on a phone (ADR 0070)', () => {
  const parts = (ui: HTMLElement, column: number) => [
    ui.querySelector<HTMLElement>(
      `mobile-table-header [data-column-index="${column}"]`
    )!,
    ui.querySelector<HTMLElement>(
      `mobile-table-row [data-column-index="${column}"]`
    )!,
  ];

  test('hold together, header and rows', async () => {
    // Wide enough for two columns at their minimum: a phone on its side.
    const { ui, view, scroller } = await mountPhoneTable(500);
    const [title, owner, notes] = view.properties$.value;
    title!.updateWidth(120);
    owner!.updateWidth(100);
    notes!.updateWidth(400);
    view.freezeThrough(owner!.id);
    await wait(SETTLE_MS);
    const before = [0, 1, 2].map(i => parts(ui, i).map(el => rect(el).left));
    scroller.scrollLeft = 60;
    await wait(SETTLE_MS);
    const after = [0, 1, 2].map(i => parts(ui, i).map(el => rect(el).left));
    after.forEach((lefts, column) =>
      lefts.forEach((left, part) =>
        expect(
          Math.abs(left - before[column]![part]! + (column === 2 ? 60 : 0)),
          `column ${column} part ${part}`
        ).toBeLessThan(EPSILON)
      )
    );
  });

  test('let the title scroll once unfrozen', async () => {
    const { view, title, scroller } = await mountPhoneTable();
    view.freezeThrough(null);
    await wait(SETTLE_MS);
    const { left } = rect(title);
    scroller.scrollLeft = HALF_COLUMN;
    await wait(SETTLE_MS);
    expect(rect(title).left).toBeCloseTo(left - HALF_COLUMN, 0);
  });
});
