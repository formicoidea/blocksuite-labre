import { describe, expect, it } from 'vitest';

import {
  type FilePickerSpec,
  openFilesWith,
  openSingleFileWithSpec,
} from '../../utils/file/filesys.js';

/**
 * The FALLBACK file picker — the branch every browser without the File System
 * Access API takes, which is Firefox and Safari.
 *
 * `showOpenFilePicker` is absent from this environment, so calling
 * `openFilesWith` here lands on the `<input type="file">` path by itself, with
 * nothing stubbed. The promise it returns only settles on a user gesture, so
 * the input is inspected while it is still mounted and then cancelled.
 *
 * What is pinned is the `accept` filter, because a filter that names only MIME
 * types silently greys out every extension the OS has no type registered for —
 * `.bpmn`, `.mm`, `.opml` — and the file simply cannot be chosen. There is no
 * error to see: the dialog just refuses to let you click.
 */

/** The mounted picker's `accept`, and the cancel that lets the promise settle. */
function acceptOf(open: () => Promise<unknown>): string {
  const pending = open();
  const input = document.querySelector<HTMLInputElement>(
    '.affine-upload-input'
  );
  const accept = input?.accept ?? '';
  // `cancel` settles the promise and removes the element, so the next call
  // reads its own input (held by the cancel spec at the end of this file).
  input?.dispatchEvent(new Event('cancel'));
  void pending;
  return accept;
}

const acceptFor = (type: Parameters<typeof openFilesWith>[0]) =>
  acceptOf(() => openFilesWith(type, false));

const acceptForSpec = (spec: FilePickerSpec) =>
  acceptOf(() => openSingleFileWithSpec(spec));

describe('the fallback file picker filter', () => {
  it('offers both the MIME type and the extensions of a declared format', () => {
    // The filter an INTERCHANGE format builds, which is the only way a `.bpmn`
    // file is offered now: the table's `'Bpmn'` row is gone, because a format's
    // own `extensions` and `mime` are the one statement of what its files are
    // called (`docs/adr/0012`).
    //
    // Asserted on the MOUNTED input rather than on the argument, because the
    // failure this file exists to catch is a spec that reaches the picker and
    // is then dropped: a dialog with no filter at all looks fine in a
    // screenshot and greys out nothing, and every `.bpmn` on the disk stays
    // unpickable for the opposite reason. `expect(open).toHaveBeenCalledWith`
    // somewhere else cannot see that.
    const accept = acceptForSpec({
      description: 'BPMN',
      accept: { 'application/xml': ['.bpmn', '.xml'] },
    });
    expect(accept.split(',')).toEqual(['application/xml', '.bpmn', '.xml']);
  });

  it('names the extensions of every type that has some', () => {
    // The pre-existing hole this closes, and why it is not only BPMN's: a mind
    // map has no registered MIME type either, so `text/xml` alone made `.mm`
    // and `.opml` unpickable in exactly the same way.
    expect(acceptFor('MindMap').split(',')).toEqual([
      'text/xml',
      '.mm',
      '.opml',
      '.xml',
    ]);
    // …and the wildcard types still lead with the wildcard, which is what
    // actually does the work for an image or a video.
    expect(acceptFor('Images').startsWith('image/*,')).toBe(true);
  });

  it('filters nothing when the caller asked for anything', () => {
    expect(acceptFor('Any')).toBe('');
  });
});

describe('cancelling the fallback file picker', () => {
  /**
   * Only the `change` listener used to remove the hidden input: a dismissed
   * dialog resolved the promise and left its `<input type="file">` in the
   * body, one more per cancel for the life of the page. This spec would have
   * caught that leak — the input is still mounted after `cancel`.
   */
  it('removes the input and answers "nothing chosen"', async () => {
    const pending = openFilesWith('Images', true);
    const input = document.querySelector<HTMLInputElement>(
      '.affine-upload-input'
    );
    expect(input?.isConnected).toBe(true);

    input?.dispatchEvent(new Event('cancel'));

    await expect(pending).resolves.toBeNull();
    expect(input?.isConnected).toBe(false);
    expect(document.querySelectorAll('.affine-upload-input')).toHaveLength(0);
  });
});

describe('a file the chooser hands out with no MIME type', () => {
  /**
   * Some pickers answer `type: ""` for a photo (Android WebView, HEIC/AVIF,
   * extension-less files), and every caller of the chooser — the image
   * button, the basket, Replace — routes on `file.type.startsWith('image/')`:
   * such a photo became an attachment (#853). The chooser now types it from
   * its bytes, once, for all of them.
   *
   * What it would catch: an untyped PNG answered untyped; a typed file
   * retyped; an untyped file that is not an image given a type.
   */
  const PNG_BYTES = Uint8Array.from(
    atob(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'
    ),
    c => c.charCodeAt(0)
  );
  const LAST_MODIFIED = 1234;

  /** Answers the mounted fallback input with `files`, as a user would. */
  async function choose(files: File[]) {
    const pending = openFilesWith('Any', true);
    const input = document.querySelector<HTMLInputElement>(
      '.affine-upload-input'
    );
    Object.defineProperty(input, 'files', { value: files });
    input?.dispatchEvent(new Event('change'));
    return pending;
  }

  it('types an untyped image from its bytes, name and date kept', async () => {
    const [file] = (await choose([
      new File([PNG_BYTES], 'photo', { lastModified: LAST_MODIFIED }),
    ]))!;

    expect(file?.type).toBe('image/png');
    expect(file?.name).toBe('photo');
    expect(file?.lastModified).toBe(LAST_MODIFIED);
  });

  it('never retypes a typed file, and leaves an untyped non-image alone', async () => {
    const typed = new File([PNG_BYTES], 'a.txt', { type: 'text/plain' });
    const text = new File(['plain text'], 'notes');

    const files = await choose([typed, text]);

    expect(files?.map(f => [f.name, f.type])).toEqual([
      ['a.txt', 'text/plain'],
      ['notes', ''],
    ]);
    expect(files?.[0]).toBe(typed);
  });
});
