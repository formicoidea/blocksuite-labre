import {
  addProperty,
  type DatabaseBlockComponent,
  databaseBlockProperties,
  updateCell,
} from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { FeatureFlagService } from '@labre/affine/shared/services';
import { Text } from '@labre/store';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/** The two desktop renderers of a table, and what each names its parts. */
export const TABLES = {
  table: {
    virtual: false,
    scroller: '.dv-table-scroll-container',
    header: 'affine-database-header-column',
    cell: 'dv-table-view-cell-container',
    total: 'affine-database-column-stats-cell',
  },
  'virtual table': {
    virtual: true,
    // The nearest scroller is found from a cell: its class is generated.
    scroller: undefined,
    header: 'virtual-database-header-column',
    cell: 'affine-database-virtual-cell-container',
    total: 'affine-database-virtual-column-stats-cell',
  },
} as const;
export type TableName = keyof typeof TABLES;
export const TABLE_NAMES = Object.keys(TABLES) as TableName[];

/** Title first; the last ones are out of sight until the table is scrolled. */
export const WIDTHS = [200, 120, 180, 160, 240, 200];

const SETTLE_MS = 300;
export const settle = async () => {
  await wait(SETTLE_MS);
  for (let i = 0; i < 4; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
};

export type TableOptions = {
  readonly?: boolean;
  grouped?: boolean;
  /** Keys added to the stored view. */
  view?: Record<string, unknown>;
  rows?: number;
  /** Shows the table in a note of the canvas, at this zoom. */
  zoom?: number;
};

/**
 * A real `affine:database` block showing one table view of six columns of
 * unequal widths, wider than the page. The sum of every number column is on.
 */
export async function mountTable(
  name: TableName,
  { readonly = false, grouped = false, view, rows = 3, zoom }: TableOptions = {}
) {
  const parts = TABLES[name];
  const cleanup = await setupEditor(zoom ? 'edgeless' : 'page');
  const doc = window.doc;
  const flags = doc.get(FeatureFlagService);
  flags.setFlag('enable_table_virtual_scroll', parts.virtual);
  const noteId = doc.addBlock(
    'affine:note',
    zoom ? { xywh: '[-380,-200,760,400]' } : {},
    doc.root!.id
  );
  const id = doc.addBlock(
    'affine:database',
    { columns: [], titleColumn: 'Title' },
    noteId
  );
  const model = doc.getModelById(id) as DatabaseBlockModel;
  const status = addProperty(
    model,
    'end',
    databaseBlockProperties.selectColumnConfig.create('Status', {
      options: [
        { id: 'todo', value: 'Todo', color: 'var(--affine-tag-blue)' },
        { id: 'done', value: 'Done', color: 'var(--affine-tag-green)' },
      ],
    })
  );
  const numbers = WIDTHS.slice(2).map((_, i) =>
    addProperty(
      model,
      'end',
      databaseBlockProperties.numberColumnConfig.create(`Number ${i + 1}`)
    )
  );
  const rowIds = Array.from({ length: rows }, (_, i) =>
    doc.addBlock('affine:paragraph', { text: new Text(`Row ${i + 1}`) }, id)
  );
  rowIds.forEach((rowId, row) => {
    updateCell(model, rowId, {
      columnId: status,
      value: row % 2 ? 'done' : 'todo',
    });
    numbers.forEach((columnId, i) =>
      updateCell(model, rowId, { columnId, value: (row + 1) * (i + 1) })
    );
  });
  const titleId = 'title';
  const ids = [titleId, status, ...numbers];
  doc.updateBlock(model, {
    views: [
      {
        id: 'v',
        name: 'Table',
        mode: 'table',
        columns: ids.map((column, i) => ({
          id: column,
          hide: false,
          width: WIDTHS[i],
          ...(i >= 2 && { statCalcType: 'sum' }),
        })),
        filter: { type: 'group', op: 'and', conditions: [] },
        header: { titleColumn: titleId, iconColumn: 'type' },
        ...(grouped && {
          groupBy: { type: 'groupBy', columnId: status, name: 'select' },
          groupProperties: [],
        }),
        ...view,
      },
    ],
  });
  doc.readonly = readonly;
  await settle();
  const block = document.querySelector<DatabaseBlockComponent>(
    `affine-database[data-block-id="${id}"]`
  )!;
  block.dataSource.viewManager.setCurrentView('v');
  if (zoom) {
    const { gfx } = getDocRootBlock(doc, window.editor, 'edgeless');
    gfx.viewport.setViewport(zoom, [0, 200]);
    // The pointer reaches the cells of a note only while it is edited.
    gfx.selection.set({ elements: [noteId], editing: true });
  }
  await settle();

  const all = (selector: string) => [
    ...block.querySelectorAll<HTMLElement>(selector),
  ];
  /** The cells of one row or one group, in the order they are drawn. */
  const byLeft = (elements: HTMLElement[]) =>
    elements.sort((a, b) => left(a) - left(b));
  const first = (elements: HTMLElement[]) => {
    const top = Math.min(...elements.map(e => e.getBoundingClientRect().top));
    return byLeft(
      elements.filter(e => e.getBoundingClientRect().top - top < 5)
    );
  };
  return {
    doc,
    model,
    block,
    ids,
    rowIds,
    all,
    headers: () => first(all(parts.header)),
    cells: () => first(all(parts.cell)),
    totals: () => first(all(parts.total)),
    get scroller() {
      let el = all(parts.header)[0]!.parentElement!;
      while (getComputedStyle(el).overflowX !== 'scroll')
        el = el.parentElement!;
      return el;
    },
    stored: () => model.props.views[0] as unknown as Record<string, unknown>,
    cleanup: () => {
      doc.readonly = false;
      flags.setFlag('enable_table_virtual_scroll', false);
      document.querySelectorAll('affine-menu').forEach(menu => menu.remove());
      cleanup();
    },
  };
}

/** The property a header, a cell or a total belongs to. */
export const columnOf = (element: Element) =>
  (element as unknown as { column?: { id: string }; columnId: string }).column
    ?.id ?? (element as unknown as { columnId: string }).columnId;

export const left = (element: Element) => element.getBoundingClientRect().left;
export const right = (element: Element) =>
  element.getBoundingClientRect().right;
