import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { PolygonTool } from '@labre/affine/gfx/shape';
import {
  DefaultTheme,
  ShapeElementModel,
  ShapeType,
  WardleyNodeElementModel,
} from '@labre/affine/model';
import { EditPropsStore } from '@labre/affine/shared/services';
import { getRegisteredCommands, runCommand } from '@labre/affine/std';
import { wardleyAreaPolygonElement } from '@labre/affine-gfx-wardley';
import { Bound } from '@labre/global/gfx';
import { beforeEach, describe, expect, test } from 'vitest';

import { pointerdown, pointerup, wait } from '../utils/common.js';
import { getDocRootBlock, getSurface } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * The polygon tool and the author's last-used style (PO decision of
 * 2026-12-11).
 *
 * The tool reads no style itself: it writes geometry, and the surface's
 * `editProps` middleware merges the last-used `shape:polygon` props under it
 * on add, exactly as for every other shape tool. A dead read of those props
 * sat in the tool and was deleted; this spec is what would have caught it
 * meaning anything. A framework activation retypes the element (a Wardley
 * zone is a `wardleyNode`), which has no last-props key, so its preset stays
 * whole and keeps matching the headless builder.
 */
describe('a drawn polygon and the last-used style', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    sessionStorage.removeItem('blocksuite:prop:record');
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const surfaceModel = () => getSurface(window.doc, window.editor).model;

  const CORNERS: [number, number][] = [
    [-120, -80],
    [120, -80],
    [120, 80],
    [-120, 80],
  ];

  /**
   * Click the corners around the viewport centre, shifted by `shift`, and
   * close on the first. A second outline is shifted so its first click is not
   * read as a double-click on the last one's closing click.
   */
  const clickOutline = async (shift = 0) => {
    const { centerX, centerY: cy } = edgeless.gfx.viewport;
    const cx = centerX + shift;
    const host = window.editor.host as HTMLElement;
    const clickAt = async (x: number, y: number) => {
      const [vx, vy] = edgeless.gfx.viewport.toViewCoord(x, y);
      pointerdown(host, { x: vx, y: vy });
      pointerup(host, { x: vx, y: vy });
      await wait();
    };
    for (const [dx, dy] of [...CORNERS, CORNERS[0]]) {
      await clickAt(cx + dx, cy + dy);
    }
  };

  const plainPolygons = () =>
    surfaceModel().elementModels.filter(
      (model): model is ShapeElementModel =>
        model instanceof ShapeElementModel &&
        model.shapeType === ShapeType.Polygon
    );

  const drawPlain = async (shift = 0) => {
    const before = plainPolygons().length;
    edgeless.gfx.tool.setTool(PolygonTool);
    await wait();
    await clickOutline(shift);
    const drawn = plainPolygons();
    expect(drawn).toHaveLength(before + 1);
    return drawn[drawn.length - 1];
  };

  test('with no style recorded, a polygon takes the polygon defaults', async () => {
    const defaults =
      edgeless.std.get(EditPropsStore).lastProps$.value['shape:polygon'];
    const polygon = await drawPlain();

    expect(polygon.fillColor).toEqual(defaults.fillColor);
    expect(polygon.strokeColor).toEqual(defaults.strokeColor);
  });

  test('a polygon drawn after a styled one takes its style, not its outline', async () => {
    const first = await drawPlain();
    edgeless.service.crud.updateElement(first.id, {
      fillColor: DefaultTheme.FillColorShortMap.Orange,
      strokeWidth: 8,
    });

    const second = await drawPlain(250);

    expect(second.fillColor).toBe(DefaultTheme.FillColorShortMap.Orange);
    expect(second.strokeWidth).toBe(8);
    // The geometry is the new gesture's, never the remembered shape's: the
    // same outline, its box shifted by the 250 units the clicks were.
    const [was, is] = [first, second].map(m => Bound.deserialize(m.xywh));
    expect(is.x - was.x).toBeCloseTo(250, 0);
    expect(is.y).toBeCloseTo(was.y, 0);
    expect(is.w).toBeCloseTo(was.w, 0);
    expect(is.h).toBeCloseTo(was.h, 0);
    expect(second.id).not.toBe(first.id);
  });

  test('a Wardley zone drawn after a styled polygon keeps its preset', async () => {
    const styled = await drawPlain();
    edgeless.service.crud.updateElement(styled.id, {
      fillColor: DefaultTheme.FillColorShortMap.Orange,
      strokeWidth: 8,
    });

    const command = getRegisteredCommands(edgeless.std).find(
      c => c.id === 'wardley.addAreaPolygon'
    );
    expect(command).toBeDefined();
    runCommand(edgeless.std, command!, {
      surface: 'senior-menu',
      source: 'toolbar:general',
    });
    await wait();
    await clickOutline(250);

    const zones = surfaceModel().elementModels.filter(
      (model): model is WardleyNodeElementModel =>
        model instanceof WardleyNodeElementModel && model.kind === 'area'
    );
    expect(zones).toHaveLength(1);
    // What a host with no editor writes for a zone: the preset, untouched.
    const preset = wardleyAreaPolygonElement([
      { x: 0, y: 0 },
      { x: 200, y: 0 },
      { x: 200, y: 100 },
    ]);
    expect(zones[0].fillColor).toBe(preset.fillColor);
    expect(zones[0].strokeColor).toBe(preset.strokeColor);
    expect(zones[0].strokeWidth).toBe(preset.strokeWidth);
  });
});
