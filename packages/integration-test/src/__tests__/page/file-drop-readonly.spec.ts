/**
 * A file dropped on a read-only page writes nothing and throws nothing
 * (#888), on a real editor.
 *
 * The native drop picks a block to host the files before anything else, and
 * on a page whose root holds no note it adds a note and a paragraph for that
 * (`FileDropExtension.getDropTargetModel`). That ran before the drop's
 * `store.readonly` check, so on a read-only page only the store's own throw
 * stopped the write: the drop ended in an uncaught error.
 *
 * What it would have caught: a drop on a read-only page that throws, or
 * writes a note or a paragraph; a drop on a writable page that no longer
 * makes the note and the paragraph it lands in.
 */
import { describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/** Past the drop target's throttle (144ms). */
const THROTTLE_MS = 200;
const SETTLE_MS = 500;
const HALF = 0.5;

const flavours = () => doc.getAllModels().map(model => model.flavour);

async function dropPdfOnHost() {
  const host = editor.host!;
  const box = host.getBoundingClientRect();
  const transfer = new DataTransfer();
  transfer.items.add(
    new File(['%PDF-1.4'], 'a.pdf', { type: 'application/pdf' })
  );
  const at = {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: box.left + box.width * HALF,
    clientY: box.top + box.height * HALF,
    dataTransfer: transfer,
  };
  host.dispatchEvent(new DragEvent('dragover', at));
  await wait(THROTTLE_MS);
  host.dispatchEvent(new DragEvent('dragover', at));
  await wait(THROTTLE_MS);
  // Dispatched even when the drag over was refused, so the drop path itself
  // is held: a browser may still fire it.
  host.dispatchEvent(new DragEvent('drop', at));
  await wait(SETTLE_MS);
}

/** Errors thrown by event listeners land on `window` as `error` events. */
function captureErrors() {
  const errors: unknown[] = [];
  const listen = (event: ErrorEvent) => {
    errors.push(event.error ?? event.message);
    event.preventDefault();
  };
  window.addEventListener('error', listen);
  return { errors, stop: () => window.removeEventListener('error', listen) };
}

describe('a file drop on a page with no note', () => {
  test('writable: the drop adds the note and the paragraph it lands in', async () => {
    const cleanup = await setupEditor('page');
    try {
      expect(flavours()).toEqual(['affine:page', 'affine:surface']);
      await dropPdfOnHost();
      expect(flavours()).toContain('affine:note');
      expect(flavours()).toContain('affine:paragraph');
    } finally {
      cleanup();
    }
  });

  test('read-only: the drop writes nothing and throws nothing', async () => {
    const cleanup = await setupEditor('page');
    const { errors, stop } = captureErrors();
    try {
      doc.readonly = true;
      await wait(THROTTLE_MS);
      const before = flavours();
      await dropPdfOnHost();
      expect(flavours()).toEqual(before);
      expect(errors.map(String)).toEqual([]);
    } finally {
      stop();
      cleanup();
    }
  });
});
