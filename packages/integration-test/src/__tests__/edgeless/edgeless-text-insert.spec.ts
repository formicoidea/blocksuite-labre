/**
 * A text opens where it was asked for, at every zoom (#921).
 *
 * `insertEdgelessTextCommand` centred a 50x50 box on the point, with that box
 * multiplied by the zoom although the point is already in canvas units: the
 * text opened (25, 25) canvas units up and left of the pointer at 100 %, which
 * is 100 screen pixels at 200 % and 400 at 400 %. The text then grows from its
 * corner, so centring the first box never centred anything either.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { insertEdgelessTextCommand, TextTool } from '@labre/affine/gfx/text';
import { Bound } from '@labre/global/gfx';
import { beforeEach, describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { getDocRootBlock } from '../utils/edgeless.js';
import { drawn, layoutOf, me, until } from '../utils/edgeless-text.js';
import { setupEditor } from '../utils/setup.js';

describe('a new edgeless text', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const newText = () =>
    window.doc.getModelsByFlavour('affine:edgeless-text').at(-1);

  /** Laid out, and its first measured box stored. */
  const opened = async () => {
    await until(() =>
      expect(layoutOf(me(), newText()!.id).h).toBeGreaterThan(20)
    );
    await drawn();
  };

  const GESTURES = ['double click', 'text tool'] as const;
  const ZOOMS = [0.5, 1, 2, 4];
  // Off the default note, and far enough that a wrong pan would show.
  const CENTERS: [number, number][] = [
    [3000, -2000],
    [-4321, 1234],
  ];

  test.for(
    GESTURES.flatMap(gesture =>
      ZOOMS.flatMap(zoom => CENTERS.map(center => ({ gesture, zoom, center })))
    )
  )(
    'opens under the pointer: $gesture at zoom $zoom, canvas at $center',
    async ({ gesture, zoom, center }) => {
      edgeless.gfx.viewport.setViewport(zoom, center);
      await drawn();
      const position = { x: 500, y: 300 };
      const canvas = page.elementLocator(edgeless);
      if (gesture === 'text tool') {
        edgeless.gfx.tool.setTool(TextTool);
        await userEvent.click(canvas, { position });
      } else {
        await userEvent.dblClick(canvas, { position });
      }
      await opened();

      const origin = edgeless.getBoundingClientRect();
      const corner = window.editor
        .host!.view.getBlock(newText()!.id)!
        .querySelector('.edgeless-text-block-container')!
        .getBoundingClientRect();
      expect(corner.left - origin.left).toBeCloseTo(position.x, 0);
      expect(corner.top - origin.top).toBeCloseTo(position.y, 0);
    }
  );

  test('the toolbar and the auto-complete panel get the corner they ask for', async () => {
    edgeless.gfx.viewport.setViewport(2, [0, 0]);
    edgeless.std.command.exec(insertEdgelessTextCommand, { x: 700, y: 800 });
    await opened();
    const { x, y } = Bound.deserialize(
      (newText() as unknown as { xywh: string }).xywh
    );
    expect([x, y]).toEqual([700, 800]);
  });
});
