import {
  addProperty,
  type DatabaseBlockComponent,
  databaseBlockProperties,
  updateCell,
} from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { Text } from '@labre/store';
import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { setupEditor } from '../utils/setup.js';

/**
 * **The options of a select are edited from the keyboard.**
 *
 * Real keystrokes (Playwright's keyboard) in a table's cell: the "⋯" of an
 * option and the "×" of a picked one were boxes no key reached, so renaming,
 * recolouring, deleting and removing took a mouse.
 *
 * What it would have caught:
 * - Tab from the field skipping the "⋯" of the option the arrows selected, or
 *   stopping on the "⋯" of every other option;
 * - Enter on it opening nothing, or typing in the cell under the picker;
 * - the focus lost to the page once the option's menu closes, or once the
 *   option it was opened from is deleted;
 * - Enter on "×" not removing the pick, or neither button having a name.
 * - a name half typed lost when the editor leaves the page without a click (a
 *   back navigation), or written in a base a colleague deleted meanwhile;
 * - Escape, after a trip to another window, keeping the typed name.
 *
 * The single write of a rename is in `option-rename.unit.spec.ts`.
 */

const OPTIONS = [
  { id: 'a', value: 'Doing', color: 'var(--affine-tag-blue)' },
  { id: 'b', value: 'Done', color: 'var(--affine-tag-green)' },
];
const PATIENCE_MS = 5000;
const until = <T>(check: () => T) =>
  vi.waitFor(check, { timeout: PATIENCE_MS });

let cleanup: (() => void) | undefined;
let model!: DatabaseBlockModel;
let status!: string;
let row!: string;

const names = () => {
  const column = model.props.columns.find(({ id }) => id === status)!;
  return (column.data as { options: { value: string }[] }).options.map(
    option => option.value
  );
};
const picked = () => model.props.cells[row]?.[status]?.value;
const picker = () => document.querySelector('affine-multi-tag-select');
const field = () => picker()?.querySelector('input');
const focused = () => document.activeElement as HTMLElement;

beforeEach(async () => {
  cleanup = await setupEditor('page');
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const id = doc.addBlock(
    'affine:database',
    { columns: [], titleColumn: 'Title' },
    noteId
  );
  model = doc.getModelById(id) as DatabaseBlockModel;
  status = addProperty(
    model,
    'end',
    databaseBlockProperties.multiSelectColumnConfig.create('Status', {
      options: OPTIONS,
    })
  );
  row = doc.addBlock('affine:paragraph', { text: new Text('Alpha') }, id);
  updateCell(model, row, { columnId: status, value: ['b'] });
  doc.updateBlock(model, {
    views: [
      {
        id: 'table-1',
        name: 'Table',
        mode: 'table',
        columns: model.props.columns.map(column => ({ id: column.id })),
        filter: { type: 'group', op: 'and', conditions: [] },
        header: {},
      },
    ],
  });
  const cell = await until(() => {
    const found = document
      .querySelector<DatabaseBlockComponent>(
        `affine-database[data-block-id="${id}"]`
      )
      ?.querySelector<
        HTMLElement & { selectCurrentCell(editing: boolean): void }
      >('affine-database-multi-select-cell');
    if (!found) throw new Error('the cell is not drawn');
    return found;
  });
  // Selected, then edited, as two clicks do.
  cell.selectCurrentCell(true);
  cell.selectCurrentCell(true);
  await until(() => expect(focused()).toBe(field()));
});

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

describe('the options of a select, from the keyboard', () => {
  test('an option is renamed, then the focus is back on its button', async () => {
    await userEvent.keyboard('{ArrowDown}{Tab}');
    const more = focused();
    expect(more.getAttribute('aria-label')).toBe('Edit option Done');
    expect(getComputedStyle(more).outlineStyle).toBe('solid');

    await userEvent.keyboard('{Enter}');
    await until(() =>
      expect(focused().className).toContain('affine-menu-input')
    );
    expect(more.getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('Closed');
    expect(names()).toEqual(['Doing', 'Done']);
    await userEvent.keyboard('{Enter}');
    expect(names()).toEqual(['Doing', 'Closed']);
    await until(() => expect(focused()).toBe(more));
    expect(more.getAttribute('aria-label')).toBe('Edit option Closed');
    expect(picker()).not.toBeNull();
  });

  test('an option deleted from its button leaves the focus in the field', async () => {
    await userEvent.keyboard('{Tab}{Enter}');
    await until(() =>
      expect(focused().className).toContain('affine-menu-input')
    );
    await userEvent.keyboard('{Escape}{ArrowDown}{Enter}');
    expect(names()).toEqual(['Done']);
    await until(() => expect(focused()).toBe(field()));
  });

  /** The rename field of "Doing", with a name typed and not left. */
  const typing = async () => {
    await userEvent.keyboard('{Tab}{Enter}');
    await until(() =>
      expect(focused().className).toContain('affine-menu-input')
    );
    await userEvent.keyboard('Half');
    expect(names()).toEqual(['Doing', 'Done']);
    return focused() as HTMLInputElement;
  };

  test('a name typed is kept when the editor leaves the page', async () => {
    await typing();
    const write = vi.fn();
    doc.spaceDoc.on('update', write);
    document.querySelector('affine-editor-container')!.remove();
    expect(document.querySelector('affine-menu')).toBeNull();
    expect(names()).toEqual(['Half', 'Done']);
    expect(write).toHaveBeenCalledTimes(1);
  });

  test('nothing is written once a colleague deleted the base', async () => {
    await typing();
    doc.transact(() => doc.deleteBlock(model));
    const write = vi.fn();
    doc.spaceDoc.on('update', write);
    await until(() =>
      expect(document.querySelector('affine-database')).toBeNull()
    );
    document.querySelector('affine-editor-container')!.remove();
    expect(document.querySelector('affine-menu')).toBeNull();
    expect(write).not.toHaveBeenCalled();
  });

  test('Escape gives the old name back after a trip to another window', async () => {
    const field = await typing();
    // What the browser sends the field: it stays the active element.
    field.dispatchEvent(new FocusEvent('blur'));
    field.dispatchEvent(new FocusEvent('focus'));
    await userEvent.keyboard('{Escape}');
    expect(field.value).toBe('Doing');
    expect(names()).toEqual(['Doing', 'Done']);
  });

  test('a pick is removed from its cross', async () => {
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(focused().getAttribute('aria-label')).toBe('Remove Done');
    await userEvent.keyboard('{Enter}');
    expect(picked()).toEqual([]);
    await until(() => expect(focused()).toBe(field()));
  });
});
