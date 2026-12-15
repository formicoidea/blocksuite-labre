/**
 * A photo pasted on the canvas with no MIME type becomes an image (#853).
 *
 * Some sources hand out files with `type: ""` (Android WebView, HEIC/AVIF,
 * extension-less files). The canvas paste sorts the clipboard's files on
 * `file.type.startsWith('image/')` and, when any file is not an image, pastes
 * them all as attachments: an untyped photo became an attachment card. The
 * paste now types such a file from its bytes before it sorts.
 *
 * What it would catch: an untyped PNG pasted as an attachment; a typed
 * non-image no longer pasted as an attachment.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import type { BlockStdScope } from '@labre/std';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/** A 1×1 PNG. */
const PNG_BYTES = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'
  ),
  c => c.charCodeAt(0)
);

describe('pasting a file with no MIME type on the canvas', () => {
  let std!: BlockStdScope;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    const edgelessRoot: EdgelessRootBlockComponent = getDocRootBlock(
      window.doc,
      window.editor,
      'edgeless'
    );
    std = edgelessRoot.std;
    std.event.active = true;
    return cleanup;
  });

  const flavours = () =>
    std.store
      .getAllModels()
      .map(model => model.flavour)
      .filter(f => f === 'affine:image' || f === 'affine:attachment');

  function paste(file: File) {
    const clipboardData = new DataTransfer();
    clipboardData.items.add(file);
    document.dispatchEvent(
      new ClipboardEvent('paste', {
        clipboardData,
        bubbles: true,
        cancelable: true,
      })
    );
  }

  test('an untyped PNG pastes as an image', async () => {
    const file = new File([PNG_BYTES], 'photo');
    expect(file.type).toBe('');

    paste(file);

    // The paste reads the file's bytes, then uploads and measures the image.
    await vi.waitFor(() => expect(flavours()).toEqual(['affine:image']), {
      timeout: 3000,
    });
  });

  test('a typed non-image still pastes as an attachment', async () => {
    paste(new File(['notes'], 'notes.txt', { type: 'text/plain' }));

    await vi.waitFor(() => expect(flavours()).toEqual(['affine:attachment']), {
      timeout: 3000,
    });
  });
});
