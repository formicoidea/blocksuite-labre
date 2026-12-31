import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, test } from 'vitest';

import {
  columnOf,
  left,
  mountTable,
  right,
  settle,
  TABLE_NAMES,
  WIDTHS,
} from './database-table-columns.base.js';
import { wait } from '../utils/common.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';

/**
 * "Freeze up to this column" (ADR 0070), in the two desktop tables: the
 * columns up to the boundary hold while the others scroll under them. The
 * phone's table is in `data-view-mobile-frozen-title.spec.ts`, the rules
 * without a layout in the engine's `table-column-freeze.unit.spec.ts`.
 *
 * What it would have caught:
 * - a header, a cell or a total that scrolls away while the others hold;
 * - a frozen cell the scrolling ones show through, or are drawn over;
 * - a frozen column culled by the virtual table once scrolled far enough;
 * - a frozen part that covers the whole table on a narrow screen;
 * - a wide first column let go in a narrow panel, or that leaves the others out
 *   of reach there, or whose stored width is lost;
 * - a reader offered the menu entry, or not shown the frozen columns;
 * - the frame of a selected cell drawn over the frozen ones it scrolls under;
 * - a cell reached with the arrow keys and left under the frozen ones;
 * - a range dragged from a frozen cell that takes in the columns hidden under
 *   it, or loses its start once the table is scrolled;
 * - in a note of a zoomed canvas, a range that takes in other columns and rows
 *   than the ones dragged over (the virtual table);
 * - a range dragged past the last column that vanishes (the virtual table);
 * - a resize handle of a scrolling column caught over a frozen cell.
 */

type Table = Awaited<ReturnType<typeof mountTable>>;
let table: Table | undefined;

afterEach(async () => {
  table?.cleanup();
  table = undefined;
  // One real mouse for every test: left there, it hovers a row of the next.
  await userEvent.hover(document.body, { position: { x: 2, y: 2 } });
});

/** In a page, then in a note of a canvas that is zoomed out and in. */
const ZOOMS = [{}, { zoom: 0.5 }, { zoom: 1.5 }];
/** Subpixel rounding between two boxes laid out on the same edge. */
const EPSILON = 0.6;
/** Far enough for a scrolling column to stand wholly under the frozen ones. */
const SCROLL = 320;

async function update(target: Table, view: Record<string, unknown>) {
  const { readonly } = target.doc;
  target.doc.readonly = false;
  target.doc.updateBlock(target.model, {
    views: [{ ...target.stored(), ...view }],
  } as never);
  target.doc.readonly = readonly;
  await settle();
}

async function scrollTo(target: Table, x: number) {
  target.scroller.scrollLeft = x;
  await settle();
  expect(target.scroller.scrollLeft).toBe(x);
}

const parts = (target: Table) =>
  [
    ['header', target.headers()],
    ['cell', target.cells()],
    ['total', target.totals()],
  ] as const;

/** The left edge of every header, cell and total, by part and property. */
const places = (target: Table) =>
  new Map(
    parts(target).flatMap(([name, elements]) =>
      elements.map(element => [`${name} ${columnOf(element)}`, left(element)])
    )
  );

/** What a pointer meets in the middle of `element` is `element` itself. */
function expectOnTop(element: HTMLElement, label: string) {
  const { x, y, width, height } = element.getBoundingClientRect();
  for (const share of [0.1, 0.5, 0.9]) {
    const hit = document.elementFromPoint(x + width * share, y + height / 2);
    expect(element.contains(hit) || hit?.contains(element), label).toBe(true);
  }
}

/** The opaque box behind `element`, its own or that of its wrapper. */
function backgroundOf(element: HTMLElement) {
  let el: HTMLElement | null = element;
  while (el && getComputedStyle(el).position !== 'sticky') {
    const { backgroundColor } = getComputedStyle(el);
    if (backgroundColor !== 'rgba(0, 0, 0, 0)') return backgroundColor;
    el = el.parentElement;
  }
  return el && getComputedStyle(el).backgroundColor;
}

describe.each(TABLE_NAMES)('the frozen columns of a %s', name => {
  test.each([
    { readonly: false, grouped: false },
    { readonly: true, grouped: false },
    { readonly: false, grouped: true },
    { readonly: true, grouped: true },
  ])('hold while the others scroll under them: %o', async options => {
    table = await mountTable(name, options);
    const before = places(table);
    const [title, status] = table.ids;
    await update(table, { frozenThrough: status });
    // Freezing moves nothing by itself.
    for (const [part, x] of places(table))
      expect(Math.abs(x - before.get(part)!), part).toBeLessThan(EPSILON);

    await scrollTo(table, SCROLL);
    for (const [part, elements] of parts(table)) {
      for (const id of [title!, status!]) {
        const element = elements.find(el => columnOf(el) === id)!;
        const label = `${part} ${id}`;
        expect(element, label).toBeDefined();
        expect(
          Math.abs(left(element) - before.get(label)!),
          label
        ).toBeLessThan(EPSILON);
        expectOnTop(element, label);
        expect(backgroundOf(element), label).toMatch(/^rgb\(/);
      }
      for (const element of elements) {
        const id = columnOf(element);
        if (id === title || id === status) continue;
        // Its cells may have been out of sight until now, its header never.
        const label = `${part} ${id}`;
        expect(
          Math.abs(left(element) + SCROLL - before.get(`header ${id}`)!),
          label
        ).toBeLessThan(EPSILON);
      }
    }
  });

  // Not supported (ADR 0070): only that nothing breaks.
  test('are drawn and selected without an error, right to left', async () => {
    table = await mountTable(name);
    table.block.style.direction = 'rtl';
    await update(table, { frozenThrough: table.ids[1] });
    table.scroller.scrollLeft = -SCROLL;
    await settle();
    expect(table.scroller.scrollLeft).toBeLessThan(0);
    const cell = table.cells().find(el => columnOf(el) === table!.ids[1])!;
    cell.setAttribute('data-spec', 'rtl');
    await press('[data-spec="rtl"]', 0.5);
    expect(table.block.dataSource.viewManager.currentView$.value?.id).toBe('v');
    for (const key of ['{ArrowLeft}', '{ArrowRight}', '{ArrowDown}']) {
      await userEvent.keyboard(key);
      await settle();
    }
    expect(table.headers().length).toBe(WIDTHS.length);
    expect(table.all('.database-focus')).not.toHaveLength(0);
  });

  test('stay in the page once the others are scrolled to the end', async () => {
    table = await mountTable(name);
    await update(table, { frozenThrough: table.ids[1] });
    table.scroller.scrollLeft = 10_000;
    await settle();
    const drawn = table.cells().map(columnOf);
    expect(drawn).toEqual(
      expect.arrayContaining([table.ids[0], table.ids[1], table.ids.at(-1)])
    );
  });

  test('let go of what exceeds half the shown table', async () => {
    table = await mountTable(name);
    await update(table, { frozenThrough: table.ids.at(-1) });
    await scrollTo(table, SCROLL);
    const visible = table.scroller.getBoundingClientRect();
    const held = table
      .headers()
      .filter(
        header => getComputedStyle(header.parentElement!).position === 'sticky'
      );
    expect(held.length).toBeLessThan(WIDTHS.length);
    for (const header of held)
      expect(right(header) - visible.left).toBeLessThanOrEqual(
        visible.width / 2
      );
  });

  /** A side panel's width: the title is wider than the whole of it. */
  const PANEL = 400;
  const WIDE_TITLE = 900;
  /** What a wide title leaves the others: a column of the default width. */
  const ROOM = 180;
  const resizeTo = async (target: Table, width: number | undefined) => {
    target.block.style.display = 'block';
    target.block.style.width = width === undefined ? '' : `${width}px`;
    await settle();
  };
  const widenTitle = (target: Table, width: number) => {
    const [title, ...others] = target.stored()['columns'] as object[];
    return update(target, {
      frozenThrough: target.ids[1],
      columns: [{ ...title, width }, ...others],
    });
  };
  /** The title's header, cell and total share one box; returns its edges. */
  const titleOf = (target: Table) => {
    const boxes = parts(target).map(([, elements]) =>
      elements.find(el => columnOf(el) === target.ids[0])!
    );
    for (const box of boxes) {
      expect(Math.abs(left(box) - left(boxes[0]!))).toBeLessThan(EPSILON);
      // A total's box takes in the separator after it.
      expect(Math.abs(right(box) - right(boxes[0]!))).toBeLessThan(1 + EPSILON);
      expectOnTop(box, box.tagName);
    }
    return { left: left(boxes[0]!), right: right(boxes[0]!) };
  };
  const storedTitle = (target: Table) =>
    (target.stored()['columns'] as { width: number }[])[0]!.width;

  test.each([{ readonly: false }, { readonly: true }])(
    'keep a title wider than a side panel, the others in reach: %o',
    async options => {
      table = await mountTable(name, options);
      await resizeTo(table, PANEL);
      await widenTitle(table, WIDE_TITLE);
      const { left: start, right: end } =
        table.scroller.getBoundingClientRect();
      expect(end - start).toBeLessThanOrEqual(PANEL + EPSILON);
      let scroll = 0;
      for (const [i, id] of table.ids.slice(1).entries()) {
        table.scroller.scrollLeft = scroll;
        await settle();
        const title = titleOf(table);
        // Held where it stands, with room for a column beside it.
        if (scroll > ROOM) expect(end - title.right).toBeGreaterThan(ROOM - 2);
        const cell = table.cells().find(el => columnOf(el) === id)!;
        expect(cell, `${i}`).toBeDefined();
        const seen =
          Math.min(right(cell), end) - Math.max(left(cell), title.right);
        const width = WIDTHS[i + 1]!;
        expect(seen, `${i}`).toBeGreaterThan(Math.min(width, ROOM) - 3);
        scroll += width + 1;
      }
      expect(storedTitle(table)).toBe(WIDE_TITLE);
    }
  );

  test('keep a title over half a page at its own width', async () => {
    table = await mountTable(name);
    const { width } = table.scroller.getBoundingClientRect();
    const wide = Math.round(width * 0.6);
    await widenTitle(table, wide);
    await scrollTo(table, SCROLL);
    const title = titleOf(table);
    expect(Math.abs(title.right - title.left - wide)).toBeLessThan(EPSILON);
    // The one asked for after it scrolls: together they exceed the half.
    const status = table.headers().find(el => columnOf(el) === table!.ids[1])!;
    expect(left(status)).toBeLessThan(title.right - EPSILON);
  });

  test('follow a table resized while it is scrolled', async () => {
    table = await mountTable(name);
    await widenTitle(table, 300);
    await scrollTo(table, SCROLL);
    const wide = titleOf(table);
    await resizeTo(table, PANEL);
    const narrow = titleOf(table);
    const end = table.scroller.getBoundingClientRect().right;
    expect(end - narrow.right).toBeGreaterThan(ROOM - 2);
    // The frame of a selected cell is the drawn one's.
    await press(mark(table, table.ids[0]!, 'narrow'), 0.4);
    const frame = table.all('.database-focus')[0]!;
    expect(Math.abs(left(frame) - narrow.left)).toBeLessThan(2);
    expect(Math.abs(right(frame) - narrow.right)).toBeLessThan(2);
    await resizeTo(table, undefined);
    expect(titleOf(table)).toEqual(wide);
    expect(storedTitle(table)).toBe(300);
  });

  test('are chosen and undone in the menu, by an editor only', async () => {
    table = await mountTable(name);
    const entry = async (at: number, action: string) => {
      table!
        .headers()
        [at]!.querySelector<HTMLElement>('.affine-database-column-move')
        ?.parentElement?.click();
      await settle();
      return document.querySelector<HTMLElement>(
        `affine-menu [data-testid="dv-column-${action}"]`
      );
    };
    const close = async () => {
      document.querySelectorAll('affine-menu').forEach(menu => menu.remove());
      await settle();
    };
    expect(await entry(0, 'unfreeze')).toBeNull();
    await close();
    (await entry(1, 'freeze'))!.click();
    await settle();
    expect(table.stored()['frozenThrough']).toBe(table.ids[1]);
    await close();
    (await entry(3, 'unfreeze'))!.click();
    await settle();
    expect(table.stored()['frozenThrough']).toBeNull();
    await close();
    table.doc.readonly = true;
    await settle();
    expect(await entry(1, 'freeze')).toBeNull();
  });

  const mark = (target: Table, id: string, value: string) => {
    target
      .cells()
      .find(cell => columnOf(cell) === id)!
      .setAttribute('data-spec', value);
    return `[data-spec="${value}"]`;
  };
  const press = async (selector: string, x: number) => {
    await pointerMoveTo(selector, x, 0.5);
    await pointerDown();
    await pointerUp();
    await settle();
  };

  test('cover the frame of a selected cell that scrolls under', async () => {
    table = await mountTable(name);
    const [, status, first] = table.ids;
    await update(table, { frozenThrough: status });
    const selected = mark(table, first!, 'selected');
    await press(selected, 0.8);
    const frame = table.all('.database-focus')[0]!;
    const frozen = table.cells().find(cell => columnOf(cell) === status)!;
    // The frame lets the pointer through: it is caught here to be found.
    frame.style.pointerEvents = 'auto';
    const seenAt = (x: number) => {
      const { top, height } = frozen.getBoundingClientRect();
      return document.elementFromPoint(x, top + height / 2) === frame;
    };
    await scrollTo(table, 60);
    expect(left(frame)).toBeLessThan(right(frozen) - 50);
    expect(seenAt(right(frozen) - 30)).toBe(false);
    expect(seenAt(right(frozen) + 30)).toBe(true);
  });

  test.each(ZOOMS)(
    'leave in sight each cell the arrow keys reach, %o',
    async options => {
      table = await mountTable(name, options);
      const [, status, first, second, third, fourth] = table.ids;
      await update(table, { frozenThrough: status });
      await scrollTo(table, SCROLL);
      await press(mark(table, third!, 'start'), 0.5);
      const expectInSight = (id: string) => {
        const cell = table!.cells().find(el => columnOf(el) === id)!;
        const frame = table!.all('.database-focus')[0]!;
        const frozen = table!.cells().find(el => columnOf(el) === status)!;
        const { right: end } = table!.scroller.getBoundingClientRect();
        expect(cell, id).toBeDefined();
        expect(Math.abs(left(frame) - left(cell)), id).toBeLessThan(2);
        expect(left(cell), id).toBeGreaterThan(right(frozen) - EPSILON);
        expect(right(cell), id).toBeLessThan(end + EPSILON);
      };
      for (const [key, ...reached] of [
        ['{ArrowLeft}', second, first],
        ['{ArrowRight}', second, third, fourth],
      ])
        for (const id of reached) {
          await userEvent.keyboard(key!);
          await settle();
          expectInSight(id!);
        }
    }
  );

  test.each(ZOOMS)('hold up to the same boundary, %o', async options => {
    table = await mountTable(name, options);
    const { zoom = 1 } = options;
    const [, status] = table.ids;
    await update(table, { frozenThrough: status });
    const before = right(table.headers()[1]!);
    await scrollTo(table, SCROLL);
    for (const [part, elements] of parts(table)) {
      const element = elements.find(el => columnOf(el) === status)!;
      const edge = right(element);
      expect(Math.abs(edge - before), part).toBeLessThan((1 + EPSILON) * zoom);
      expectOnTop(element, part);
    }
  });

  test.each(ZOOMS)(
    'leave a range of the others where it is dragged, %o',
    async options => {
      table = await mountTable(name, options);
      const [, status, , second, third] = table.ids;
      await update(table, { frozenThrough: status });
      await scrollTo(table, SCROLL);
      const from = mark(table, second!, 'from');
      const to = mark(table, third!, 'to');
      await pointerMoveTo(to, 0.5, 0.5);
      await pointerDown();
      await pointerMoveTo(from, 0.9, 0.5, 8);
      await settle();
      await pointerUp();
      await settle();
      const range = table.all('.database-selection')[0]!;
      expect(Math.abs(left(range) - left(table.all(from)[0]!))).toBeLessThan(2);
      expect(Math.abs(right(range) - right(table.all(to)[0]!))).toBeLessThan(2);
    }
  );

  test.each(ZOOMS)(
    'keep the start of a range dragged from one of them, %o',
    async options => {
      table = await mountTable(name, options);
      const [, status, , , third] = table.ids;
      await update(table, { frozenThrough: status });
      await scrollTo(table, SCROLL);
      const from = mark(table, status!, 'from');
      const to = mark(table, third!, 'to');
      await pointerMoveTo(from, 0.8, 0.5);
      await pointerDown();
      await pointerMoveTo(to, 0.5, 0.5, 8);
      await settle();
      await pointerUp();
      await settle();
      const range = table.all('.database-selection')[0]!;
      const cell = (selector: string) => table!.all(selector)[0]!;
      for (const scroll of [SCROLL, 0]) {
        await scrollTo(table, scroll);
        expect(Math.abs(left(range) - left(cell(from)))).toBeLessThan(2);
        expect(Math.abs(right(range) - right(cell(to)))).toBeLessThan(2);
      }
    }
  );
});

// Past the edge of the table, so not at the zoom whose note exceeds the screen.
describe.each(TABLE_NAMES)('a range dragged out of a %s', name => {
  test.each(ZOOMS.slice(0, 2))(
    'brings the last column in sight, %o',
    async options => {
      table = await mountTable(name, options);
      const [, status, first] = table.ids;
      await update(table, { frozenThrough: status });
      const { scroller } = table;
      scroller.setAttribute('data-spec', 'scroller');
      const from = table.cells().find(cell => columnOf(cell) === first)!;
      from.setAttribute('data-spec', 'from');
      const { top, bottom } = scroller.getBoundingClientRect();
      const middle = from.getBoundingClientRect();
      const y = (middle.top + middle.height / 2 - top) / (bottom - top);
      await pointerMoveTo('[data-spec="from"]', 0.5, 0.5);
      await pointerDown();
      await pointerMoveTo('[data-spec="scroller"]', 1.15, y, 8);
      // The table scrolls by itself, a little at each frame.
      for (let i = 0, x = -1; i < 20 && scroller.scrollLeft !== x; i++) {
        x = scroller.scrollLeft;
        await wait(300);
      }
      await pointerUp();
      await settle();
      const last = table
        .cells()
        .find(el => columnOf(el) === table!.ids.at(-1))!;
      expect(last).toBeDefined();
      expect(right(last)).toBeLessThan(right(scroller) + 2);
      const range = table.all('.database-selection')[0]!;
      expect(Math.abs(left(range) - left(from))).toBeLessThan(2);
      // The virtual table also takes in the cell of its "+", after the last one.
      expect(right(range)).toBeGreaterThan(right(last) - 2);
    }
  );
});

// The virtual table neither resizes nor moves a column with the pointer:
// what draws its guide looks for an element that table never had.
describe('the pointer on the headers of a scrolled table', () => {
  const header = (target: Table, id: string, value: string) => {
    const element = target.headers().find(el => columnOf(el) === id)!;
    element.setAttribute('data-spec', value);
    return element;
  };

  test('resizes a frozen column', async () => {
    table = await mountTable('table');
    const [, status] = table.ids;
    await update(table, { frozenThrough: status });
    await scrollTo(table, SCROLL);
    const element = header(table, status!, 'status');
    await pointerMoveTo('[data-spec="status"]', 1, 0.5);
    await pointerDown();
    await pointerMoveTo('[data-spec="status"]', 1.2, 0.5, 8);
    await settle();
    await pointerUp();
    await settle();
    const columns = table.stored()['columns'] as { width: number }[];
    expect(columns[1]!.width).toBeGreaterThan(WIDTHS[1]! + 15);
    const cell = table.cells().find(el => columnOf(el) === status)!;
    expect(Math.abs(right(cell) - right(element))).toBeLessThan(EPSILON);
  });

  test('resizes a title from the edge it is drawn at', async () => {
    table = await mountTable('table');
    const [title, ...others] = table.stored()['columns'] as object[];
    await update(table, {
      frozenThrough: table.ids[0],
      columns: [{ ...title, width: 900 }, ...others],
    });
    table.block.style.display = 'block';
    table.block.style.width = '400px';
    await settle();
    const element = header(table, table.ids[0]!, 'title');
    const drawn = element.offsetWidth;
    expect(drawn).toBeLessThan(400);
    await pointerMoveTo('[data-spec="title"]', 1, 0.5);
    await pointerDown();
    await pointerMoveTo('[data-spec="title"]', 0.8, 0.5, 8);
    await settle();
    await pointerUp();
    await settle();
    const [stored] = table.stored()['columns'] as { width: number }[];
    expect(Math.abs(stored!.width - drawn * 0.8)).toBeLessThan(4);
    expect(element.offsetWidth).toBe(stored!.width);
  });

  test('drops a column where a frozen one is seen', async () => {
    table = await mountTable('table');
    const [title, status, first, second, third, fourth] = table.ids;
    await update(table, { frozenThrough: status });
    await scrollTo(table, SCROLL);
    header(table, status!, 'status');
    header(table, third!, 'third');
    await pointerMoveTo('[data-spec="third"]', 0.5, 0.5);
    await pointerDown();
    await pointerMoveTo('[data-spec="status"]', 0.4, 0.5, 12);
    await settle();
    await pointerUp();
    await settle();
    const columns = table.stored()['columns'] as { id: string }[];
    // Frozen with it: it now stands before the boundary, which has not moved.
    expect(columns.map(({ id }) => id)).toEqual([
      title,
      third,
      status,
      first,
      second,
      fourth,
    ]);
    expect(table.stored()['frozenThrough']).toBe(status);
  });
});
