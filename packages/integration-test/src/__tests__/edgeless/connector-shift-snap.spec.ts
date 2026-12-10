import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { DefaultTool } from '@labre/affine/blocks/surface';
import { ConnectorTool } from '@labre/affine/gfx/connector';
import { type ConnectorElementModel, ConnectorMode } from '@labre/affine/model';
import type { IVec } from '@labre/global/gfx';
import { userEvent } from '@vitest/browser/context';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

/**
 * Shift held during a connector gesture snaps its free end to 15 degree steps
 * (#843, ported from upstream toeverything/AFFiNE#16056), with the real mouse
 * and the real keyboard.
 *
 * The unit specs hold the geometry and the wiring with stand-ins; what only a
 * browser can say is that the modifier actually reaches the gesture: Shift
 * pressed through Playwright's keyboard rides on the mouse events of the
 * pointer that is already down, through the canvas dispatcher
 * (`PointerEventState.keys.shift`, the connector tool) and through the plain
 * DOM listener of the end handle (`PointerEvent.shiftKey`). Each case has its
 * control without Shift, so a pass is not a pointer that happened to land on
 * the axis.
 *
 * The camera is set here (zoom 1, the gesture in the visible middle of the
 * canvas) because the suite shares one page and the canvas is wherever the
 * previous spec left it — the reason `dragModel` exists.
 */
describe('Shift snaps a connector end to 15 degree steps', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return () => {
      delete edgeless.dataset.snapCanvas;
      cleanup();
    };
  });

  const CANVAS = '[data-snap-canvas="current"]';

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
  async function aimAt(point: IVec) {
    const { gfx } = edgeless;
    edgeless.dataset.snapCanvas = 'current';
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
    await edgeless.updateComplete;
    await wait(50);
  }

  /** Presses where the mouse is, moves to `to` (model), releases. */
  async function dragTo(to: IVec, shift: boolean) {
    await pointerDown();
    if (shift) await userEvent.keyboard('{Shift>}');
    try {
      const [fx, fy] = fractionOf(to);
      await pointerMoveTo(CANVAS, fx, fy, 8);
      await pointerUp();
    } finally {
      if (shift) await userEvent.keyboard('{/Shift}');
    }
    await edgeless.updateComplete;
    await wait(50);
  }

  /** A shape and a straight connector from its right anchor to a free end. */
  async function board() {
    const { gfx, service } = edgeless;
    const surface = service.surface;
    gfx.tool.setTool(DefaultTool);

    const shapeId = surface.addElement({
      type: 'shape',
      shapeType: 'rect',
      xywh: '[0,0,100,100]',
    });
    const connectorId = surface.addElement({
      type: 'connector',
      mode: ConnectorMode.Straight,
      source: { id: shapeId, position: [1, 0.5] },
      target: { position: [300, 50] },
    });
    const connector = surface.getElementById(
      connectorId
    ) as ConnectorElementModel;
    await wait(50);
    return { shapeId, connectorId, connector };
  }

  /** Drags the selected connector's end handle to `to` (model). */
  async function dragEndHandle(connectorId: string, to: IVec, shift: boolean) {
    await aimAt([200, 50]);
    edgeless.gfx.selection.set({ elements: [connectorId], editing: false });
    await edgeless.updateComplete;
    await wait(100);
    await pointerMoveTo('edgeless-connector-handle .line-end', 0.5, 0.5, 1);
    await dragTo(to, shift);
  }

  test('the end handle, Shift held: the end lands on the axis, free, the source untouched', async () => {
    const { shapeId, connectorId, connector } = await board();

    // 200 right and 14 down of the source anchor (100, 50): about 4 degrees.
    await dragEndHandle(connectorId, [300, 64], true);

    expect(connector.target.id, 'a snapped end binds nothing').toBeUndefined();
    const [x, y] = connector.target.position!;
    expect(y).toBeCloseTo(50, 0);
    expect(x).toBeCloseTo(100 + Math.hypot(200, 14), 0);
    // the other end is still the source, on its anchor (ADR 0010)
    expect(connector.source).toEqual({ id: shapeId, position: [1, 0.5] });

    edgeless.gfx.selection.clear();
  });

  test('the end handle, no Shift: the end follows the pointer', async () => {
    const { connectorId, connector } = await board();

    await dragEndHandle(connectorId, [300, 64], false);

    const [x, y] = connector.target.position!;
    expect(y).toBeCloseTo(64, 0);
    expect(x).toBeCloseTo(300, 0);

    edgeless.gfx.selection.clear();
  });

  /** Draws a connector with the tool from `from` to `to` (model points). */
  async function draw(from: IVec, to: IVec, shift: boolean) {
    const { gfx, service } = edgeless;
    const before = new Set(
      service.surface.getElementsByType('connector').map(c => c.id)
    );
    await aimAt(from);
    gfx.tool.setTool(ConnectorTool, { mode: ConnectorMode.Straight });
    await wait(50);
    const [fx, fy] = fractionOf(from);
    await pointerMoveTo(CANVAS, fx, fy, 1);
    await dragTo(to, shift);
    const drawn = service.surface
      .getElementsByType('connector')
      .filter(c => !before.has(c.id)) as ConnectorElementModel[];
    expect(drawn, 'the gesture drew one connector').toHaveLength(1);
    return drawn[0];
  }

  test('the connector tool, Shift held: the drawn connector is on a 15 degree step', async () => {
    // 200 right and 60 down: about 16.7 degrees, snapped to 15.
    const connector = await draw([2000, 2000], [2200, 2060], true);

    const source = connector.source.position!;
    const target = connector.target.position!;
    expect(connector.target.id).toBeUndefined();
    const angle =
      (Math.atan2(target[1] - source[1], target[0] - source[0]) * 180) /
      Math.PI;
    expect(angle).toBeCloseTo(15, 1);
    // the source is where the press was: the snap moved the target only
    expect(source[0]).toBeCloseTo(2000, 0);
    expect(source[1]).toBeCloseTo(2000, 0);

    edgeless.gfx.selection.clear();
  });

  test('the connector tool, no Shift: the drawn connector follows the pointer', async () => {
    const connector = await draw([2000, 2400], [2200, 2460], false);

    const target = connector.target.position!;
    expect(target[0]).toBeCloseTo(2200, 0);
    expect(target[1]).toBeCloseTo(2460, 0);

    edgeless.gfx.selection.clear();
  });
});
