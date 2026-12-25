import {
  addProperty,
  type DatabaseBlockComponent,
  databaseBlockProperties,
  getCell,
  updateCell,
} from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine-model';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/**
 * A progress cell holds one line: its number never wraps, its bar gives up
 * its width first, and only a number wider than the cell ends in an ellipsis.
 * The number had a fixed 25 px box that shrank with the bar: "100" broke in two
 * in a host that lets words break anywhere, and a longer value was drawn over
 * the bar and the next column. A negative value also drew a full bar, its
 * width being no valid css. Layout only a browser can measure.
 */
const VALUES = [0, 7, 100, -12.5, 33.333333333333336, 123456789012345];
const WIDTHS = [60, 100, 180];

describe('progress cell in a narrow column', () => {
  let model!: DatabaseBlockModel;
  let progress!: string;

  const settle = async () => {
    await wait(100);
    for (let i = 0; i < 4; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  };
  const cells = (root: ParentNode) =>
    Array.from(
      root.querySelectorAll<HTMLElement>('affine-database-progress-cell'),
      cell => {
        const number = cell.querySelector<HTMLElement>(
          '[data-testid="progress"]'
        )!;
        const track = cell.querySelector<HTMLElement>(
          '[data-testid="progress-background"]'
        )!;
        const range = document.createRange();
        range.selectNodeContents(number);
        return {
          value: Number(number.textContent),
          lines: new Set(
            [...range.getClientRects()].map(rect => Math.round(rect.top))
          ).size,
          cut: number.scrollWidth > number.clientWidth,
          track: track.getBoundingClientRect().width,
          fill: track.firstElementChild!.getBoundingClientRect().width,
          overflow:
            number.getBoundingClientRect().right -
            // In the panel, its field: a wide number once pushed the cell out.
            (
              cell.closest('affine-data-view-record-field') ?? cell
            ).getBoundingClientRect().right,
        };
      }
    );

  beforeEach(async () => {
    const cleanup = await setupEditor('page');
    const doc = window.doc;
    const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
    const databaseId = doc.addBlock(
      'affine:database',
      { columns: [], titleColumn: 'Title' },
      noteId
    );
    model = doc.getModelById(databaseId) as DatabaseBlockModel;
    progress = addProperty(
      model,
      'end',
      databaseBlockProperties.progressColumnConfig.create('Progress')
    );
    for (const value of VALUES) {
      const row = doc.addBlock(
        'affine:paragraph',
        { text: new Text(`${value}`) },
        databaseId
      );
      updateCell(model, row, { columnId: progress, value });
    }
    // What a host's own panel may set around a view, and its cells inherit.
    const host = document.createElement('style');
    host.textContent =
      'affine-database, affine-data-view-record-detail { overflow-wrap: anywhere }';
    document.head.append(host);
    return () => {
      host.remove();
      cleanup();
    };
  });

  const show = async (width: number) => {
    window.doc.updateBlock(model, {
      views: [
        {
          id: 'table-1',
          name: 'Table',
          mode: 'table',
          columns: [{ id: progress, width }],
          filter: { type: 'group', op: 'and', conditions: [] },
        },
      ],
    });
    await settle();
    return document.querySelector<DatabaseBlockComponent>(
      `affine-database[data-block-id="${model.id}"]`
    )!;
  };

  const expectOneLine = (drawn: ReturnType<typeof cells>) => {
    expect(drawn.map(cell => cell.value)).toEqual(VALUES);
    for (const cell of drawn) {
      expect(cell.lines, `${cell.value} on one line`).toBe(1);
      expect(cell.overflow).toBeLessThanOrEqual(0);
      // The bar gives up its width before a figure is cut.
      if (cell.cut) expect(cell.track).toBe(0);
      const ratio = Math.min(1, Math.max(0, cell.value / 100));
      expect(cell.fill).toBeCloseTo(cell.track * ratio, 0);
    }
    expect(drawn[2]!.cut).toBe(false);
  };

  test.each(WIDTHS)('keeps one line in a column of %i px', async width => {
    const block = await show(width);
    const drawn = cells(block);
    expectOneLine(drawn);
    if (width >= 100) expect(drawn[2]!.track).toBeGreaterThan(0);
  });

  // A bar with no width left has no position to read: the drag divided by it
  // and wrote NaN over the value, on a mere click of the handle.
  test('a drag never loses the value', async () => {
    const drag = async (block: HTMLElement, index: number, to: number) => {
      const cell = block.querySelectorAll<HTMLElement>(
        'affine-database-progress-cell'
      )[index]!;
      const container = cell.closest<
        HTMLElement & { selectCurrentCell: (editing: boolean) => void }
      >('dv-table-view-cell-container')!;
      // Selected, then edited.
      container.selectCurrentCell(true);
      container.selectCurrentCell(true);
      await settle();
      const track = cell.querySelector<HTMLElement>(
        '[data-testid="progress-background"]'
      )!;
      const at = (type: string, ratio: number) => {
        const { left, width } = track.getBoundingClientRect();
        return new PointerEvent(type, {
          bubbles: true,
          clientX: left + width * ratio,
        });
      };
      cell
        .querySelector('[data-testid="progress-drag-handle"]')!
        .dispatchEvent(at('pointerdown', 0));
      await settle();
      window.dispatchEvent(at('pointermove', to));
      window.dispatchEvent(at('pointerup', to));
      container.selectCurrentCell(false);
      await settle();
      return getCell(model, model.children[index]!.id, progress)?.value;
    };

    expect(await drag(await show(60), 5, 0.5)).toBe(VALUES[5]);
    // The long number gave its width back to the bar as the drag began. Wide
    // enough for a bar to grab beside it in any system font.
    expect(await drag(await show(320), 4, 0.5)).toBe(50);
  });

  test.each([280, 360])('keeps one line in a panel of %i px', async width => {
    const block = await show(180);
    const panel = document.createElement('div');
    panel.style.width = `${width}px`;
    for (const row of model.children) {
      const detail = document.createElement('affine-data-view-record-detail');
      detail.view = block.dataSource.viewManager.currentView$.value!;
      detail.rowId = row.id;
      panel.append(detail);
    }
    document.body.append(panel);
    try {
      await settle();
      expectOneLine(cells(panel));
    } finally {
      panel.remove();
    }
  });
});
