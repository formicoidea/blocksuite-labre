/**
 * An image resized inside a note or a text that carries its own scale keeps
 * the size it was given (#921).
 *
 * The page image measures itself on screen and divided by the zoom alone, so
 * in a note at 200 % it was stored twice as large as what the pointer drew.
 *
 * The press is kept from its native default. A known limit: the browser puts a
 * caret in a text next to the image, and when that comes before the first move
 * the image is no longer selected, its handle is gone, nothing is resized.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import type { ImageBlockModel } from '@labre/affine/model';
import { ImageSelection } from '@labre/affine/shared/selection';
import { beforeEach, describe, expect, test } from 'vitest';

import { addNote, getDocRootBlock } from '../utils/edgeless.js';
import { drawn, until } from '../utils/edgeless-text.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

describe('an image resized on the canvas', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  test.for([
    { within: 'note', scale: 1, zoom: 1 },
    { within: 'note', scale: 1, zoom: 0.5 },
    { within: 'note', scale: 2, zoom: 0.5 },
    { within: 'note', scale: 0.5, zoom: 1 },
    { within: 'text', scale: 2, zoom: 0.5 },
  ])(
    'is stored as drawn, in a $within at $scale, zoom $zoom',
    async ({ within, scale, zoom }) => {
      const canvas = document.createElement('canvas');
      canvas.width = 200;
      canvas.height = 100;
      canvas.getContext('2d')!.fillRect(0, 0, 200, 100);
      const blob = await new Promise<Blob>(resolve =>
        canvas.toBlob(png => resolve(png!), 'image/png')
      );
      const sourceId = await window.doc.blobSync.set(blob);
      const xywh = `[0,0,${800 * scale},${400 * scale}]`;
      const container =
        within === 'note'
          ? addNote(window.doc, {
              xywh,
              edgeless: {
                style: {
                  borderRadius: 0,
                  borderSize: 1,
                  borderStyle: 'none',
                  shadowType: 'none',
                },
                scale,
              },
            })
          : window.doc.addBlock(
              'affine:edgeless-text',
              { xywh, scale, hasMaxWidth: true },
              edgeless.service.surface.id
            );
      const id = window.doc.addBlock(
        'affine:image',
        { sourceId, width: 200, height: 100 },
        container
      );
      edgeless.gfx.viewport.setViewport(zoom, [400 * scale, 200 * scale]);
      edgeless.gfx.selection.set({ elements: [container], editing: true });
      await drawn();
      edgeless.host.selection.setGroup('note', [
        edgeless.host.selection.create(ImageSelection, { blockId: id }),
      ]);

      const block = window.editor.host!.view.getBlock(id)!;
      const image = block.querySelector<HTMLElement>('.resizable-img')!;
      const handle = await until(() => {
        expect(image.querySelector('img')!.naturalWidth).toBe(200);
        expect(image.offsetWidth).toBe(200);
        const found = image.querySelector<HTMLElement>('.resize.bottom-right');
        expect(found).not.toBeNull();
        return found!;
      });

      handle.addEventListener('mousedown', event => event.preventDefault());
      block.dataset.gestureImage = 'current';
      await pointerMoveTo(
        '[data-gesture-image="current"] .resize.bottom-right',
        0.5,
        0.5,
        1
      );
      await pointerDown();
      await pointerMoveTo('[data-gesture-image="current"]', 0.75, 0.5, 8);
      const width = await until(() => {
        const now = image.getBoundingClientRect().width / (zoom * scale);
        expect(now, 'the gesture enlarged it').toBeGreaterThan(250);
        return now;
      });
      await pointerUp();
      await drawn();

      const { props } = window.doc.getBlock(id)!.model as ImageBlockModel;
      expect(props.width).toBeCloseTo(width, 0);
      expect(props.height).toBeCloseTo(width / 2, 0);
      expect(image.offsetWidth, 'nothing jumps').toBeCloseTo(width, -1);
    }
  );
});
