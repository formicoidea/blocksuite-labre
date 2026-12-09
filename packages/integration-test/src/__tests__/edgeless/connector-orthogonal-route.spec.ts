import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { DefaultTool } from '@labre/affine/blocks/surface';
import { type ConnectorElementModel, ConnectorMode } from '@labre/affine/model';
import type { IVec } from '@labre/global/gfx';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

/**
 * The segment handles of an elbowed connector (ADR 0059), with the real mouse.
 *
 * The PO's acceptance: the path of an orthogonal connector can be moved by
 * hand; the gesture is ONE undo step; and moving a shape the connector is bound
 * to afterwards leaves the segments the user placed where they were. Those are
 * statements about a pointer, a selection overlay and the undo manager
 * together, which no unit spec can make: the handle lives in the selected
 * rect's shadow DOM, the drag writes through a stash, and the reroute runs in
 * the connector watcher's microtask.
 *
 * The camera is set here (zoom 1, the segment in the visible middle of the
 * canvas) because the suite shares one page and the canvas is wherever the
 * previous spec left it — the reason `dragModel` exists.
 */
describe('moving a segment of an elbowed connector', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const CANVAS = '[data-route-canvas="current"]';

  /** A model point as a fraction of the canvas box, for `pointerMoveTo`. */
  function fractionOf(point: IVec): [number, number] {
    const { viewport } = edgeless.gfx;
    const [vx, vy] = viewport.toViewCoord(point[0], point[1]);
    const root = edgeless.getBoundingClientRect();
    return [
      (viewport.left + vx - root.left) / root.width,
      (viewport.top + vy - root.top) / root.height,
    ];
  }

  /** The longest vertical segment of the drawn path: the one to drag. */
  function verticalSegment(connector: ConnectorElementModel) {
    const path = connector.absolutePath;
    let best = -1;
    let length = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const dx = Math.abs(path[i][0] - path[i + 1][0]);
      const dy = Math.abs(path[i][1] - path[i + 1][1]);
      if (dx < 0.5 && dy > length) {
        best = i;
        length = dy;
      }
    }
    expect(best, 'the automatic route has a vertical segment').toBeGreaterThan(
      -1
    );
    const [a, b] = [path[best], path[best + 1]];
    return {
      index: best,
      x: a[0],
      midpoint: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as IVec,
    };
  }

  test('drag, one undo, and a bound shape moving afterwards', async () => {
    const { gfx, service } = edgeless;
    const surface = service.surface;
    gfx.tool.setTool(DefaultTool);

    const sourceId = surface.addElement({
      type: 'shape',
      shapeType: 'rect',
      xywh: '[0,0,100,100]',
    });
    const targetId = surface.addElement({
      type: 'shape',
      shapeType: 'rect',
      xywh: '[400,300,100,100]',
    });
    const connectorId = surface.addElement({
      type: 'connector',
      mode: ConnectorMode.Orthogonal,
      source: { id: sourceId, position: [1, 0.5] },
      target: { id: targetId, position: [0, 0.5] },
    });
    const connector = surface.getElementById(
      connectorId
    ) as ConnectorElementModel;
    await wait(50);
    expect(connector.yMap.has('orthogonalRoute')).toBe(false);

    const segment = verticalSegment(connector);

    // The segment's midpoint under a visible point of the canvas.
    edgeless.dataset.routeCanvas = 'current';
    const root = edgeless.getBoundingClientRect();
    const top = Math.max(root.top, 0);
    const bottom = Math.min(root.bottom, window.innerHeight);
    const aim: IVec = [root.left + root.width * 0.5, (top + bottom) / 2];
    gfx.viewport.setZoom(1);
    const [ux, uy] = gfx.viewport.toModelCoordFromClientCoord(aim);
    gfx.viewport.setCenter(
      gfx.viewport.centerX + segment.midpoint[0] - ux,
      gfx.viewport.centerY + segment.midpoint[1] - uy
    );
    gfx.selection.set({ elements: [connectorId], editing: false });
    await edgeless.updateComplete;
    await wait(100);

    const handle = `edgeless-connector-handle .segment-handle[data-segment="${segment.index}"]`;
    await pointerMoveTo(handle, 0.5, 0.5, 1);
    await pointerDown();
    const [fx, fy] = fractionOf([
      segment.midpoint[0] + 60,
      segment.midpoint[1],
    ]);
    await pointerMoveTo(CANVAS, fx, fy, 8);
    await pointerUp();
    await edgeless.updateComplete;
    await wait(50);

    // (1) The route moved: stored, and drawn, 60 to the right.
    const moved = segment.x + 60;
    const route = connector.orthogonalRoute;

    expect(route, 'the gesture stored a route').toBeDefined();
    expect(route!.some(([x]) => Math.abs(x - moved) < 2)).toBe(true);
    expect(
      connector.absolutePath.filter(([x]) => Math.abs(x - moved) < 2).length
    ).toBeGreaterThanOrEqual(2);

    // One undo is the whole gesture: the key is gone, not set to undefined.
    window.doc.undo();
    await wait(50);
    expect(connector.yMap.has('orthogonalRoute')).toBe(false);
    // ...and only the gesture: the connector it was drawn on is still there.
    expect(surface.getElementById(connectorId)).not.toBeNull();
    expect(
      connector.absolutePath.some(([x]) => Math.abs(x - segment.x) < 2)
    ).toBe(true);

    window.doc.redo();
    await wait(50);
    const stored = structuredClone(connector.orthogonalRoute);
    expect(stored).toEqual(route);

    // (2) A bound shape moves: the placed segment stays, only the joins
    // next to the moved end are recomputed.
    service.crud.updateElement(targetId, { xywh: '[400,420,100,100]' });
    await wait(50);

    expect(connector.orthogonalRoute).toEqual(stored);
    const path = connector.absolutePath;
    expect(path[path.length - 1][1]).toBeCloseTo(470, 0);
    expect(
      path.filter(([x]) => Math.abs(x - moved) < 2).length
    ).toBeGreaterThanOrEqual(2);

    gfx.selection.clear();
    delete edgeless.dataset.routeCanvas;
  });
});
