/**
 * « Replace » through the system file chooser, with a photo that has no MIME
 * type, answers an image (#853).
 *
 * `pickReplacement` sorts the chosen file on `file.type.startsWith('image/')`;
 * an untyped photo (Android WebView, HEIC/AVIF, extension-less files) was
 * answered as a file, so the element became an attachment card. The chooser
 * now types such a file from its bytes. The chooser is the real one here,
 * answered through its fallback `<input type="file">`: the other specs of
 * this package mock it, and would not see it hand back an untyped file.
 *
 * What it would catch: an untyped PNG answered `kind: 'file'`; a typed
 * non-image answered as anything but a file.
 */
import { ImageBlockSchemaExtension } from '@labre/affine-model';
import type { BlockStdScope } from '@labre/std';
import { TestWorkspace } from '@labre/store/test';
import { describe, expect, it, vi } from 'vitest';

import { pickReplacement } from '../asset-picker';

vi.mock('@labre/affine-components/toast', () => ({ toast: vi.fn() }));
vi.mock('@labre/affine-shared/utils', async importOriginal => ({
  ...(await importOriginal<typeof import('@labre/affine-shared/utils')>()),
  // happy-dom never decodes an image: the measured size is given here.
  readImageSize: vi.fn(async () => ({ width: 1, height: 1 })),
}));

/** A 1×1 PNG. */
const PNG_BYTES = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'
  ),
  c => c.charCodeAt(0)
);
/** Well above any test file. */
const MAX_FILE_SIZE = 1_000_000;

let seq = 0;

/** Replace with no host dialog, the chooser answered with `file`. */
async function replaceWith(file: File) {
  const workspace = new TestWorkspace({ id: `replace-untyped-${seq++}` });
  workspace.storeExtensions = [ImageBlockSchemaExtension];
  workspace.meta.initialize();
  const store = workspace.createDoc('doc').getStore();
  const std = {
    store,
    host: {},
    get: () => ({ maxFileSize: MAX_FILE_SIZE }),
    getOptional: () => null,
  } as unknown as BlockStdScope;

  const answer = pickReplacement(std, 'image');
  await vi.waitFor(() =>
    expect(document.querySelector('.affine-upload-input')).not.toBeNull()
  );
  const input = document.querySelector<HTMLInputElement>(
    '.affine-upload-input'
  )!;
  Object.defineProperty(input, 'files', { value: [file] });
  input.dispatchEvent(new Event('change'));
  return answer;
}

describe('Replace through the file chooser, with an untyped file', () => {
  it('answers an image for an untyped PNG', async () => {
    const answer = await replaceWith(new File([PNG_BYTES], 'photo'));

    expect(answer?.kind).toBe('image');
  });

  it('still answers a file for a typed non-image', async () => {
    const answer = await replaceWith(
      new File(['%PDF-1.4'], 'plan.pdf', { type: 'application/pdf' })
    );

    expect(answer).toMatchObject({
      kind: 'file',
      source: { name: 'plan.pdf', type: 'application/pdf' },
    });
  });
});
