/**
 * Issue #874 (upstream toeverything/AFFiNE#16090): a database cell whose
 * stored value is missing, `undefined`, `null`, or a text marker with no
 * `delta` exports to Markdown, HTML and plain text as the view reads it,
 * instead of failing the whole export.
 *
 * `processTable` (`database/block/src/adapters/utils.ts`) handed the stored
 * value to the column's `rawValue.toString` as is: a link printed it raw and
 * the adapters then read `undefined.delta`, a multi-select threw on
 * `undefined.map`, a progress on `undefined.toString`. `isDelta` checked the
 * text marker alone, so a marker with no `delta` (in any column, and as a
 * row title) reached `deltaToAST(undefined)`. One TypeError killed the doc
 * export and every copy as Markdown.
 *
 * Ordinary gestures store such cells: cutting table cells writes
 * `value: undefined` (`engine/.../table/pc/controller/clipboard.ts`),
 * changing a column type with no converter writes `undefined` on every row
 * (`block/src/data-source.ts`), and a JSON snapshot drops `undefined`,
 * leaving `{ columnId }`. The export now reads a stored cell with the view's
 * rule (`readStoredCellValue`, the tail of `getCellValue`, #656): nullish or
 * schema-rejected reads as the column default, so an empty progress exports
 * `0` and an empty checkbox `False`, as the cells show them.
 *
 * What it would have caught: any of those cells throwing or printing
 * something other than the view's value, and the fix swallowing real
 * content (a rich-text delta in snapshot form is not a `Text`, so it must
 * not go through the column schema).
 */
import {
  HtmlAdapter,
  MarkdownAdapter,
  PlainTextAdapter,
} from '@labre/affine-shared/adapters';
import type { BlockSnapshot } from '@labre/store';
import { describe, expect, test } from 'vitest';

import { createJob } from '../utils/create-job.js';
import { getProvider } from '../utils/get-provider.js';

const provider = getProvider();

const MARKER = '$blocksuite:internal:text$';

const deltaText = (insert: string) => ({
  [MARKER]: true,
  delta: [{ insert }],
});

const OPTIONS = {
  options: [
    { id: 'a', value: 'alpha', color: 'var(--affine-tag-white)' },
    { id: 'b', value: 'beta', color: 'var(--affine-tag-green)' },
  ],
};

const DATA: Record<string, Record<string, unknown>> = {
  select: OPTIONS,
  'multi-select': OPTIONS,
  number: { decimal: 0 },
};

/**
 * What the view reads for an empty cell of each type, stored explicitly (a
 * missing cell exports empty), and what it prints.
 */
const EMPTY: Record<string, { stored?: unknown; printed: string }> = {
  link: { printed: '' },
  'multi-select': { stored: [], printed: '' },
  progress: { stored: 0, printed: '0' },
  'rich-text': { printed: '' },
  select: { stored: null, printed: '' },
  number: { stored: null, printed: '' },
  date: { stored: null, printed: '' },
  checkbox: { stored: false, printed: 'False' },
};
const TYPES = Object.keys(EMPTY);

const SHAPES: { name: string; cell: Record<string, unknown> }[] = [
  { name: 'no value key', cell: {} },
  { name: 'an undefined value', cell: { value: undefined } },
  { name: 'a null value', cell: { value: null } },
  { name: 'a text marker with no delta', cell: { value: { [MARKER]: true } } },
];

const adapters = [
  { name: 'markdown', Adapter: MarkdownAdapter },
  { name: 'plain text', Adapter: PlainTextAdapter },
  { name: 'html', Adapter: HtmlAdapter },
];

function databaseSnapshot(
  type: string,
  cell: Record<string, unknown> | undefined,
  title: unknown = deltaText('Row')
): BlockSnapshot {
  return {
    type: 'block',
    id: 'database',
    flavour: 'affine:database',
    props: {
      columns: [
        { type: 'title', name: 'Title', data: {}, id: 'title' },
        { type, name: type, data: DATA[type] ?? {}, id: 'col' },
      ],
      cells: cell ? { row: { col: { columnId: 'col', ...cell } } } : {},
    },
    children: [
      {
        type: 'block',
        id: 'row',
        flavour: 'affine:paragraph',
        props: { type: 'text', text: title },
        children: [],
      },
    ],
  };
}

function emptyReference(type: string) {
  const { stored } = EMPTY[type]!;
  return databaseSnapshot(
    type,
    stored === undefined ? undefined : { value: stored }
  );
}

/** The cells of the plain-text table's only row, padding trimmed. */
function plainTextRow(file: string): string[] {
  const last = file.trim().split('\n').at(-1) ?? '';
  return last
    .split('|')
    .slice(1, -1)
    .map(cell => cell.trim());
}

const cases = adapters.flatMap(adapter =>
  SHAPES.flatMap(shape => TYPES.map(type => ({ ...adapter, shape, type })))
);

describe('database cells the view reads as empty (#874)', () => {
  test.each(cases)(
    'export to $name a $type cell with $shape.name as its empty value',
    async ({ Adapter, shape, type }) => {
      const adapter = new Adapter(createJob(), provider);
      const expected = await adapter.fromBlockSnapshot({
        snapshot: emptyReference(type),
      });
      const target = await adapter.fromBlockSnapshot({
        snapshot: databaseSnapshot(type, shape.cell),
      });
      expect(target.file).toBe(expected.file);
    }
  );

  test.each(TYPES)(
    'print an empty %s cell as the view shows it',
    async type => {
      const adapter = new PlainTextAdapter(createJob(), provider);
      const target = await adapter.fromBlockSnapshot({
        snapshot: databaseSnapshot(type, { value: undefined }),
      });
      expect(plainTextRow(target.file)).toEqual(['Row', EMPTY[type]!.printed]);
    }
  );

  test.each(adapters)(
    'export to $name a row title with a text marker and no delta as empty',
    async ({ Adapter }) => {
      const adapter = new Adapter(createJob(), provider);
      const expected = await adapter.fromBlockSnapshot({
        snapshot: databaseSnapshot('link', undefined, deltaText('')),
      });
      const target = await adapter.fromBlockSnapshot({
        snapshot: databaseSnapshot('link', undefined, { [MARKER]: true }),
      });
      expect(target.file).toBe(expected.file);
    }
  );
});

const FILLED: { type: string; value: unknown; printed: string }[] = [
  {
    type: 'rich-text',
    value: deltaText('kept text'),
    printed: 'kept text',
  },
  {
    type: 'link',
    value: 'https://example.com',
    printed: 'https://example.com',
  },
  { type: 'multi-select', value: ['a', 'b'], printed: 'alpha,beta' },
  { type: 'progress', value: 65, printed: '65' },
];

describe('database cells with content still export it (#874)', () => {
  test.each(
    adapters
      .filter(({ Adapter }) => Adapter !== PlainTextAdapter)
      .flatMap(adapter => FILLED.map(filled => ({ ...adapter, filled })))
  )(
    'export to $name a $filled.type cell with its content',
    async ({ Adapter, filled }) => {
      const adapter = new Adapter(createJob(), provider);
      const target = await adapter.fromBlockSnapshot({
        snapshot: databaseSnapshot(filled.type, { value: filled.value }),
      });
      expect(target.file).toContain(filled.printed);
    }
  );

  test.each(FILLED)('print a $type cell exactly', async filled => {
    const adapter = new PlainTextAdapter(createJob(), provider);
    const target = await adapter.fromBlockSnapshot({
      snapshot: databaseSnapshot(filled.type, { value: filled.value }),
    });
    expect(plainTextRow(target.file)).toEqual(['Row', filled.printed]);
  });
});
