/**
 * Images uploaded while the document turns read-only are not written, and a
 * read-only document uploads nothing (#906).
 *
 * `addImages`, `addImageBlocks` and `addSiblingImageBlocks` upload and measure
 * every file before they write. A host that locked the page meanwhile made the
 * store refuse the write by throwing, so the gesture rejected: a logged error,
 * an unhandled rejection from the canvas's menus, and their image button left
 * disabled. Started on a document already read-only (the lock came during the
 * file dialog), they still sent the file to the host for nothing.
 *
 * The sibling of `closed-mid-upload.unit.spec.ts` (`store.disposed`).
 */
import { SurfaceBlockSchemaExtension } from '@labre/affine-block-surface';
import { toast } from '@labre/affine-components/toast';
import {
  ImageBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  FILE_READONLY_MEANWHILE,
  FileSizeLimitProvider,
} from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import type { Store } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { addImageBlocks, addImages, addSiblingImageBlocks } from '../utils.js';

const gate = vi.hoisted(() => ({
  /** What the measure answers at once, when a test does not hold it. */
  size: null as null | { width: number; height: number },
  measure: null as null | ((size: { width: number; height: number }) => void),
}));

vi.mock('@labre/affine-shared/utils', async original => ({
  ...(await original<typeof import('@labre/affine-shared/utils')>()),
  readImageSize: () =>
    gate.size ??
    new Promise(resolve => {
      gate.measure = resolve;
    }),
}));

vi.mock('@labre/affine-components/toast', () => ({ toast: vi.fn() }));

/** What the person was told, in order. */
const said = () => vi.mocked(toast).mock.calls.map(([, message]) => message);
const [, READONLY_MESSAGE] = FILE_READONLY_MEANWHILE;

/** What the stubbed measure answers. */
const SIZE = { width: 10, height: 10 };
const BYTES = 4;
/** Well above any test file. */
const MAX_FILE_SIZE = 1_000_000;

afterEach(() => {
  gate.size = null;
  gate.measure = null;
  vi.mocked(toast).mockClear();
});

function openStore() {
  const workspace = new TestWorkspace({
    id: 'readonly-mid-upload',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  workspace.meta.initialize();
  const store = workspace.createDoc('doc').getStore({
    extensions: [
      RootBlockSchemaExtension,
      SurfaceBlockSchemaExtension,
      NoteBlockSchemaExtension,
      ParagraphBlockSchemaExtension,
      ImageBlockSchemaExtension,
    ],
  });
  let surfaceId = '';
  let noteId = '';
  let paragraphId = '';
  store.load(() => {
    const root = store.addBlock('affine:page', {});
    surfaceId = store.addBlock('affine:surface', {}, root);
    noteId = store.addBlock('affine:note', {}, root);
    paragraphId = store.addBlock('affine:paragraph', {}, noteId);
  });
  const gfx = {
    viewport: { center: { x: 0, y: 0 } },
    layer: { generateIndex: () => 'a0' },
    surface: store.getModelById(surfaceId),
    selection: { set: vi.fn() },
  };
  const std = {
    store,
    get: (id: unknown) => {
      if (id === FileSizeLimitProvider) return { maxFileSize: MAX_FILE_SIZE };
      if (id === GfxControllerIdentifier) return gfx;
      throw new Error('unexpected service');
    },
    getOptional: () => null,
  } as unknown as BlockStdScope;
  const set = vi.spyOn(store.blobSync, 'set');
  return { workspace, store, std, noteId, paragraphId, set };
}

const picture = () =>
  new File([new Uint8Array(BYTES)], 'a.png', { type: 'image/png' });

type Opened = ReturnType<typeof openStore>;
const GESTURES: [string, (o: Opened) => Promise<string[]>][] = [
  ['addImages', ({ std }) => addImages(std, [picture()], {})],
  [
    'addImageBlocks',
    ({ std, noteId }) => addImageBlocks(std, [picture()], noteId),
  ],
  [
    'addSiblingImageBlocks',
    ({ std, store, paragraphId }) =>
      addSiblingImageBlocks(std, [picture()], store.getModelById(paragraphId)!),
  ],
];

const images = (store: Store) => store.getBlocksByFlavour('affine:image');

describe('images added to a document turned read-only (#906)', () => {
  test.each(GESTURES)(
    '%s: locked during the upload, writes nothing and resolves to no block',
    async (_, gesture) => {
      const opened = openStore();
      const { workspace, store } = opened;
      try {
        const pending = gesture(opened);
        await vi.waitFor(() => expect(gate.measure).not.toBeNull());
        store.readonly = true;
        gate.measure!(SIZE);

        await expect(pending).resolves.toEqual([]);
        expect(images(store)).toHaveLength(0);
        expect(said()).toEqual([READONLY_MESSAGE]);
      } finally {
        workspace.dispose();
      }
    }
  );

  test.each(GESTURES)(
    '%s: read-only from the start, uploads nothing',
    async (_, gesture) => {
      const opened = openStore();
      const { workspace, store, set } = opened;
      try {
        store.readonly = true;
        gate.size = SIZE;
        const [outcome] = await Promise.allSettled([gesture(opened)]);

        expect(outcome).toEqual({ status: 'fulfilled', value: [] });
        expect(set).not.toHaveBeenCalled();
      } finally {
        workspace.dispose();
      }
    }
  );

  test.each(GESTURES)('%s: still writable, one image', async (_, gesture) => {
    const opened = openStore();
    const { workspace, store } = opened;
    try {
      const pending = gesture(opened);
      await vi.waitFor(() => expect(gate.measure).not.toBeNull());
      gate.measure!(SIZE);

      expect(await pending).toHaveLength(1);
      expect(images(store)).toHaveLength(1);
      expect(said()).toEqual([]);
    } finally {
      workspace.dispose();
    }
  });
});
