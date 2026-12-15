/**
 * #853: some sources hand out a photo with `type: ""` (Android WebView,
 * HEIC/AVIF, extension-less files), and every intake routes on
 * `file.type.startsWith('image/')`: such a photo became an attachment.
 * `typeUntypedImages` types it from its bytes where files enter the editor.
 *
 * What it would catch: an untyped PNG answered untyped; a typed file retyped;
 * an untyped file that is not an image given a type; the name or the date
 * lost on the way.
 */
import { describe, expect, it } from 'vitest';

import { typeUntypedImages } from '../../utils/file/untyped-images.js';

/** A 1×1 PNG. */
const PNG_BYTES = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'
  ),
  c => c.charCodeAt(0)
);
const LAST_MODIFIED = 1234;

describe('typeUntypedImages', () => {
  it('types an untyped image from its bytes, name and date kept', async () => {
    const [file] = await typeUntypedImages([
      new File([PNG_BYTES], 'photo', { lastModified: LAST_MODIFIED }),
    ]);

    expect(file?.type).toBe('image/png');
    expect(file?.name).toBe('photo');
    expect(file?.lastModified).toBe(LAST_MODIFIED);
  });

  it('never retypes a typed file, and leaves an untyped non-image alone', async () => {
    const typed = new File([PNG_BYTES], 'a.txt', { type: 'text/plain' });
    const text = new File(['plain text'], 'notes');

    const files = await typeUntypedImages([typed, text]);

    expect(files.map(f => [f.name, f.type])).toEqual([
      ['a.txt', 'text/plain'],
      ['notes', ''],
    ]);
    expect(files[0]).toBe(typed);
  });
});
