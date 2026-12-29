import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { EDGELESS_TOOLBAR_WIDGET } from '@labre/affine/widgets/edgeless-toolbar';
import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { snapshotPageState } from '../utils/page-state.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { mountSecondEditor } from '../utils/second-editor.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **An element dragged from the canvas toolbar is dropped in its own editor or
 * nowhere** (side panel hosts, 2026-12-29), with the real mouse.
 *
 * What it would have caught: the drag followed the pointer inside the editor
 * only and dropped on any release, so a shape released over the page editor
 * beside or on top of the canvas was still created, where the pointer had
 * left the canvas.
 */

const SHAPE = 'edgeless-toolbar-shape-draggable .shape.roundedRect svg';
const REFUSED = '[data-testid="edgeless-drag-refused"]';
const OVERLAY = '.edgeless-draggable-control-overlay-mask';
const APP = '[data-canvas-app]';

/** Fractions of the box a move is aimed at. */
type Aim = readonly [fx: number, fy: number];
const ON_SHAPE: Aim = [0.5, 0.2];
const ON_CANVAS: Aim = [0.3, 0.4];
const BESIDE: Aim = [1.15, 0.4];
const STEPS = 4;
/** Over the right part of the 800px canvas, in a 1024px window. */
const PANEL_WIDTH = 500;
const MOUNT_MS = 300;
/** After the 230ms of the ghost's way back. */
const SETTLE_MS = 400;

let edgeless: EdgelessRootBlockComponent;
let cleanup: () => void;
let restorePage: () => void;

beforeEach(async () => {
  restorePage = snapshotPageState();
  cleanup = await setupEditor('edgeless');
  const app = window.editor.parentElement!;
  // Narrower than the window and as high: the right of the page is outside.
  Object.assign(app.style, { width: '800px', height: '700px' });
  app.dataset.canvasApp = '';
  edgeless = getDocRootBlock(doc, editor, 'edgeless');
  doc.resetHistory();
  await wait(MOUNT_MS);
  // The shapes are on a later page of a toolbar this narrow.
  while (!toolbar().querySelector('edgeless-shape-tool-button'))
    await nextTools();
});

afterEach(async () => {
  await pointerUp();
  cleanup();
  restorePage();
});

const toolbar = () =>
  edgeless.widgetComponents[EDGELESS_TOOLBAR_WIDGET]!.shadowRoot!;

async function nextTools() {
  toolbar().querySelector<HTMLElement>('.next .senior-nav-button')!.click();
  await wait(SETTLE_MS);
}

const shapes = () => edgeless.gfx.surface!.getElementsByType('shape');

const pickUp = async () => {
  await pointerMoveTo(SHAPE, ...ON_SHAPE, 1);
  await pointerDown();
};

const settle = () => wait(SETTLE_MS);

function expectCancelled() {
  expect(shapes()).toHaveLength(0);
  expect(doc.canUndo, 'nothing to undo').toBe(false);
  expect(document.querySelector(OVERLAY)).toBeNull();
  expect(document.querySelector(REFUSED)).toBeNull();
}

describe('a shape dragged from the canvas toolbar', () => {
  test('released inside: created, one undo step', async () => {
    await pickUp();
    await pointerMoveTo(APP, ...ON_CANVAS, STEPS);
    expect(document.querySelector(REFUSED)).toBeNull();
    await pointerUp();
    await settle();
    expect(shapes()).toHaveLength(1);
    doc.undo();
    expect(shapes()).toHaveLength(0);
  });

  test('released beside the editor: cancelled, as Escape does', async () => {
    await pickUp();
    await pointerMoveTo(APP, ...ON_CANVAS, STEPS);
    await userEvent.keyboard('{Escape}');
    await settle();
    await pointerUp();
    const afterEscape = edgeless.gfx.tool.currentToolName$.peek();
    expectCancelled();

    await pickUp();
    await pointerMoveTo(APP, ...ON_CANVAS, STEPS);
    await pointerMoveTo(APP, ...BESIDE, STEPS);
    const refused = document.querySelector(REFUSED);
    expect(refused && getComputedStyle(refused).cursor).toBe('not-allowed');
    await pointerUp();
    await settle();
    expectCancelled();
    expect(edgeless.gfx.tool.currentToolName$.peek()).toBe(afterEscape);
  });

  test('out and back in: created, the refusal gone', async () => {
    await pickUp();
    await pointerMoveTo(APP, ...BESIDE, STEPS);
    expect(document.querySelector(REFUSED)).not.toBeNull();
    await pointerMoveTo(APP, ...ON_CANVAS, STEPS);
    expect(document.querySelector(REFUSED)).toBeNull();
    await pointerUp();
    await settle();
    expect(shapes()).toHaveLength(1);
  });

  test('losing focus before the first move abandons the press', async () => {
    await pickUp();
    window.dispatchEvent(new Event('blur'));
    await pointerMoveTo(APP, ...BESIDE, STEPS);
    expectCancelled();
  });

  test('losing focus outside removes the mask even without a mouseup', async () => {
    await pickUp();
    await pointerMoveTo(APP, ...BESIDE, STEPS);
    expect(document.querySelector(REFUSED)).not.toBeNull();
    window.dispatchEvent(new Event('blur'));
    expectCancelled();
  });

  test('released back over the toolbar: cancelled, as before', async () => {
    await pickUp();
    await pointerMoveTo(APP, ...ON_CANVAS, STEPS);
    await pointerMoveTo(SHAPE, ...ON_SHAPE, STEPS);
    expect(document.querySelector(REFUSED)).toBeNull();
    await pointerUp();
    await settle();
    expectCancelled();
  });

  test('released over another editor laid on the canvas: cancelled', async () => {
    const other = window.collection.createDoc('doc:panel').getStore();
    other.load(() => {
      const root = other.addBlock('affine:page', {});
      other.addBlock('affine:surface', {}, root);
      const note = other.addBlock('affine:note', {}, root);
      other.addBlock('affine:paragraph', {}, note);
    });
    const second = await mountSecondEditor(other, 'page', {
      width: PANEL_WIDTH,
    });
    await wait(MOUNT_MS);
    try {
      const over = '[data-testid="side-panel"] editor-host';
      await pickUp();
      await pointerMoveTo(APP, ...ON_CANVAS, STEPS);
      await pointerMoveTo(over, ...ON_CANVAS, STEPS);
      expect(document.querySelector(REFUSED)).not.toBeNull();
      await pointerUp();
      await settle();
      expectCancelled();
    } finally {
      second.unmount();
      other.dispose();
    }
  });
});
