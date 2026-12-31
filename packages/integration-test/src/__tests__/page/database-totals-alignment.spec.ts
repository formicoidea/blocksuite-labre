import { afterEach, describe, expect, test } from 'vitest';

import {
  columnOf,
  left,
  mountTable,
  right,
  settle,
  TABLE_NAMES,
  TABLES,
  WIDTHS,
} from './database-table-columns.base.js';

/**
 * The totals of a table stand under their columns, whoever reads it (labre
 * recette of 2026-12-30: 24px to the right on a public link). The header and
 * the rows drop the 24px gutter of the row handles in a read-only view and
 * draw 1px after every column; the totals row did neither, so it was shifted
 * right for a reader and drifted left by 1px a column for everybody.
 *
 * What it would have caught:
 * - totals shifted in a read-only table, or drifting along its columns;
 * - the same in a grouped table, after a resize, or scrolled sideways;
 * - a table that keeps the old gutter when the right changes while it is open;
 * - a reader offered "Calculate", or a menu whose choice is never kept.
 */

type Table = Awaited<ReturnType<typeof mountTable>>;
let table: Table | undefined;

afterEach(() => {
  table?.cleanup();
  table = undefined;
});

/** Subpixel rounding between two boxes laid out on the same edge. */
const EPSILON = 0.6;

function expectAligned({ headers, cells, totals }: Table) {
  const columns = headers();
  expect(columns.length).toBe(WIDTHS.length);
  const boxes: [string, string, Element][] = [
    ...cells().map(
      cell => ['cell', columnOf(cell), cell] as [string, string, Element]
    ),
    ...totals().map(
      total =>
        ['total', columnOf(total), total.firstElementChild!] as [
          string,
          string,
          Element,
        ]
    ),
  ];
  // The virtual table draws no cell far out of sight, and every total.
  expect(boxes.length).toBeGreaterThan(columns.length);
  for (const [name, id, box] of boxes) {
    const header = columns.find(column => columnOf(column) === id)!;
    expect(
      Math.abs(left(box) - left(header)),
      `${name} ${id} left`
    ).toBeLessThan(EPSILON);
    expect(
      Math.abs(right(box) - right(header)),
      `${name} ${id} right`
    ).toBeLessThan(EPSILON);
  }
}

describe.each(TABLE_NAMES)('the totals of a %s', name => {
  test.each([
    { readonly: false, grouped: false },
    { readonly: true, grouped: false },
    { readonly: false, grouped: true },
    { readonly: true, grouped: true },
  ])('stand under their columns: %o', async options => {
    table = await mountTable(name, options);
    expectAligned(table);
    table.scroller.scrollLeft = 150;
    await settle();
    expectAligned(table);
  });

  test('follow a resize and a right that changes', async () => {
    table = await mountTable(name);
    const view = table.stored();
    table.doc.updateBlock(table.model, {
      views: [
        {
          ...view,
          columns: (view['columns'] as object[]).map((column, i) =>
            i === 1 ? { ...column, width: 301 } : column
          ),
        },
      ],
    } as never);
    await settle();
    expectAligned(table);
    table.doc.readonly = true;
    await settle();
    expectAligned(table);
    table.doc.readonly = false;
    await settle();
    expectAligned(table);
  });

  test('are results only for a reader, a menu for an editor', async () => {
    table = await mountTable(name, { readonly: true });
    const open = () => document.querySelectorAll('affine-menu').length;
    const [untotalled, , totalled] = table.totals();
    expect(table.all(TABLES[name].total)[0]!.textContent!.trim()).toBe('');
    expect(totalled!.textContent).toContain('6');
    for (const total of [untotalled!, totalled!]) {
      total.click();
      await settle();
      expect(open()).toBe(0);
      expect(
        getComputedStyle(total.querySelector('.stats-cell')!).cursor
      ).not.toBe('pointer');
      expect(total.querySelector('[role="button"], button')).toBeNull();
    }

    table.doc.readonly = false;
    await settle();
    expect(table.totals()[0]!.textContent).toContain('Calculate');
    table.totals()[0]!.click();
    await settle();
    expect(open()).toBe(1);

    // The right is withdrawn while the menu is open: its choice is dropped.
    const before = JSON.stringify(table.stored());
    table.doc.readonly = true;
    await settle();
    document
      .querySelector<HTMLElement>('affine-menu affine-menu-button')!
      .click();
    await settle();
    expect(JSON.stringify(table.stored())).toBe(before);
  });
});
