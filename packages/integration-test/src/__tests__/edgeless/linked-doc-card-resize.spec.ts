/**
 * A linked page's card made smaller on the canvas keeps its thumbnail whole
 * and inside its frame, and its title to the last (#920).
 *
 * The thumbnail had a fixed size: under full size it hung out of the card, up
 * to 86px below and 148px to the right, over whatever lies there. It now
 * shrinks with its proportions kept, and leaves when a glimpse is all that
 * would fit, before the title does.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { beforeEach, describe, expect, test } from 'vitest';

import { getDocRootBlock } from '../utils/edgeless.js';
import { until } from '../utils/edgeless-text.js';
import { setupEditor } from '../utils/setup.js';

// An empty page draws the thumbnail, and so does a deleted one, whose
// horizontal card is the thin one.
const CARDS = [
  {
    style: 'horizontal',
    pageId: 'doc:home',
    card: [752, 116],
    art: [204, 102],
  },
  { style: 'horizontalThin', pageId: 'gone', card: [752, 80], art: [204, 66] },
  { style: 'vertical', pageId: 'doc:home', card: [364, 390], art: [340, 170] },
] as const;

describe('a linked page card made smaller on the canvas', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  test.for(CARDS)(
    '$style keeps a whole thumbnail, then only its title',
    async ({ style, pageId, card: [w, h], art: [artW, artH] }) => {
      edgeless.gfx.viewport.setViewport(1, [w / 2, h / 2]);
      const id = window.doc.addBlock(
        'affine:embed-linked-doc',
        {
          pageId,
          style,
          title: 'A title of a few words',
          xywh: `[0,0,${w},${h}]`,
        },
        edgeless.service.surface.id
      );
      const { model } = window.doc.getBlock(id)!;
      const part = (name: string) =>
        window.editor
          .host!.view.getBlock(id)!
          .querySelector(`.affine-embed-linked-doc-${name}`)!
          .getBoundingClientRect();

      const resizedTo = (width: number, height: number) =>
        until(() => {
          expect(part('block').width).toBeCloseTo(width, 0);
          expect(part('block').height).toBeCloseTo(height, 0);
        });

      const expectWhole = (at: string) => {
        const frame = part('block');
        const art = part('banner svg');
        expect(art.width / art.height, `proportions, ${at}`).toBeCloseTo(
          artW / artH,
          1
        );
        for (const side of ['top', 'left'] as const) {
          expect(art[side], `the thumbnail, ${at}`).toBeGreaterThanOrEqual(
            frame[side]
          );
        }
        for (const side of ['bottom', 'right'] as const) {
          expect(art[side], `the thumbnail, ${at}`).toBeLessThanOrEqual(
            frame[side]
          );
        }
      };

      const widths: number[] = [];
      for (const scale of [1, 0.8, 0.6, 0.5, 0.4, 0.3, 0.25]) {
        // A title line is 22px, in a border of 1px.
        if (h * scale < 24) continue;
        window.doc.updateBlock(model, {
          xywh: `[0,0,${w * scale},${h * scale}]`,
        });
        await resizedTo(w * scale, h * scale);
        const at = `at ${scale * 100} %`;
        const frame = part('block');

        const title = part('content-title-text');
        expect(title.height, `the title line, ${at}`).toBeCloseTo(22, 0);
        expect(title.width, `room for a title, ${at}`).toBeGreaterThan(40);
        expect(title.top, `the title, ${at}`).toBeGreaterThanOrEqual(frame.top);
        expect(title.bottom, `the title, ${at}`).toBeLessThanOrEqual(
          frame.bottom
        );

        const art = part('banner svg');
        widths.push(art.width);
        if (art.width) expectWhole(at);
      }

      // Narrow but tall, as on a phone's page.
      window.doc.updateBlock(model, { xywh: `[0,0,300,${h}]` });
      await resizedTo(300, h);
      expectWhole('300 wide');

      expect(widths[0], 'full size is unchanged').toBeCloseTo(artW, 0);
      expect(widths, 'only ever smaller').toEqual(
        [...widths].sort((a, b) => b - a)
      );
      expect(widths.at(-1), 'gone before the title').toBe(0);
    }
  );
});
