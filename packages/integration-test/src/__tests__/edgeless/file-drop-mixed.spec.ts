/**
 * One drop holding an image and a non-image inserts both (#887): the image as
 * an image block, the other file as an attachment, in the page and on the
 * canvas. Real editor, real registration order of the drop options.
 *
 * The drop options were chained "the first that returns true wins". The
 * attachment option, registered before the image option, took the PDF and
 * ended the drop: the image was silently lost. Each option now claims the
 * files it accepts (`FileDropOptions.accept`) and the drop goes on with the
 * rest.
 *
 * What it would have caught: a mixed drop that loses either file; in the
 * page, the two blocks landing apart from the target or in an order that
 * depends on which upload ends first (the attachment, then the image, both
 * right after the paragraph dropped on); on the canvas, the image drawn over
 * the attachment card (each group is laid out around the drop point
 * on its own); an image dropped alone no longer an image.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { Bound } from '@labre/global/gfx';
import { Text } from '@labre/store';
import { describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/** A 1×1 PNG. */
const PNG_BYTES = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'
  ),
  c => c.charCodeAt(0)
);

const png = () => new File([PNG_BYTES], 'photo.png', { type: 'image/png' });
const pdf = () => new File(['%PDF-1.4'], 'a.pdf', { type: 'application/pdf' });

const DROPPED = new Set(['affine:image', 'affine:attachment']);

const dropped = () =>
  doc.getAllModels().filter(model => DROPPED.has(model.flavour));

/** Past the drop target's throttle (144ms). */
const THROTTLE_MS = 200;
const RENDER_MS = 100;
const SETTLE_MS = 500;
const TIMEOUT_MS = 3000;
const HALF = 0.5;
/** Below the paragraph's middle, so the drop line sits after it. */
const LOWER = 0.75;

async function dropOn(
  target: HTMLElement,
  x: number,
  y: number,
  files: File[]
) {
  const transfer = new DataTransfer();
  files.forEach(file => transfer.items.add(file));
  const at = {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: x,
    clientY: y,
    dataTransfer: transfer,
  };
  target.dispatchEvent(new DragEvent('dragover', at));
  await wait(THROTTLE_MS);
  target.dispatchEvent(new DragEvent('dragover', at));
  await wait(THROTTLE_MS);
  target.dispatchEvent(new DragEvent('drop', at));
}

async function dropOnCanvas(files: File[]) {
  const root: EdgelessRootBlockComponent = getDocRootBlock(
    doc,
    editor,
    'edgeless'
  );
  root.std.event.active = true;
  const box = root.getBoundingClientRect();
  await dropOn(
    editor.host!,
    box.left + box.width * HALF,
    box.top + box.height * HALF,
    files
  );
}

describe('a drop of an image and a PDF', () => {
  test('page: the attachment then the image, right after the target', async () => {
    const cleanup = await setupEditor('page');
    try {
      const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
      const paragraphId = doc.addBlock(
        'affine:paragraph',
        { text: new Text('target') },
        noteId
      );
      await wait(RENDER_MS);
      const paragraph = editor.host!.querySelector<HTMLElement>(
        `[data-block-id="${paragraphId}"]`
      )!;
      const box = paragraph.getBoundingClientRect();
      await dropOn(
        paragraph,
        box.left + box.width * HALF,
        box.top + box.height * LOWER,
        [png(), pdf()]
      );

      await vi.waitFor(() => expect(dropped()).toHaveLength(DROPPED.size), {
        timeout: TIMEOUT_MS,
      });
      await wait(SETTLE_MS);
      expect(
        doc.getBlock(noteId)!.model.children.map(model => model.flavour)
      ).toEqual(['affine:paragraph', 'affine:attachment', 'affine:image']);
    } finally {
      cleanup();
    }
  });

  test('canvas: an image and an attachment, side by side', async () => {
    const cleanup = await setupEditor('edgeless');
    try {
      await dropOnCanvas([png(), pdf()]);

      await vi.waitFor(() => expect(dropped()).toHaveLength(DROPPED.size), {
        timeout: TIMEOUT_MS,
      });
      await wait(SETTLE_MS);
      const [first, second] = dropped();
      expect([first!.flavour, second!.flavour].sort()).toEqual([
        'affine:attachment',
        'affine:image',
      ]);
      const bound = (model: typeof first) =>
        Bound.deserialize((model as unknown as { xywh: string }).xywh);

      expect(bound(first).isOverlapWithBound(bound(second))).toBe(false);
    } finally {
      cleanup();
    }
  });

  test('canvas control: an image alone is an image', async () => {
    const cleanup = await setupEditor('edgeless');
    try {
      await dropOnCanvas([png()]);
      await vi.waitFor(
        () =>
          expect(dropped().map(model => model.flavour)).toEqual([
            'affine:image',
          ]),
        { timeout: TIMEOUT_MS }
      );
    } finally {
      cleanup();
    }
  });
});
