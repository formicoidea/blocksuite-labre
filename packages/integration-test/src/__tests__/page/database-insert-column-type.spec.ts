import {
  addProperty,
  type DatabaseBlockComponent,
  databaseBlockProperties,
} from '@labre/affine/blocks/database';
import { FeatureFlagService } from '@labre/affine/shared/services';
import type { DatabaseBlockModel } from '@labre/affine-model';
import { Text } from '@labre/store';
import { userEvent } from '@vitest/browser/context';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/**
 * Guard for issue #796 on the desktop tables: a column menu's « Insert left
 * column » added a Multi-select at once, without asking the type, unlike the
 * header « + » since #792. It now opens the shared type picker
 * (`popNewPropertyMenu`) and adds the picked type beside its column. The
 * unit spec covers the phone sheet; this one drives the real classic table
 * header (`affine-database-header-column`) and the virtual one
 * (`virtual-database-header-column`, behind `enable_table_virtual_scroll`).
 *
 * What it would have caught:
 * - a column written when the entry is clicked, before any type is picked;
 * - Escape on the picker leaving a stray column;
 * - the picked type added at the end of the table instead of just left of
 *   the column whose menu was opened.
 */

/** A menu opens on a timer, then its Lit updates run over a few frames. */
const SETTLE_MS = 100;
const SETTLE_FRAMES = 4;
const COLUMN_WIDTH = 180;

const nextFrame = () =>
  new Promise<unknown>(resolve => requestAnimationFrame(resolve));

const settle = async () => {
  await wait(SETTLE_MS);
  await Array.from({ length: SETTLE_FRAMES }).reduce<Promise<unknown>>(
    async chain => {
      await chain;
      return nextFrame();
    },
    Promise.resolve()
  );
};

const menuButton = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('affine-menu-button')].find(
    button => button.textContent?.includes(name)
  );

const closeMenus = () =>
  document
    .querySelectorAll('body > [data-range-sync-exclude]')
    .forEach(layer => layer.remove());

describe.each([
  ['classic', 'affine-database-header-column', false],
  ['virtual', 'virtual-database-header-column', true],
] as const)(
  'Insert left column on the %s table header (#796)',
  (_variant, headerTag, virtual) => {
    let model!: DatabaseBlockModel;
    let status!: string;
    let cleanup: (() => void) | undefined;

    const block = () =>
      document.querySelector<DatabaseBlockComponent>(
        `affine-database[data-block-id="${model.id}"]`
      )!;

    /** The table's column ids, in the order its header draws them. */
    const headerOrder = () =>
      [...block().querySelectorAll<HTMLElement>(headerTag)].map(
        column => column.dataset.columnId
      );

    const openInsertLeft = async () => {
      block()
        .querySelector<HTMLElement>(
          `${headerTag}[data-column-id="${status}"] .affine-database-column-content`
        )!
        .click();
      await settle();
      menuButton('Insert left column')!.click();
      await settle();
    };

    beforeEach(async () => {
      cleanup = await setupEditor('page');
      const doc = window.doc;
      doc
        .get(FeatureFlagService)
        .setFlag('enable_table_virtual_scroll', virtual);
      const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
      const databaseId = doc.addBlock(
        'affine:database',
        { columns: [], title: new Text('Plan') },
        noteId
      );
      model = doc.getModelById(databaseId) as DatabaseBlockModel;
      addProperty(
        model,
        'end',
        databaseBlockProperties.richTextColumnConfig.create('Notes')
      );
      status = addProperty(
        model,
        'end',
        databaseBlockProperties.selectColumnConfig.create('Status', {
          options: [],
        })
      );
      doc.addBlock('affine:paragraph', { text: new Text('Alpha') }, databaseId);
      doc.updateBlock(model, {
        views: [
          {
            id: 'table-1',
            name: 'Table',
            mode: 'table',
            columns: model.props.columns.map(c => ({
              id: c.id,
              hide: false,
              width: COLUMN_WIDTH,
            })),
            filter: { type: 'group', op: 'and', conditions: [] },
          },
        ],
      } as never);
      await settle();
    });

    afterEach(() => {
      closeMenus();
      cleanup?.();
      cleanup = undefined;
    });

    test('asks the type, then adds it just left of the column', async () => {
      expect(block().querySelector(headerTag)).not.toBeNull();
      const before = model.props.columns.length;

      await openInsertLeft();
      // Nothing written yet; the type picker is open.
      expect(model.props.columns).toHaveLength(before);
      expect(menuButton('Number')).toBeDefined();

      menuButton('Number')!.click();
      await settle();
      expect(model.props.columns).toHaveLength(before + 1);
      const added = model.props.columns.find(
        column => column.type === 'number'
      );
      expect(added).toBeDefined();
      const order = headerOrder();
      expect(order.indexOf(added!.id)).toBe(order.indexOf(status) - 1);
    });

    test('Escape on the type picker creates nothing', async () => {
      const before = model.props.columns.length;
      await openInsertLeft();
      expect(menuButton('Number')).toBeDefined();
      await userEvent.keyboard('{Escape}');
      await settle();
      expect(menuButton('Number')).toBeUndefined();
      expect(model.props.columns).toHaveLength(before);
    });
  }
);
