/**
 * A YouTube, Figma or Loom card made smaller on the canvas keeps its title and
 * URL inside its own frame (#920, upstream AFFiNE #16113).
 *
 * The media area is the flex item that should give way, but its automatic
 * minimum size is its content: 150px for an iframe, the drawing's own ratio
 * for the banner. Under about 384px wide the text was pushed out below the
 * border, over whatever lies under the card.
 *
 * No request leaves for a provider: two cards have no video id, so they draw
 * the banner, and the Figma one frames a `.invalid` host.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { beforeEach, describe, expect, test } from 'vitest';

import { getDocRootBlock } from '../utils/edgeless.js';
import { until } from '../utils/edgeless-text.js';
import { setupEditor } from '../utils/setup.js';

const CARDS = [
  { name: 'youtube', url: 'https://video.invalid/a', style: 'video' },
  { name: 'loom', url: 'https://video.invalid/a', style: 'video' },
  { name: 'figma', url: 'https://figma.invalid/file/a', style: 'figma' },
] as const;

describe('a video card made smaller on the canvas', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  // 40 % and 25 % of the 752x544 a card is created at.
  const SIZES = [
    [300, 217],
    [188, 136],
  ] as const;

  test.for(CARDS.flatMap(card => SIZES.map(size => ({ ...card, size }))))(
    '$name at $size keeps its title and URL in the frame',
    async ({ name, url, style, size: [w, h] }) => {
      const id = window.doc.addBlock(
        `affine:embed-${name}`,
        {
          url,
          style,
          title: 'A title',
          description: 'A description of the video, on two lines at most.',
          xywh: `[0,0,${w},${h}]`,
        },
        edgeless.service.surface.id
      );
      edgeless.gfx.viewport.setViewport(1, [w / 2, h / 2]);

      const card = await until(() => {
        const block = window.editor
          .host!.view.getBlock(id)!
          .querySelector(`.affine-embed-${name}-block`)!;
        expect(block.getBoundingClientRect().height).toBeCloseTo(h, 0);
        return block;
      });
      const frame = card.getBoundingClientRect();

      for (const part of ['title-text', 'url']) {
        const text = card
          .querySelector(`.affine-embed-${name}-content-${part}`)!
          .getBoundingClientRect();
        expect(text.height).toBeGreaterThan(0);
        expect(text.bottom, `${part} leaves the frame`).toBeLessThanOrEqual(
          frame.bottom
        );
      }
    }
  );
});
