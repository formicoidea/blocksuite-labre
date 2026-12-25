/**
 * Files uploaded while the document turns read-only are not written, and a
 * read-only document uploads nothing (#906): `addAttachments` and
 * `addSiblingAttachmentBlocks`, whose write the store refused by throwing.
 *
 * The attachment twin of the image package's `readonly-mid-upload` spec.
 */
import { SurfaceBlockSchemaExtension } from '@labre/affine-block-surface';
import { toast } from '@labre/affine-components/toast';
import {
  AttachmentBlockSchemaExtension,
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
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { addAttachments, addSiblingAttachmentBlocks } from '../utils.js';

vi.mock('@labre/affine-components/toast', () => ({ toast: vi.fn() }));

afterEach(() => {
  vi.mocked(toast).mockClear();
});

/** What the person was told, in order. */
const said = () => vi.mocked(toast).mock.calls.map(([, message]) => message);
const [, READONLY_MESSAGE] = FILE_READONLY_MEANWHILE;

const BYTES = 4;
/** Well above any test file. */
const MAX_FILE_SIZE = 1_000_000;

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
      AttachmentBlockSchemaExtension,
    ],
  });
  let surfaceId = '';
  let paragraphId = '';
  store.load(() => {
    const root = store.addBlock('affine:page', {});
    surfaceId = store.addBlock('affine:surface', {}, root);
    const note = store.addBlock('affine:note', {}, root);
    paragraphId = store.addBlock('affine:paragraph', {}, note);
  });
  const gfx = {
    viewport: { center: { x: 0, y: 0 } },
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
  let release = () => {};
  const uploading = new Promise<void>(resolve => {
    release = resolve;
  });
  const set = vi.spyOn(store.blobSync, 'set').mockImplementation(async () => {
    await uploading;
    return 'blob';
  });
  return { workspace, store, std, paragraphId, set, release };
}

const file = () =>
  new File([new Uint8Array(BYTES)], 'a.pdf', { type: 'application/pdf' });

type Opened = ReturnType<typeof openStore>;
const GESTURES: [string, (o: Opened) => Promise<string[]>][] = [
  ['addAttachments', ({ std }) => addAttachments(std, [file()])],
  [
    'addSiblingAttachmentBlocks',
    ({ std, store, paragraphId }) =>
      addSiblingAttachmentBlocks(
        std,
        [file()],
        store.getModelById(paragraphId)!
      ),
  ],
];

const count = ({ store }: Opened) =>
  store.getBlocksByFlavour('affine:attachment').length;

describe('files added to a document turned read-only (#906)', () => {
  test.each(GESTURES)(
    '%s: locked during the upload, writes nothing and resolves to no block',
    async (_, gesture) => {
      const opened = openStore();
      try {
        const pending = gesture(opened);
        await vi.waitFor(() => expect(opened.set).toHaveBeenCalled());
        opened.store.readonly = true;
        opened.release();

        await expect(pending).resolves.toEqual([]);
        expect(count(opened)).toBe(0);
        expect(said()).toEqual([READONLY_MESSAGE]);
      } finally {
        opened.workspace.dispose();
      }
    }
  );

  test.each(GESTURES)(
    '%s: read-only from the start, uploads nothing',
    async (_, gesture) => {
      const opened = openStore();
      try {
        opened.store.readonly = true;
        opened.release();

        const [outcome] = await Promise.allSettled([gesture(opened)]);

        expect(outcome).toEqual({ status: 'fulfilled', value: [] });
        expect(opened.set).not.toHaveBeenCalled();
      } finally {
        opened.workspace.dispose();
      }
    }
  );

  test.each(GESTURES)('%s: still writable, one card', async (_, gesture) => {
    const opened = openStore();
    try {
      opened.release();
      expect(await gesture(opened)).toHaveLength(1);
      expect(count(opened)).toBe(1);
      expect(said()).toEqual([]);
    } finally {
      opened.workspace.dispose();
    }
  });
});
