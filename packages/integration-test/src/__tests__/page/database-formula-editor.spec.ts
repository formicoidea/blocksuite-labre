/**
 * On a short window the column menu used to take the expression offscreen
 * with it. Filtering the functions then moved the whole editor to the other
 * side of the table. Exercise the real popup and the editor's key handling.
 */
import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { Text } from '@labre/store';
import { page, userEvent } from 'vitest/browser';
import { assert, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

const SHORT_HEIGHT = 520;
const FULL_HEIGHT = 768;
const HEADER_GAP = 12;
const SELECT_ALL = '{Control>}a{/Control}';

test.each([SHORT_HEIGHT, FULL_HEIGHT])(
  'edit and save a formula beside its column without jumping in a %ipx window',
  async height => {
    const { innerWidth, innerHeight } = window;
    const cleanup = await setupEditor('page');
    const note = doc.addBlock('affine:note', {}, doc.root!.id);
    const base = doc.addBlock(
      'affine:database',
      { title: new Text('Stock') },
      note
    );
    const source = new DatabaseBlockDataSource(
      doc.getModelById(base) as DatabaseBlockModel
    );
    try {
      await page.viewport(innerWidth, height);
      source.viewManager.viewAdd('table');
      const column = source.propertyAdd('end', {
        type: 'formula',
        name: 'Value',
      });
      assert(column);
      source.propertyDataSet(column, {
        definition: { version: 1, expression: '36', dependencies: [] },
      });
      const row = source.rowAdd('end');
      const header = await vi.waitFor(() => {
        const element = document.querySelector<HTMLElement>(
          `[data-column-id="${column}"] .affine-database-column-content`
        );
        assert(element);
        return element;
      });
      await userEvent.click(header);
      await page.getByTestId('dv-formula-edit').click();
      const input = page.getByTestId('formula-editor-input');
      await expect.element(input).toHaveValue('36');
      const popup = input.element().closest('affine-database-formula-editor');
      assert(popup);
      await wait();
      const anchor = header.getBoundingClientRect();
      const start = popup.getBoundingClientRect();
      await expect.element(input).toHaveFocus();
      expect(start.left).toBeGreaterThanOrEqual(0);
      expect(start.top).toBeGreaterThanOrEqual(0);
      expect(start.bottom).toBeLessThanOrEqual(window.innerHeight);
      expect(start.right).toBeLessThanOrEqual(window.innerWidth);
      expect(start.left).toBeLessThan(anchor.right);
      expect(start.right).toBeGreaterThan(anchor.left);
      expect(start.top).toBeLessThanOrEqual(anchor.bottom + HEADER_GAP);
      expect(start.bottom).toBeGreaterThanOrEqual(anchor.top - HEADER_GAP);
      if (height === FULL_HEIGHT) {
        // Enough room below the column: the editor cannot cover its name.
        expect(start.top).toBeGreaterThanOrEqual(anchor.bottom);
      }
      const staysPut = async () => {
        await wait();
        const box = popup.getBoundingClientRect();
        expect(box.toJSON()).toEqual(start.toJSON());
      };

      const firstFunction = page.getByTestId('formula-editor-function').first();
      await expect.element(firstFunction).toBeVisible();
      await page.getByTestId('formula-editor-search').click();
      await userEvent.keyboard('zzz');
      await expect.element(firstFunction).not.toBeInTheDocument();
      await staysPut();
      await page.getByTestId('formula-editor-search-clear').click();
      await expect.element(firstFunction).toBeVisible();
      await expect
        .element(page.getByTestId('formula-editor-search'))
        .toHaveFocus();
      await staysPut();

      // The row field lists its rows under it, as wide as it and inside
      // the window, over the editor: Escape closes the list alone, and the
      // editor stays where it was.
      await page.getByTestId('formula-editor-row').click();
      const rowOption = page.getByTestId('formula-editor-row-option').first();
      await expect.element(rowOption).toBeVisible();
      await wait();
      const field = page
        .getByTestId('formula-editor-row')
        .element()
        .closest('.formula-editor-row-field');
      const list = page.getByTestId('formula-editor-row-list').element();
      assert(field);
      const fieldBox = field.getBoundingClientRect();
      const listBox = list.getBoundingClientRect();
      expect(listBox.width).toBeCloseTo(fieldBox.width, 0);
      expect(listBox.left).toBeCloseTo(fieldBox.left, 0);
      expect(listBox.top).toBeGreaterThanOrEqual(0);
      expect(listBox.bottom).toBeLessThanOrEqual(window.innerHeight);
      await userEvent.keyboard('{Escape}');
      await expect.element(rowOption).not.toBeInTheDocument();
      await expect.element(input).toBeInTheDocument();
      await staysPut();

      await input.click();
      await userEvent.keyboard(SELECT_ALL + '6+');
      await expect
        .element(page.getByTestId('formula-editor-save'))
        .toBeDisabled();
      await staysPut();
      await userEvent.keyboard('7');
      await expect.element(input).toHaveValue('6+7');
      await staysPut();
      await userEvent.keyboard('{Control>}{Enter}{/Control}');
      await expect.element(input).not.toBeInTheDocument();
      expect(source.cellValueGet(row, column)).toMatchObject({
        status: 'ready',
        value: 13,
      });
    } finally {
      if (
        document.querySelector('affine-database-formula-editor, affine-menu')
      ) {
        await userEvent.keyboard('{Escape}');
      }
      source.dispose();
      cleanup();
      await page.viewport(innerWidth, innerHeight);
    }
  }
);
