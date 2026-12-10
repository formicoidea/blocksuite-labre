/**
 * Picked images with no MIME type are inserted, not silently dropped (#842,
 * port of toeverything/AFFiNE#16069).
 *
 * Some file pickers hand out a `File` with `type: ""` (`showOpenFilePicker()`
 * in the Android WebView, some HEIC/AVIF or extension-less files).
 * `addImageBlocks`, `addSiblingImageBlocks` and `addImages` filtered on
 * `file.type.startsWith('image/')`, so such a photo inserted nothing, with no
 * error and no toast. They now go through `normalizeImageFiles`, which sniffs
 * an untyped file's first bytes.
 *
 * What it would have caught:
 * - an untyped PNG dropped instead of re-wrapped as `image/png` with its name
 *   and `lastModified`;
 * - an untyped non-image, or a typed non-image, let through;
 * - one unreadable file failing the whole batch;
 * - the order of the picked files lost;
 * - `addImageBlocks` writing no block for an untyped picked photo.
 */
import {
  ImageBlockSchemaExtension,
  NoteBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { normalizeImageFiles } from '../image-files.js';
import { addImageBlocks } from '../utils.js';

vi.mock('@labre/affine-shared/utils', async original => ({
  ...(await original<typeof import('@labre/affine-shared/utils')>()),
  readImageSize: () => Promise.resolve({ width: 1, height: 1 }),
}));

/** A picked file's date, kept through the re-wrap. */
const LAST_MODIFIED = 1234;
/** Well above any test file. */
const MAX_FILE_SIZE = 1_000_000;

/** A 1×1 PNG. */
const PNG_BYTES = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'
  ),
  c => c.charCodeAt(0)
);

function untyped(parts: BlobPart[], name: string, options?: FilePropertyBag) {
  const file = new File(parts, name, options);
  expect(file.type).toBe('');
  return file;
}

function unreadable(name: string) {
  const file = untyped([PNG_BYTES], name);
  file.slice = () =>
    ({
      arrayBuffer: () =>
        Promise.reject(new DOMException('gone', 'NotReadableError')),
    }) as Blob;
  return file;
}

async function describeFiles(files: File[]) {
  return Promise.all(
    files.map(async file => ({
      name: file.name,
      type: file.type,
      bytes: new Uint8Array(await file.arrayBuffer()),
    }))
  );
}

describe('normalizeImageFiles', () => {
  // The first sniff imports `file-type` cold; warm it here so that cost
  // stays out of the package's 1s per-test timeout under a parallel run.
  beforeAll(async () => {
    await import('file-type');
  });

  test('keeps files typed as images and drops other types', async () => {
    const result = await normalizeImageFiles([
      new File([PNG_BYTES], 'a.png', { type: 'image/png' }),
      new File(['hello'], 'a.txt', { type: 'text/plain' }),
    ]);

    expect(await describeFiles(result)).toEqual([
      { name: 'a.png', type: 'image/png', bytes: PNG_BYTES },
    ]);
  });

  test('types an untyped image from its content, name and date kept', async () => {
    const result = await normalizeImageFiles([
      untyped([PNG_BYTES], '22.png', { lastModified: LAST_MODIFIED }),
    ]);

    expect(await describeFiles(result)).toEqual([
      { name: '22.png', type: 'image/png', bytes: PNG_BYTES },
    ]);
    expect(result[0]!.lastModified).toBe(LAST_MODIFIED);
  });

  test('drops an untyped file whose content is not an image', async () => {
    expect(
      await normalizeImageFiles([untyped(['plain text'], 'notes')])
    ).toEqual([]);
  });

  test('drops an unreadable untyped file and keeps the rest', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const result = await normalizeImageFiles([
        unreadable('gone.png'),
        new File([PNG_BYTES], 'a.png', { type: 'image/png' }),
      ]);

      expect(await describeFiles(result)).toEqual([
        { name: 'a.png', type: 'image/png', bytes: PNG_BYTES },
      ]);
      expect(error).toHaveBeenCalledOnce();
    } finally {
      error.mockRestore();
    }
  });

  test('keeps the order of the files', async () => {
    const result = await normalizeImageFiles([
      untyped([PNG_BYTES], 'first.png'),
      new File([PNG_BYTES], 'second.png', { type: 'image/png' }),
    ]);

    expect(result.map(file => [file.name, file.type])).toEqual([
      ['first.png', 'image/png'],
      ['second.png', 'image/png'],
    ]);
  });
});

describe('addImageBlocks with an untyped picked photo', () => {
  test('writes the image block', async () => {
    const workspace = new TestWorkspace({
      id: 'untyped-image-files',
      idGenerator: createAutoIncrementIdGenerator(),
    });
    try {
      workspace.meta.initialize();
      const store = workspace.createDoc('doc').getStore({
        extensions: [
          RootBlockSchemaExtension,
          NoteBlockSchemaExtension,
          ImageBlockSchemaExtension,
        ],
      });
      let noteId = '';
      store.load(() => {
        const root = store.addBlock('affine:page', {});
        noteId = store.addBlock('affine:note', {}, root);
      });
      const std = {
        store,
        get: () => ({ maxFileSize: MAX_FILE_SIZE }),
        getOptional: () => null,
      } as never;

      const ids = await addImageBlocks(
        std,
        [untyped([PNG_BYTES], 'photo')],
        noteId
      );

      expect(ids).toHaveLength(1);
      expect(store.getBlock(ids[0]!)?.flavour).toBe('affine:image');
    } finally {
      workspace.dispose();
    }
  });
});
