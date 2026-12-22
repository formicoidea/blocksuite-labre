/**
 * A progress cell writes what its reader changed, and nothing else. It kept
 * the value of its last edit, so opening the cell again and leaving it wrote
 * that value over the one a colleague had set meanwhile; and a cell opened
 * then left untouched wrote its value back, which could win over a change
 * still on its way. Two copies of one document, exchanged as a provider does.
 */
import { effects as dataViewEffects } from '@labre/affine-database-engine/effects';
import {
  type DatabaseBlockModel,
  DatabaseBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import { FeatureFlagService } from '@labre/affine-shared/services';
import { type Store, Text } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { applyUpdate, encodeStateAsUpdate } from 'yjs';

import { DatabaseBlockDataSource } from '../data-source.js';
import { databaseBlockProperties } from '../properties/index.js';
import { addProperty, getCell, updateCell } from '../utils/block-utils.js';

type ProgressCell = HTMLElement & {
  cell: unknown;
  isEditing$: ReturnType<typeof signal<boolean>>;
  beforeExitEditingMode(): void;
  updateComplete: Promise<boolean>;
};

const extensions = [
  RootBlockSchemaExtension,
  NoteBlockSchemaExtension,
  DatabaseBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  FeatureFlagService,
];
const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

beforeAll(() => {
  if (!customElements.get('affine-data-view-renderer')) dataViewEffects();
});
afterEach(() => document.body.replaceChildren());

async function setup(value?: number) {
  const open = () =>
    new TestWorkspace({
      id: 'progress',
      idGenerator: createAutoIncrementIdGenerator(),
    });
  const workspace = open();
  workspace.meta.initialize();
  const doc = workspace.createDoc('doc');
  doc.load();
  const mine = doc.getStore({ extensions });
  const page = mine.addBlock('affine:page', { title: new Text('Page') });
  const note = mine.addBlock('affine:note', {}, page);
  const id = mine.addBlock('affine:database', {}, note);
  const row = mine.addBlock('affine:paragraph', {}, id);
  const modelIn = (store: Store) => store.getModelById<DatabaseBlockModel>(id)!;
  const columnId = addProperty(
    modelIn(mine),
    'end',
    databaseBlockProperties.progressColumnConfig.create('Progress')
  );
  updateCell(modelIn(mine), row, { columnId, value });

  const peer = open();
  applyUpdate(peer.doc, encodeStateAsUpdate(workspace.doc));
  const peerDoc = peer.getDoc('doc')!;
  applyUpdate(peerDoc.spaceDoc, encodeStateAsUpdate(doc.spaceDoc), 'remote');
  peerDoc.load();
  const theirs = peerDoc.getStore({ extensions });

  const manager = new DatabaseBlockDataSource(modelIn(mine)).viewManager;
  const view = manager.viewGet(manager.viewAdd('table'))!;
  const element = document.createElement(
    'affine-database-progress-cell'
  ) as ProgressCell;
  element.cell = view.cellGetOrCreate(row, columnId);
  element.isEditing$ = signal(false);
  document.body.append(element);
  await element.updateComplete;

  return {
    element,
    /** Opens the cell, presses the keys, leaves it, as a view does. */
    edit: async (...keys: string[]) => {
      element.isEditing$.value = true;
      await element.updateComplete;
      for (const key of keys) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key }));
      }
      element.beforeExitEditingMode();
      element.isEditing$.value = false;
      await frame();
    },
    colleagueSets: (next: number) =>
      updateCell(modelIn(theirs), row, { columnId, value: next }),
    sync: () => {
      applyUpdate(
        doc.spaceDoc,
        encodeStateAsUpdate(peerDoc.spaceDoc),
        'remote'
      );
      applyUpdate(
        peerDoc.spaceDoc,
        encodeStateAsUpdate(doc.spaceDoc),
        'remote'
      );
    },
    values: () =>
      [mine, theirs].map(
        store => getCell(modelIn(store), row, columnId)?.value
      ),
    updates: () => {
      let count = 0;
      doc.spaceDoc.on('update', () => count++);
      return () => count;
    },
  };
}

test('opening the cell again keeps what a colleague set since', async () => {
  const { edit, colleagueSets, sync, values } = await setup(40);
  await edit('ArrowUp');
  sync();
  expect(values()).toEqual([41, 41]);

  colleagueSets(80);
  sync();
  await edit();
  sync();
  expect(values()).toEqual([80, 80]);

  await edit('ArrowUp');
  sync();
  expect(values()).toEqual([81, 81]);
});

test('a drag that outlives its edit leaves nothing for the next one', async () => {
  const { edit, element, updates, values } = await setup(40);
  element.isEditing$.value = true;
  await element.updateComplete;
  const track = element.querySelector('[data-testid="progress-background"]')!;
  const { left, width } = track.getBoundingClientRect();
  expect(width).toBeGreaterThan(0);
  const at = (type: string, ratio: number) =>
    new PointerEvent(type, { bubbles: true, clientX: left + width * ratio });
  track.dispatchEvent(at('pointerdown', 0.4));
  await edit();
  const written = updates();
  window.dispatchEvent(at('pointermove', 0.9));
  window.dispatchEvent(at('pointerup', 0.9));
  await edit();
  expect(written()).toBe(0);
  expect(values()).toEqual([40, 40]);
});

test.each([40, undefined])(
  'a cell of %s left untouched writes nothing',
  async value => {
    const { edit, updates, values } = await setup(value);
    const written = updates();
    await edit();
    expect(written()).toBe(0);
    expect(values()).toEqual([value, value]);
  }
);
