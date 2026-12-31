import type { EdgelessFrameManager } from '@labre/affine/blocks/frame';
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import {
  getCommandsForSurface,
  placeArtefact,
} from '@labre/affine/host-panels';
import type { FrameBlockModel } from '@labre/affine/model';
import { ConnectorMode, ShapeType } from '@labre/affine/model';
import { ConnectorTool } from '@labre/affine-gfx-connector';
import { ShapeTool } from '@labre/affine-gfx-shape';
import { GfxExtensionIdentifier } from '@labre/std/gfx';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **One creation gesture is one undo step, in a frame too.**
 *
 * What it would have caught: a frame adopts a canvas element a microtask after
 * its insertion, and a tool that had closed its step by then gave the adoption
 * a step of its own. The first Ctrl+Z took the element out of the frame and
 * left it on the canvas, the second removed it. Same symptom for a drag held
 * longer than the undo manager's 500 ms window, whose end was a second step.
 */

/** Longer than Yjs' `captureTimeout`: the same gesture, taken slowly. */
const SLOW_MS = 600;
const CANVAS = '[data-creation-canvas]';
const DRAWN: [number, number] = [160, 120];

describe('a creation gesture is one undo step', () => {
  let edgeless!: EdgelessRootBlockComponent;
  let frame!: FrameBlockModel;
  let earlier!: string;

  const surface = () => edgeless.gfx.surface!;
  const created = () =>
    surface().elementModels.filter(element => element.id !== earlier);

  /** The real mouse over the model point `(x, y)`. */
  async function moveTo(x: number, y: number) {
    const { viewport } = edgeless.gfx;
    const root = edgeless.getBoundingClientRect();
    const [viewX, viewY] = viewport.toViewCoord(x, y);
    await pointerMoveTo(
      CANVAS,
      (viewport.left + viewX - root.left) / root.width,
      (viewport.top + viewY - root.top) / root.height,
      3
    );
  }

  async function drawTo([x, y]: [number, number], pause: number) {
    await moveTo(0, 0);
    await pointerDown();
    await moveTo(x / 2, y / 2);
    await wait(pause);
    await moveTo(x, y);
    await wait(pause);
    await pointerUp();
    await wait(50);
  }

  /** Undone in one step, redone in the frame, the step before untouched. */
  async function expectOneStep() {
    const boxes = () => created().map(({ id, xywh }) => [id, xywh] as const);
    const before = boxes();
    expect(before.length).toBeGreaterThan(0);
    const adopted = () =>
      created()
        .filter(element => element.group === null)
        .map(element => element.id);
    expect(adopted(), 'nothing left out of the frame').toEqual([]);

    doc.undo();
    await wait(50);
    expect(boxes(), 'one undo removes it all').toEqual([]);
    expect(surface().hasElementById(earlier), 'and only it').toBe(true);

    doc.redo();
    await wait(50);
    expect(boxes(), 'one redo brings it back whole').toEqual(before);
    expect(adopted(), 'back in the frame').toEqual([]);

    doc.undo();
    doc.undo();
    await wait(50);
    expect(surface().hasElementById(earlier)).toBe(false);
  }

  beforeEach(async () => {
    sessionStorage.removeItem('blocksuite:prop:record');
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    window.editor.parentElement!.style.height = '700px';
    edgeless.dataset.creationCanvas = '';
    await wait(100);
    edgeless.gfx.viewport.setViewport(1, [0, 0]);
    const id = edgeless.service.crud.addBlock(
      'affine:frame',
      { xywh: '[-350,-250,700,500]' },
      surface().id
    )!;
    frame = doc.getBlock(id)!.model as FrameBlockModel;
    doc.resetHistory();
    // The gesture before, right against the one under test: outside the frame,
    // within the capture window.
    earlier = surface().addElement({
      type: 'shape',
      shapeType: ShapeType.Rect,
      xywh: '[2000,0,100,100]',
    });
    await wait(50);
    expect(frame.childElements).toEqual([]);
    return cleanup;
  });

  /** The catalogue's component, set down on the model point `(x, y)`. */
  async function place(x: number, y: number) {
    const { std, gfx } = edgeless;
    const command = getCommandsForSurface(std, 'wardley', 'catalogue').find(
      each => each.id === 'wardley.addComponent'
    )!;
    const { left, top } = gfx.viewport;
    const [viewX, viewY] = gfx.viewport.toViewCoord(x, y);
    placeArtefact(std, command, {
      clientX: viewX + left,
      clientY: viewY + top,
    });
    await wait(50);
  }

  test('an artefact placed from a catalogue', async () => {
    await place(0, 0);
    await expectOneStep();
  });

  test('an artefact placed beside the frame the view is centred on', async () => {
    // Created at the centre of the view, then moved under the pointer.
    await place(450, 0);
    expect(created().length).toBeGreaterThan(0);
    expect(frame.childIds).toEqual([]);
    doc.undo();
    expect(created()).toEqual([]);
  });

  test('a shape clicked down', async () => {
    edgeless.gfx.tool.setTool(ShapeTool, { shapeName: ShapeType.Rect });
    await moveTo(0, 0);
    await pointerDown();
    await pointerUp();
    await wait(50);
    await expectOneStep();
  });

  test.each([
    ['quickly', 0],
    ['slowly', SLOW_MS],
  ])('a shape drawn %s', async (_, pause) => {
    edgeless.gfx.tool.setTool(ShapeTool, { shapeName: ShapeType.Rect });
    await drawTo(DRAWN, pause);
    expect(created()[0].xywh).toBe('[0,0,160,120]');
    await expectOneStep();
  });

  test.each([
    ['quickly', 0],
    ['slowly', SLOW_MS],
  ])('a connector drawn %s', async (_, pause) => {
    edgeless.gfx.tool.setTool(ConnectorTool, { mode: ConnectorMode.Straight });
    await drawTo(DRAWN, pause);
    await expectOneStep();
  });

  const add = (...boxes: string[]) =>
    boxes.map(xywh =>
      surface().addElement({ type: 'shape', shapeType: 'rect', xywh })
    );

  test.each([
    ['in a row', true],
    ['in the same tick', false],
  ])('two gestures %s stay two steps', async (_, apart) => {
    const gesture = (xywh: string) => {
      doc.captureSync();
      const [id] = add(xywh);
      doc.captureSync();
      return id!;
    };
    const first = gesture('[0,0,50,50]');
    if (apart) await wait();
    const second = gesture('[100,0,50,50]');
    await wait();
    expect(frame.childIds).toEqual([first, second]);

    doc.undo();
    expect(surface().hasElementById(second)).toBe(false);
    expect(frame.childIds, 'the first one stays in').toEqual([first]);
    doc.undo();
    expect(created()).toEqual([]);
    expect(frame.childIds).toEqual([]);
  });

  test('a creation whose adoption outlasts the capture window', async () => {
    const manager = edgeless.std.get(
      GfxExtensionIdentifier('frame-manager')
    ) as EdgelessFrameManager;
    const find = manager.getFrameFromPoint.bind(manager);
    vi.spyOn(manager, 'getFrameFromPoint').mockImplementation((...args) => {
      const until = Date.now() + SLOW_MS / 2;
      while (Date.now() < until);
      return find(...args);
    });
    const frames = vi.spyOn(manager, 'frames', 'get');
    doc.captureSync();
    add('[0,0,50,50]', '[100,0,50,50]', '[200,0,50,50]');
    doc.captureSync();
    await wait();
    expect(frames, 'the frames, listed once').toHaveBeenCalledOnce();
    vi.restoreAllMocks();
    await expectOneStep();
  });
});
