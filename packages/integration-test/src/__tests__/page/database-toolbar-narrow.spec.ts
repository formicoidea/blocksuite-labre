import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { Text } from '@labre/store';
import { beforeEach, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **The tools of a view stay inside a column narrower than them.**
 *
 * What it would have caught: the filter, sort, search, options and "New" on
 * one line that never wraps, so in a narrow column (a phone, a base in a
 * column, a long "New" in the host's language) the last ones went past its
 * edge, "New" first.
 */

const NARROW = 150;
/** Taller than one line of tools, shorter than two. */
const ONE_LINE = 40;
const TOOLBAR = '.affine-database-toolbar';

let database: HTMLElement;

beforeEach(async () => {
  const cleanup = await setupEditor('page');
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const id = doc.addBlock(
    'affine:database',
    { title: new Text('Portfolio') },
    noteId
  );
  const writer = new DatabaseBlockDataSource(
    doc.getModelById(id) as DatabaseBlockModel
  );
  writer.viewManager.viewAdd('table');
  writer.rowAdd('end');
  writer.dispose();
  await wait(200);
  database = document.querySelector('affine-database')!;
  return cleanup;
});

const controls = () =>
  Array.from(document.querySelector(TOOLBAR)!.children, control =>
    (control.firstElementChild ?? control).getBoundingClientRect()
  ).filter(box => box.width > 0);

test('the tools go to a second line rather than past the edge', async () => {
  database.style.display = 'block';
  database.style.width = `${NARROW}px`;
  await wait(100);
  const edge = Math.ceil(database.getBoundingClientRect().right);

  expect(controls().length).toBeGreaterThan(2);
  for (const box of controls()) {
    expect(Math.floor(box.right)).toBeLessThanOrEqual(edge);
  }
  expect(document.querySelector(TOOLBAR)!.clientHeight).toBeGreaterThan(
    ONE_LINE
  );
});

test('with the room for them, they keep one line', () => {
  expect(document.querySelector(TOOLBAR)!.clientHeight).toBeLessThan(ONE_LINE);
});
