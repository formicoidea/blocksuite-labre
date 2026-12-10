import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { DefaultTool } from '@labre/affine/blocks/surface';
import { type ConnectorElementModel, ConnectorMode } from '@labre/affine/model';
import type { IVec } from '@labre/global/gfx';
import { page, userEvent } from '@vitest/browser/context';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { deepQueryAll } from '../utils/deep-query.js';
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
 * The recette of 2026-12-09 added two: an END segment dragged moves whole, its
 * anchor fixed and a leg running along the shape's side (no stub, no elbow
 * pair); and a double-click on a handle shortens the detour of that segment to
 * one corner, in one undo step, without opening the connector's label editor
 * — the canvas's own double-click, which a native `dblclick` on the handle
 * must not reach.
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
    return () => {
      delete edgeless.dataset.routeCanvas;
      cleanup();
    };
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

  /** Zoom 1, `point` under the visible middle of the canvas. */
  function aimAt(point: IVec) {
    const { gfx } = edgeless;
    edgeless.dataset.routeCanvas = 'current';
    const root = edgeless.getBoundingClientRect();
    const top = Math.max(root.top, 0);
    const bottom = Math.min(root.bottom, window.innerHeight);
    const aim: IVec = [root.left + root.width * 0.5, (top + bottom) / 2];
    gfx.viewport.setZoom(1);
    const [ux, uy] = gfx.viewport.toModelCoordFromClientCoord(aim);
    gfx.viewport.setCenter(
      gfx.viewport.centerX + point[0] - ux,
      gfx.viewport.centerY + point[1] - uy
    );
  }

  /** Two shapes and an elbowed connector from the right of one to the left of the other. */
  async function board() {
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
    return { surface, sourceId, targetId, connectorId, connector };
  }

  /** Selects the connector and waits for its segment handles. */
  async function select(connectorId: string) {
    edgeless.gfx.selection.set({ elements: [connectorId], editing: false });
    await edgeless.updateComplete;
    await wait(100);
  }

  const handleSelector = (index: number) =>
    `edgeless-connector-handle .segment-handle[data-segment="${index}"]`;

  /** Presses a segment handle and releases it `delta` model units away. */
  async function dragHandle(index: number, from: IVec, delta: IVec) {
    await pointerMoveTo(handleSelector(index), 0.5, 0.5, 1);
    await pointerDown();
    const [fx, fy] = fractionOf([from[0] + delta[0], from[1] + delta[1]]);
    await pointerMoveTo(CANVAS, fx, fy, 8);
    await pointerUp();
    await edgeless.updateComplete;
    await wait(50);
  }

  /** The first segment of the drawn path whose two points match `test`. */
  function segmentWhere(
    connector: ConnectorElementModel,
    test: (a: IVec, b: IVec) => boolean
  ) {
    const path = connector.absolutePath.map(p => [p[0], p[1]] as IVec);
    const index = path.findIndex(
      (a, i) => i + 1 < path.length && test(a, path[i + 1])
    );
    expect(index, JSON.stringify(path)).toBeGreaterThan(-1);
    const [a, b] = [path[index], path[index + 1]];
    return {
      index,
      a,
      b,
      midpoint: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as IVec,
    };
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
    const { service } = edgeless;
    const { surface, targetId, connectorId, connector } = await board();
    expect(connector.yMap.has('orthogonalRoute')).toBe(false);

    const segment = verticalSegment(connector);
    aimAt(segment.midpoint);
    await select(connectorId);
    await dragHandle(segment.index, segment.midpoint, [60, 0]);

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

    edgeless.gfx.selection.clear();
  });

  test('the first segment dragged up runs along the side of its shape', async () => {
    const { connectorId, connector } = await board();

    // The automatic route leaves the source's right side at (100, 50).
    const first = segmentWhere(
      connector,
      (a, b) =>
        Math.abs(a[0] - 100) < 0.5 &&
        Math.abs(a[1] - 50) < 0.5 &&
        Math.abs(a[1] - b[1]) < 0.5
    );
    expect(first.index).toBe(0);
    aimAt(first.midpoint);
    await select(connectorId);
    await dragHandle(0, first.midpoint, [0, -60]);

    // The anchor stays; the next point is straight UP the side (x = 100), no
    // stub out of the port, no elbow pair; the segment itself moved 60 up.
    const path = connector.absolutePath;
    expect(path[0][0]).toBeCloseTo(100, 0);
    expect(path[0][1]).toBeCloseTo(50, 0);
    expect(path[1][0]).toBeCloseTo(100, 0);
    expect(path[1][1]).toBeCloseTo(-10, 0);
    expect(Math.abs(path[2][1] - path[1][1])).toBeLessThan(0.5);
    expect(path[2][0]).toBeCloseTo(first.b[0], 0);
    expect(connector.orthogonalRoute![0][0]).toBeCloseTo(100, 0);

    edgeless.gfx.selection.clear();
  });

  /**
   * Recette B4 (2026-12-10): after the first segment was slid up, the source
   * moved TOWARD its along-side leg drew the route back through the shape
   * (stub, then a join to the bend left behind the side). The leg now follows
   * the side; moved away, the stub comes back as before.
   */
  test('the source moved toward its along-side leg is never crossed', async () => {
    const { service } = edgeless;
    const { sourceId, connectorId, connector } = await board();
    const first = segmentWhere(
      connector,
      (a, b) =>
        Math.abs(a[0] - 100) < 0.5 &&
        Math.abs(a[1] - 50) < 0.5 &&
        Math.abs(a[1] - b[1]) < 0.5
    );
    aimAt(first.midpoint);
    await select(connectorId);
    await dragHandle(0, first.midpoint, [0, -60]);
    edgeless.gfx.selection.clear();
    const stored = connector.orthogonalRoute;
    expect(stored![0][0]).toBeCloseTo(100, 0);

    for (const dx of [15, 64]) {
      service.crud.updateElement(sourceId, { xywh: `[${dx},0,100,100]` });
      await wait(50);
      const path = connector.absolutePath;
      const inside = path.filter(
        ([x, y]) => x > dx + 0.5 && x < dx + 99.5 && y > 0.5 && y < 99.5
      );
      expect(inside, JSON.stringify(path)).toEqual([]);
      expect(path[1][0]).toBeCloseTo(100 + dx, 0);
      expect(path[1][1]).toBeCloseTo(-10, 0);
    }

    // Moved away (left): a stub out of the right side, then the stored bends.
    service.crud.updateElement(sourceId, { xywh: '[-15,0,100,100]' });
    await wait(50);
    const away = connector.absolutePath;
    expect(away[0][0]).toBeCloseTo(85, 0);
    expect(away[1][0]).toBeGreaterThan(85);
    expect(Math.abs(away[1][1] - away[0][1])).toBeLessThan(0.5);

    // Drawing wrote nothing.
    expect(connector.orthogonalRoute).toEqual(stored);
  });

  test('a double-click on a handle shortens its detour to one corner', async () => {
    const { service } = edgeless;
    const { connectorId, connector } = await board();

    // A U above the source: up to y = -100 at x = 200, across, down at 300.
    const detour: IVec[] = [
      [200, 50],
      [200, -100],
      [300, -100],
      [300, 350],
    ];
    service.crud.updateElement(connectorId, { orthogonalRoute: detour });
    await wait(50);
    const top = segmentWhere(
      connector,
      (a, b) => Math.abs(a[1] + 100) < 0.5 && Math.abs(b[1] + 100) < 0.5
    );

    aimAt(top.midpoint);
    await select(connectorId);
    const handle = deepQueryAll(document, '.segment-handle').find(
      el => el.dataset.segment === String(top.index)
    );
    expect(handle, 'the detour has a handle').toBeTruthy();

    await userEvent.dblClick(page.elementLocator(handle!));
    await edgeless.updateComplete;
    await wait(100);

    // Of the two corners, (300, 50) moves the segment least: 150 against 450.
    expect(connector.orthogonalRoute).toEqual([
      [300, 50],
      [300, 350],
    ]);
    // The canvas's double-click did not open the label editor.
    expect(
      document.querySelector('edgeless-connector-label-editor')
    ).toBeNull();
    expect(edgeless.gfx.selection.editing).toBe(false);

    // One gesture, one undo step: the detour comes back whole.
    window.doc.undo();
    await wait(50);
    expect(connector.orthogonalRoute).toEqual(detour);

    edgeless.gfx.selection.clear();
  });

  /**
   * Round-3 review: a double-click leaves ONE stored bend, which the
   * along-side projection skipped — the source then moved toward that leg
   * was crossed again.
   */
  test('a double-clicked route followed by a source moved toward it is never crossed', async () => {
    const { service } = edgeless;
    const { sourceId, connectorId, connector } = await board();

    // The first segment slid up (what the drag stores), then shortened.
    service.crud.updateElement(connectorId, {
      orthogonalRoute: [
        [100, -10],
        [250, -10],
        [250, 350],
      ],
    });
    await wait(50);
    const down = segmentWhere(
      connector,
      (a, b) => Math.abs(a[0] - 250) < 0.5 && Math.abs(b[0] - 250) < 0.5
    );
    aimAt(down.midpoint);
    await select(connectorId);
    const handle = deepQueryAll(document, '.segment-handle').find(
      el => el.dataset.segment === String(down.index)
    );
    expect(handle, 'the vertical segment has a handle').toBeTruthy();
    await userEvent.dblClick(page.elementLocator(handle!));
    await edgeless.updateComplete;
    await wait(100);
    expect(connector.orthogonalRoute).toEqual([[100, 350]]);
    edgeless.gfx.selection.clear();

    for (const dx of [15, 40]) {
      service.crud.updateElement(sourceId, { xywh: `[${dx},0,100,100]` });
      await wait(50);
      const path = connector.absolutePath;
      const inside = path.filter(
        ([x, y]) => x > dx + 0.5 && x < dx + 99.5 && y > 0.5 && y < 99.5
      );
      expect(inside, JSON.stringify(path)).toEqual([]);
      expect(path[1][0]).toBeCloseTo(100 + dx, 0);
    }
    expect(connector.orthogonalRoute).toEqual([[100, 350]]);
  });
});
