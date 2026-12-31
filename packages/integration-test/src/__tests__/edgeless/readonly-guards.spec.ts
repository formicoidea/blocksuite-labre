import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import {
  coreCommands,
  type EdgelessRootBlockComponent,
} from '@labre/affine/blocks/root';
import {
  DefaultTool,
  EdgelessLegacySlotIdentifier,
} from '@labre/affine/blocks/surface';
import {
  type ConnectorElementModel,
  ConnectorMode,
  type DatabaseBlockModel,
  DefaultTheme,
  type MindmapElementModel,
  type ShapeElementModel,
  ShapeType,
  type TableBlockModel,
} from '@labre/affine/model';
import {
  EditorSettingExtension,
  ToolbarFlag,
  ToolbarRegistryIdentifier,
} from '@labre/affine/shared/services';
import { ConnectorTool } from '@labre/affine-gfx-connector';
import type { ShapeElementView } from '@labre/affine-gfx-shape';
import { Bound } from '@labre/global/gfx';
import { type BlockStdScope, isCommandAvailable } from '@labre/std';
import {
  type GfxController,
  type GfxModel,
  InteractivityIdentifier,
} from '@labre/std/gfx';
import { Text } from '@labre/store';
import { signal } from '@preact/signals-core';
import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as Y from 'yjs';

import { click, drag, wait } from '../utils/common.js';

import { getDocRootBlock } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

/**
 * Surface-element writes go through `store.transact`. `SurfaceBlockModel`
 * itself throws on readonly, but that is a last-ditch exception raised deep in
 * a gesture — several call sites never reach it (they write `xywh` through
 * `@field()` accessors on the element models, or add blocks instead of
 * elements) and the ones that do reach it surface an uncaught error on
 * `window` rather than a clean refusal.
 *
 * One test per plugged site. Each builds its scene while writable, flips the
 * store to readonly, fires the real gesture, and asserts the DOCUMENT did not
 * move — the drag test reads the raw yMap rather than the model, because the
 * model is exactly the layer a stale cache could lie about.
 *
 * Every test here is meant to go red when its guard is removed; the ones whose
 * assertion covers a different guard than their neighbourhood suggests say so
 * in their own comment.
 */

const press = (
  key: string,
  modifiers: { ctrl?: boolean; shift?: boolean } = {}
) =>
  document.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      ctrlKey: modifiers.ctrl ?? false,
      shiftKey: modifiers.shift ?? false,
      bubbles: true,
      cancelable: true,
    })
  );

describe('a readonly document refuses surface writes', () => {
  let service!: EdgelessRootBlockComponent['service'];
  let std!: BlockStdScope;
  let gfx!: GfxController;

  beforeEach(async () => {
    sessionStorage.removeItem('blocksuite:prop:record');
    const cleanup = await setupEditor('edgeless');
    const edgelessRoot = getDocRootBlock(window.doc, window.editor, 'edgeless');
    service = edgelessRoot.service;
    std = edgelessRoot.std;
    gfx = edgelessRoot.gfx;
    // The dispatcher only runs keyDown handlers while active.
    std.event.active = true;
    return cleanup;
  });

  function addShape(shapeType: ShapeType, xywh?: string) {
    const id = gfx.surface!.addElement({ type: 'shape', shapeType, xywh });
    return gfx.getElementById(id) as ShapeElementModel;
  }

  function addMindmap() {
    const id = gfx.surface!.addElement({
      type: 'mindmap',
      children: { text: 'root', children: [{ text: 'leaf' }] },
    });
    return gfx.getElementById(id) as MindmapElementModel;
  }

  /**
   * The stored truth, not the model: `element.xywh` is served by a `@field()`
   * accessor that could in principle be reading a local cache. This reads the
   * Yjs map the document actually round-trips.
   */
  function storedXYWH(id: string) {
    const elements = gfx.surface!.elements.getValue() as Y.Map<Y.Map<unknown>>;
    return elements.get(id)?.get('xywh') as string | undefined;
  }

  /** Model coordinates → a point the host's pointer helpers understand. */
  function hostPoint(modelX: number, modelY: number) {
    const host = window.editor.host!;
    const rect = host.getBoundingClientRect();
    const [viewX, viewY] = gfx.viewport.toViewCoord(modelX, modelY);
    return {
      x: viewX + gfx.viewport.left - rect.x,
      y: viewY + gfx.viewport.top - rect.y,
    };
  }

  function dragOnCanvas(
    from: [number, number],
    to: [number, number],
    steps = 5
  ) {
    drag(window.editor.host!, hostPoint(...from), hostPoint(...to), steps);
  }

  // ---------------------------------------------------------------- mouse

  test('dragging an element moves nothing — read from the yMap', async () => {
    const rect = addShape(ShapeType.Rect, '[0,0,100,100]');
    await wait();
    expect(storedXYWH(rect.id)).toBe('[0,0,100,100]');

    std.store.readonly = true;
    await wait();

    // Straight through the middle of the shape, 120px down: on an editable
    // board this is the single most common whiteboard write there is.
    dragOnCanvas([50, 50], [50, 170]);
    await wait();

    expect(storedXYWH(rect.id)).toBe('[0,0,100,100]');
    expect(rect.xywh).toBe('[0,0,100,100]');
  });

  test('a drag on a readonly board still rubber-band selects', async () => {
    const rect = addShape(ShapeType.Rect, '[100,100,100,100]');
    await wait();

    std.store.readonly = true;
    await wait();

    // From empty canvas, enclosing the shape: navigation, not mutation.
    dragOnCanvas([-40, -40], [400, 400]);
    await wait();

    expect(gfx.selection.selectedIds).toContain(rect.id);
    expect(storedXYWH(rect.id)).toBe('[100,100,100,100]');
  });

  test('the selected rect drops its resize handles when the board turns readonly', async () => {
    const rect = addShape(ShapeType.Rect, '[0,0,100,100]');
    gfx.selection.set({ elements: [rect.id], editing: false });
    await wait();

    const widget = document.querySelector('edgeless-selected-rect');
    const countHandles = () =>
      (widget?.shadowRoot ?? widget)?.querySelectorAll('.handle').length ?? 0;

    // Selected while writable: the 8 handles are there, which is what makes
    // the assertion below meaningful.
    expect(countHandles()).toBe(8);

    std.store.readonly = true;
    await wait();

    expect(countHandles()).toBe(0);
  });

  test('a selected connector loses its end and midpoint handles when the board turns readonly', async () => {
    // #855: the handle's drags write `source` / `target` /
    // `curveControlPoint` through `@field()` setters that do not check
    // readonly themselves, so the handle must not be there to press.
    const id = gfx.surface!.addElement({
      type: 'connector',
      source: { position: [0, 0] },
      target: { position: [200, 0] },
    });
    gfx.selection.set({ elements: [id], editing: false });
    await wait();

    const widget = document.querySelector('edgeless-selected-rect');
    const handleCount = () =>
      (widget?.shadowRoot ?? widget)?.querySelectorAll(
        'edgeless-connector-handle'
      ).length ?? 0;

    // Control: selected while writable, the handle is there.
    expect(handleCount()).toBe(1);

    std.store.readonly = true;
    await wait();
    expect(handleCount()).toBe(0);

    std.store.readonly = false;
    await wait();
    expect(handleCount()).toBe(1);
  });

  // ------------------------------------------------------------- keyboard

  /**
   * Every creation tool a keystroke can arm, with the tool name it arms.
   * `s` is the important one: it is NOT bound by
   * `EdgelessPageKeyboardManager`. `shape-draggable.ts` binds it globally onto
   * the toolbar mixin, which exposes `ToolController.setTool` directly — which
   * is why the guard sits on the controller and not on any keyboard manager.
   *
   * `Shift-p` (highlighter) is absent on purpose: with a synthetic
   * `KeyboardEvent` the keymap's no-shift fallback re-runs the plain `p`
   * handler and arms the brush instead, so the control below could not hold.
   * A harness limitation, not a gap in the guard — `HighlighterTool` goes
   * through the same `setTool` bottleneck as every other tool here.
   */
  const CREATION_SHORTCUTS = [
    ['p', {}, 'brush'],
    ['c', {}, 'connector'],
    ['t', {}, 'text'],
    ['n', {}, 'affine:note'],
    ['f', {}, 'frame'],
    ['e', {}, 'eraser'],
    ['s', {}, 'shape'],
  ] as const;

  test('creation-tool shortcuts arm nothing and raise nothing on window', async () => {
    // Control first, on a writable board — and it doubles as the proof that
    // every key below is really wired in this harness. Without it, a shortcut
    // that simply never fires would make the readonly assertions vacuous.
    for (const [key, modifiers, toolName] of CREATION_SHORTCUTS) {
      press(key, modifiers);
      await wait();
      expect(gfx.tool.currentToolName$.peek()).toBe(toolName);
      press('v');
      await wait();
    }

    const errors: string[] = [];
    const onError = (e: ErrorEvent) => errors.push(String(e.message));
    const onRejection = (e: PromiseRejectionEvent) =>
      errors.push(String(e.reason));
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);

    const before = gfx.surface!.elementModels.length;
    std.store.readonly = true;
    await wait();

    for (const [key, modifiers] of CREATION_SHORTCUTS) {
      press(key, modifiers);
      await wait();
      // Each of these tools writes on its FIRST drag, straight through
      // `surface.addElement` / `store.addBlock` — outside the crud layer.
      dragOnCanvas([10, 10], [200, 200]);
      await wait();
      expect(gfx.tool.currentToolName$.peek()).toBe('default');
    }

    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);

    expect(errors).toEqual([]);
    expect(gfx.surface!.elementModels.length).toBe(before);
  });

  test('navigation-tool shortcuts still switch tools on a readonly board', async () => {
    std.store.readonly = true;
    await wait();

    press('h');
    await wait();
    expect(gfx.tool.currentToolName$.peek()).toBe('pan');

    press('v');
    await wait();
    expect(gfx.tool.currentToolName$.peek()).toBe('default');
  });

  test('mod+y (apply last style) repaints nothing — and falls through', async () => {
    const rect = addShape(ShapeType.Rect);
    const ellipse = addShape(ShapeType.Ellipse);
    service.crud.updateElement(rect.id, {
      fillColor: DefaultTheme.FillColorShortMap.Orange,
    });
    const before = ellipse.fillColor;
    expect(before).not.toBe(DefaultTheme.FillColorShortMap.Orange);

    gfx.selection.set({ elements: [ellipse.id], editing: false });
    const applyLastStyle = coreCommands.find(c => c.id === 'applyLastStyle')!;
    // Writable: the gesture has work to do, so the shortcut CONSUMES Mod+Y.
    // Without this control the assertion below would hold for a scene where
    // there was simply nothing to repaint.
    expect(
      isCommandAvailable(std, applyLastStyle) &&
        applyLastStyle.when!(std) === true
    ).toBe(true);

    std.store.readonly = true;
    press('y', { ctrl: true });
    await wait();

    expect(ellipse.fillColor).toBe(before);
    // The distinct guarantee of the `lastStyleTargets` guard, which the "no
    // repaint" assertion above cannot see (crud would refuse anyway): `when`
    // goes false, so the keystroke is NOT consumed and stays available to the
    // `redo-windows` alias that shares Mod+Y on Windows and Linux.
    expect(applyLastStyle.when!(std)).toBe(false);
  });

  test('arrow keys move nothing', async () => {
    const rect = addShape(ShapeType.Rect);
    const before = rect.xywh;

    gfx.selection.set({ elements: [rect.id], editing: false });
    std.store.readonly = true;
    press('ArrowRight');
    press('ArrowDown', { shift: true });
    await wait();

    expect(rect.xywh).toBe(before);
  });

  test('backspace deletes nothing', async () => {
    const rect = addShape(ShapeType.Rect);

    gfx.selection.set({ elements: [rect.id], editing: false });
    std.store.readonly = true;
    press('Backspace');
    await wait();

    expect(gfx.getElementById(rect.id)).not.toBeNull();
  });

  test('typing on a mindmap node rewrites nothing', async () => {
    const mindmap = addMindmap();
    await wait();
    const node = mindmap.tree.element as ShapeElementModel;
    const before = node.text!.toString();

    gfx.selection.set({ elements: [node.id], editing: false });
    std.store.readonly = true;
    // 'a' goes through the generic keyDown listener, 'v' through the wrapped
    // single-letter hotkeys — two distinct write sites, both plugged.
    press('a');
    press('v');
    await wait();

    expect(node.text!.toString()).toBe(before);
  });

  test('enter and tab on a mindmap node add no node', async () => {
    const mindmap = addMindmap();
    await wait();
    const count = gfx.surface!.elementModels.length;

    gfx.selection.set({ elements: [mindmap.tree.element.id], editing: false });
    std.store.readonly = true;
    press('Enter');
    press('Tab');
    await wait();

    expect(gfx.surface!.elementModels.length).toBe(count);
  });

  test('mod+g groups nothing — and orphans nothing out of a parent group', async () => {
    // The elements MUST already live in a parent group, otherwise
    // `createGroupFromSelectedCommand` takes the `parent === null` branch and
    // the `removeChild` calls this test exists for never run.
    const a = addShape(ShapeType.Rect);
    const b = addShape(ShapeType.Ellipse);
    const parentId = gfx.surface!.addElement({
      type: 'group',
      children: { [a.id]: true, [b.id]: true },
    });
    await wait();
    expect(a.group?.id).toBe(parentId);

    gfx.selection.set({ elements: [a.id, b.id], editing: false });
    std.store.readonly = true;
    press('g', { ctrl: true });
    await wait();

    // No new group…
    expect(service.surface.getElementsByType('group').length).toBe(1);
    // …and, more importantly, the two children are still in the old one.
    // Without the guard, `parent.removeChild` runs, `crud.addElement` then
    // refuses, and both elements come out orphaned.
    expect(a.group?.id).toBe(parentId);
    expect(b.group?.id).toBe(parentId);
  });

  test('shift+mod+g ungroups nothing', async () => {
    const a = addShape(ShapeType.Rect);
    const b = addShape(ShapeType.Ellipse);
    const groupId = gfx.surface!.addElement({
      type: 'group',
      children: { [a.id]: true, [b.id]: true },
    });
    await wait();

    gfx.selection.set({ elements: [groupId], editing: false });
    std.store.readonly = true;
    press('g', { ctrl: true, shift: true });
    await wait();

    expect(gfx.getElementById(groupId)).not.toBeNull();
    expect(a.group?.id).toBe(groupId);
  });

  // ------------------------------------------------------------------ API

  test('the crud layer itself refuses every write', async () => {
    const rect = addShape(ShapeType.Rect);
    const before = rect.fillColor;
    std.store.readonly = true;

    service.crud.updateElement(rect.id, {
      fillColor: DefaultTheme.FillColorShortMap.Orange,
    });
    expect(rect.fillColor).toBe(before);

    expect(service.crud.addElement('shape', {})).toBeUndefined();

    service.crud.deleteElements([rect]);
    service.crud.removeElement(rect.id);
    expect(gfx.getElementById(rect.id)).not.toBeNull();
  });

  test('the service exposes a parallel element API, guarded the same way', async () => {
    const rect = addShape(ShapeType.Rect);
    const index = rect.index;
    std.store.readonly = true;

    service.removeElement(rect.id);
    service.reorderElement(rect, 'front');

    expect(gfx.getElementById(rect.id)).not.toBeNull();
    expect(rect.index).toBe(index);
  });

  test('a drag attempted DURING readonly leaves nothing broken behind', async () => {
    // The case the plain on → off cycle below misses: the refusal must not
    // leave the tool holding half-initialized drag state. A short-circuit in
    // `DefaultTool.dragStart` did exactly that — once readonly was lifted the
    // board no longer selected on click, and no longer moved on drag.
    const rect = addShape(ShapeType.Rect, '[0,0,100,100]');
    await wait();

    std.store.readonly = true;
    await wait();
    dragOnCanvas([50, 50], [50, 170]);
    await wait();
    expect(storedXYWH(rect.id)).toBe('[0,0,100,100]');

    std.store.readonly = false;
    await wait();

    // The FIRST click must select — the reported symptom was that it took two.
    click(window.editor.host!, hostPoint(50, 50));
    await wait();
    expect(gfx.selection.selectedIds).toContain(rect.id);

    // …and the same gesture that was refused a moment ago must now move it.
    dragOnCanvas([50, 50], [50, 170]);
    await wait();
    expect(storedXYWH(rect.id)).toBe('[0,120,100,100]');
  });

  test('readonly on → off gives the whole document back', async () => {
    const rect = addShape(ShapeType.Rect, '[0,0,100,100]');
    gfx.selection.set({ elements: [rect.id], editing: false });
    await wait();

    std.store.readonly = true;
    await wait();
    service.crud.updateElement(rect.id, {
      fillColor: DefaultTheme.FillColorShortMap.Orange,
    });
    expect(rect.fillColor).not.toBe(DefaultTheme.FillColorShortMap.Orange);

    std.store.readonly = false;
    await wait();

    // crud writes again…
    service.crud.updateElement(rect.id, {
      fillColor: DefaultTheme.FillColorShortMap.Orange,
    });
    expect(rect.fillColor).toBe(DefaultTheme.FillColorShortMap.Orange);

    // …the handles are back…
    const widget = document.querySelector('edgeless-selected-rect');
    expect(
      (widget?.shadowRoot ?? widget)?.querySelectorAll('.handle').length
    ).toBe(8);

    // …tools arm again…
    press('p');
    await wait();
    expect(gfx.tool.currentToolName$.peek()).toBe('brush');
    press('v');
    await wait();

    // …and the mouse moves elements again.
    gfx.selection.set({ elements: [rect.id], editing: false });
    await wait();
    dragOnCanvas([50, 50], [50, 170]);
    await wait();
    expect(storedXYWH(rect.id)).not.toBe('[0,0,100,100]');

    // Adding elements works too.
    expect(service.crud.addElement('shape', {})).toBeTypeOf('string');
  });

  afterEach(() => {
    std.store.readonly = false;
  });
});

/**
 * **Locked before the gesture, or while it runs.**
 *
 * A host locks a page at any moment: a paste that awaits a file, a drag held
 * over the canvas, an editor open on a shape. Several paths checked the rights
 * on entry only, or never: the drop of a canvas selection and a mind map node
 * detached mid-drag logged « Cannot add element in readonly mode », a shape
 * dragged when the lock fell was moved in the document all the same, and a
 * shape's text or a database title went on being typed into. Nothing may be
 * written, no history step added, nothing logged as an error, and the next
 * gesture works once the page is unlocked.
 */
describe('a page locked before or during a gesture', () => {
  let edgeless!: EdgelessRootBlockComponent;

  const stored = () => String(Y.encodeStateAsUpdate(doc.spaceDoc));
  const steps = () => doc.history.undoManager.undoStack.length;
  const lock = () => {
    doc.readonly = true;
  };

  afterEach(() => vi.restoreAllMocks());

  /** Runs `gesture`, which locks the page, and holds what a refusal owes. */
  async function refused(gesture: () => unknown) {
    const errors: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    });
    const onError = (event: ErrorEvent) => errors.push(event.message);
    window.addEventListener('error', onError);
    const before = { document: stored(), steps: steps() };
    await gesture();
    await wait(200);
    window.removeEventListener('error', onError);
    expect(doc.readonly).toBe(true);
    expect(errors).toEqual([]);
    expect(steps(), 'history').toBe(before.steps);
    expect(stored() === before.document, 'document unchanged').toBe(true);
  }

  function clipboard(
    type: 'paste' | 'cut',
    data: Record<string, string> = {},
    target: EventTarget = document
  ) {
    const clipboardData = new DataTransfer();
    for (const [mime, value] of Object.entries(data)) {
      clipboardData.setData(mime, value);
    }
    target.dispatchEvent(
      new ClipboardEvent(type, {
        clipboardData,
        bubbles: true,
        cancelable: true,
        composed: true,
      })
    );
  }
  const text = (value: string) => ({ 'text/plain': value });
  const caret = () => document.getSelection()!.anchorNode!.parentElement!;

  describe('on the canvas', () => {
    beforeEach(async () => {
      const cleanup = await setupEditor('edgeless', [
        // The drag image reads the editor settings.
        EditorSettingExtension({ setting$: signal({}) }),
      ]);
      edgeless = getDocRootBlock(doc, window.editor, 'edgeless');
      edgeless.std.event.active = true;
      window.editor.parentElement!.style.height = '700px';
      await wait(50);
      return cleanup;
    });

    /** Move the real mouse over a point of the model. */
    async function mouseAt(x: number, y: number) {
      const host = edgeless.std.host;
      host.dataset.gestureHost = 'current';
      const rect = host.getBoundingClientRect();
      const { viewport } = edgeless.gfx;
      const [viewX, viewY] = viewport.toViewCoord(x, y);
      await pointerMoveTo(
        '[data-gesture-host="current"]',
        (viewX + viewport.left - rect.x) / rect.width,
        (viewY + viewport.top - rect.y) / rect.height
      );
    }

    /** Drag from a point to another; `held` runs before the release. */
    async function drag(
      from: [number, number],
      to: [number, number],
      held?: () => void
    ) {
      await mouseAt(...from);
      await pointerDown();
      await mouseAt((from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
      held?.();
      await mouseAt(...to);
      await pointerUp();
      await wait(50);
    }

    const shape = (xywh = '[0,0,100,100]') =>
      edgeless.gfx.surface!.addElement({
        type: 'shape',
        shapeType: ShapeType.Rect,
        xywh,
      });

    async function show(ids: string[], center: [number, number]) {
      edgeless.gfx.tool.setTool(DefaultTool);
      edgeless.gfx.viewport.setViewport(1, center);
      edgeless.gfx.selection.set({ elements: ids, editing: false });
      await wait(100);
    }

    test.each([
      ['text', 'one\ntwo', 'affine:note'],
      ['a link', 'https://example.com/a', 'affine:bookmark'],
    ])('pasting %s', async (_, value, flavour) => {
      await refused(async () => {
        lock();
        await wait(20);
        clipboard('paste', text(value));
      });
      expect(doc.getModelsByFlavour(flavour)).toHaveLength(0);

      doc.readonly = false;
      clipboard('paste', text(value));
      await wait(200);
      expect(doc.getModelsByFlavour(flavour)).toHaveLength(1);
    });

    /** Every tool that creates or erases, as the toolbar arms it. */
    const CREATION_TOOLS: [string, Record<string, unknown>][] = [
      ['shape', { shapeName: ShapeType.Rect }],
      ['polygon', { shapeName: ShapeType.Polygon }],
      ['connector', { mode: ConnectorMode.Straight }],
      ['brush', {}],
      ['highlighter', {}],
      ['eraser', {}],
      ['text', {}],
      ['frame', {}],
      [
        'affine:note',
        { childFlavour: 'affine:paragraph', childType: 'text', tip: 'Text' },
      ],
    ];
    const arm = (toolName: string, options: Record<string, unknown>) => {
      const { tool } = edgeless.gfx;
      tool.setTool({ toolName } as never, options as never);
      expect(tool.currentToolName$.peek()).toBe(toolName);
    };

    describe.each(CREATION_TOOLS)('the %s tool', (toolName, options) => {
      beforeEach(async () => {
        // Something to erase, away from the drawings.
        shape('[0,0,100,100]');
        await show([], [0, 0]);
      });

      test('clicked on a page locked since it was armed', async () => {
        arm(toolName, options);
        await mouseAt(-100, -100);
        await refused(async () => {
          lock();
          expect(edgeless.gfx.tool.currentToolName$.peek()).toBe('default');
          await mouseAt(-90, -90);
          await pointerDown();
          await pointerUp();
        });
      });

      test('dragged on a page locked since it was armed', async () => {
        arm(toolName, options);
        await refused(async () => {
          lock();
          await drag([-100, -100], [50, 50]);
        });
      });

      test('released on a page locked during the drag', async () => {
        arm(toolName, options);
        await mouseAt(-100, -100);
        await pointerDown();
        await mouseAt(30, 30);
        await wait(20);
        await refused(async () => {
          lock();
          await mouseAt(50, 50);
          await pointerUp();
        });
        const { tool } = edgeless.gfx;
        expect(tool.currentToolName$.peek()).toBe('default');
        // Nothing left half erased.
        expect(edgeless.gfx.surface!.elementModels[0]!.opacity).toBe(1);

        doc.readonly = false;
        await wait(20);
        // A whole drawing or none: a shape too flat to be seen cannot be found.
        const { surface } = edgeless.gfx;
        for (const { xywh, elementBound: box } of surface!.elementModels) {
          expect(Math.max(box.w, box.h), xywh).toBeGreaterThan(0);
        }
        if (toolName === 'shape') {
          expect(surface!.elementModels).toHaveLength(1);
        }
        expect(surface!.localElementModels.size).toBe(0);

        const before = stored();
        arm(toolName, options);
        if (toolName === 'polygon' || toolName === 'text') {
          for (const [x, y] of [
            [-300, -200],
            [-200, -200],
            [-200, -100],
          ]) {
            await mouseAt(x!, y!);
            await pointerDown();
            await pointerUp();
          }
          press('Enter');
        } else {
          await drag([-100, -100], [50, 50]);
        }
        await wait(50);
        expect(stored() === before, 'the tool works again').toBe(false);
      });
    });

    test('a connector pulled from a shape, before its target is chosen', async () => {
      const id = shape();
      await show([], [0, 0]);
      const { gfx } = edgeless;
      arm('connector', { mode: ConnectorMode.Straight });
      const connector = gfx.tool.get(ConnectorTool);
      connector.quickConnect(
        gfx.viewport.toViewCoord(100, 50),
        gfx.getElementById(id) as GfxModel
      );
      await wait(20);
      await refused(async () => {
        lock();
        await mouseAt(200, 200);
      });
      expect(gfx.tool.currentToolName$.peek()).toBe('default');
    });

    test('cutting, locked while the clipboard is written', async () => {
      const write = vi
        .spyOn(navigator.clipboard, 'write')
        .mockImplementation(() => new Promise(done => setTimeout(done, 50)));
      const id = shape();
      await show([id], [50, 50]);
      await refused(() => {
        clipboard('cut');
        lock();
      });
      expect(write).toHaveBeenCalled();
      expect(edgeless.gfx.getElementById(id)).not.toBeNull();
    });

    test.each([
      ['a shape', () => shape()],
      [
        'a note',
        () => {
          const id = doc.addBlock(
            'affine:note',
            { xywh: '[0,0,100,100]' },
            doc.root!
          );
          doc.addBlock('affine:paragraph', {}, id);
          return id;
        },
      ],
    ])('dragging %s: it goes back where it was', async (_, add) => {
      const id = add();
      await show([id], [100, 100]);
      doc.captureSync();
      const corner = () => {
        const { x, y } = (edgeless.gfx.getElementById(id) as GfxModel)
          .elementBound;
        return [x, y];
      };

      await refused(() => drag([50, 90], [130, 170], lock));
      expect(corner()).toEqual([0, 0]);

      doc.readonly = false;
      await show([id], [100, 100]);
      await drag([50, 90], [130, 170]);
      expect(corner()).toEqual([80, 80]);
    });

    test('dragging the corner of a polygon a connector is tied to', async () => {
      const { gfx } = edgeless;
      const surface = gfx.surface!;
      const id = surface.addElement({
        type: 'shape',
        shapeType: ShapeType.Polygon,
        vertices: [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        xywh: '[0,0,200,200]',
      });
      const connectorId = surface.addElement({
        type: 'connector',
        // Under the polygon, or it takes the press on their common point.
        index: 'Zz',
        source: { position: [400, 200] },
        target: { id, position: [1, 1] },
      });
      await show([id], [150, 100]);
      (gfx.view.get(id) as ShapeElementView).enterVertexEditingMode();
      await mouseAt(197, 197);
      await pointerDown();
      await mouseAt(150, 170);
      await mouseAt(100, 140);
      await wait(20);
      const { target } = gfx.getElementById(
        connectorId
      ) as ConnectorElementModel;
      expect(target.position, 'the connector follows').not.toEqual([1, 1]);

      await refused(async () => {
        lock();
        await pointerUp();
      });
    });

    describe('dragging the handles of a selection, then moving on', () => {
      /** Two shapes and the connector between them, which resizes with them. */
      async function tied(mode = ConnectorMode.Straight) {
        const a = shape('[0,0,50,50]');
        const b = shape('[150,100,50,50]');
        const connector = edgeless.gfx.surface!.addElement({
          type: 'connector',
          mode,
          source: { id: a },
          target: { id: b },
        });
        await wait(20);
        return [a, b, connector];
      }

      test.each(['resize', 'rotate'] as const)('%s', async gesture => {
        const { gfx, std } = edgeless;
        const ids = await tied();
        await show(ids, [100, 75]);
        const boxes = () =>
          ids.map(id => (gfx.getElementById(id) as GfxModel).xywh);
        const before = boxes();
        const drags = async (held?: () => void) => {
          const interactivity = std.get(InteractivityIdentifier);
          const elements = ids.map(id => gfx.getElementById(id) as GfxModel);
          await mouseAt(200, 150);
          const [x, y] = gfx.viewport.toViewCoord(200, 150);
          const event = new PointerEvent('pointerdown', {
            clientX: x + gfx.viewport.left,
            clientY: y + gfx.viewport.top,
          });
          if (gesture === 'resize') {
            interactivity.handleElementResize({
              elements,
              handle: 'bottom-right',
              event,
            });
          } else {
            interactivity.handleElementRotate({ elements, event });
          }
          await mouseAt(230, 180);
          held?.();
          await mouseAt(260, 230);
          await pointerDown();
          await pointerUp();
          await wait(50);
        };
        await refused(() => drags(lock));
        expect(boxes()).toEqual(before);
        expect(interactionOf(), 'the gesture is over').toBeNull();

        doc.readonly = false;
        await show(ids, [100, 75]);
        await drags();
        expect(boxes()).not.toEqual(before);
      });

      const interactionOf = () =>
        edgeless.std.get(InteractivityIdentifier).activeInteraction$.peek();

      test.each([
        ['an end', '.line-end'],
        ['the middle of a curve', '.curve-midpoint'],
      ])('%s of a connector', async (_, selector) => {
        const [, , id] = await tied(ConnectorMode.Curve);
        await show([id!], [100, 75]);
        const slots = edgeless.std.get(EdgelessLegacySlotIdentifier);
        const open: string[] = [];
        const listening = [
          slots.elementResizeStart.subscribe(() => open.push('start')),
          slots.elementResizeEnd.subscribe(() => open.push('end')),
        ];
        const press = async () => {
          await pointerMoveTo(selector, 0.5, 0.5);
          await pointerDown();
        };
        await press();
        await mouseAt(120, 200);
        await refused(async () => {
          lock();
          await mouseAt(160, 260);
          await pointerUp();
        });
        expect(open).toEqual(['start', 'end']);

        doc.readonly = false;
        await show([id!], [100, 75]);
        const before = stored();
        await press();
        await mouseAt(60, 220);
        await pointerUp();
        expect(open).toEqual(['start', 'end', 'start', 'end']);
        expect(stored() === before, 'the handle works again').toBe(false);
        listening.forEach(each => each.unsubscribe());
      });
    });

    describe('the floating toolbar comes back once released', () => {
      const flags = () => edgeless.std.get(ToolbarRegistryIdentifier).flags;
      const open = () =>
        document
          .querySelector('affine-toolbar-widget')!
          .shadowRoot!.querySelector('editor-toolbar')!
          .hasAttribute('data-open');

      test.each([
        ['an auto-complete arrow', '.edgeless-auto-complete-arrow'],
        ['a corner', '.handle[aria-label="bottom-right"] .resize'],
        ['a rotation handle', '.handle[aria-label="bottom-right"] .rotate'],
        ['the shape itself', null],
      ])('dragging %s', async (_, selector) => {
        const id = shape();
        await show([id], [100, 100]);
        await vi.waitFor(() => expect(open()).toBe(true));

        if (selector) await pointerMoveTo(selector, 0.5, 0.5);
        else await mouseAt(50, 90);
        await pointerDown();
        await mouseAt(160, 160);
        await mouseAt(180, 180);
        expect(flags().contains(ToolbarFlag.Hiding), 'hidden').toBe(true);

        lock();
        await wait(50);
        await pointerUp();
        await wait(50);
        expect(flags().contains(ToolbarFlag.Hiding), 'hidden').toBe(false);

        doc.readonly = false;
        await show([], [100, 100]);
        await show([id], [100, 100]);
        await vi.waitFor(() => expect(open()).toBe(true));
      });
    });

    test.each([
      ['out of its map', false],
      ['under its sibling', true],
    ])('dragging a mind map node %s', async (_, reorder) => {
      const { gfx } = edgeless;
      const id = gfx.surface!.addElement({
        type: 'mindmap',
        children: { text: 'root', children: [{ text: 'a' }, { text: 'b' }] },
      });
      await wait(50);
      const mindmap = gfx.getElementById(id) as MindmapElementModel;
      const node = mindmap.tree.children[0].element;
      const [x, y] = node.elementBound.center;
      const { xywh } = node;
      const sibling = mindmap.tree.children[1].element.elementBound.center;
      const to: [number, number] = reorder
        ? [sibling[0], sibling[1] + 15]
        : [x + 100, y + 220];
      await show([node.id], [x, y]);
      doc.captureSync();

      await refused(() => drag([x, y], to, lock));
      expect(node.xywh).toBe(xywh);
      expect(mindmap.tree.children[0].element).toBe(node);
      expect(mindmap.tree.children).toHaveLength(2);
      expect(gfx.surface!.getElementsByType('mindmap')).toHaveLength(1);
    });

    test('importing a mind map, locked in the file dialog', async () => {
      // The harness is too narrow for the toolbar to draw this button: its menu
      // is stood in for by the object the button hands the import to.
      const menu = {} as { onImportMindMap(bound: Bound): Promise<void> };
      const button = Object.assign(
        document.createElement('edgeless-mindmap-tool-button'),
        {
          edgeless,
          tryDisposePopper: () => false,
          createPopper: () => ({ element: menu }),
        }
      ) as unknown as { _toggleMenu(): void };
      button._toggleMenu();
      vi.spyOn(HTMLInputElement.prototype, 'showPicker').mockImplementation(
        function (this: HTMLInputElement) {
          lock();
          const picked = new DataTransfer();
          picked.items.add(
            new File(['<map><node TEXT="root"/></map>'], 'map.mm')
          );
          this.files = picked.files;
          this.dispatchEvent(new Event('change'));
        }
      );

      await refused(() => menu.onImportMindMap(new Bound(0, 0, 100, 100)));
      expect(edgeless.gfx.surface!.getElementsByType('mindmap')).toEqual([]);
    });

    /** What dragging a canvas selection of another document hands over. */
    const otherCanvas = () => ({
      from: { docId: 'other' },
      bsEntity: {
        type: 'blocks',
        fromMode: 'gfx',
        modelIds: ['other-shape'],
        snapshot: {
          type: 'slice',
          workspaceId: 'other',
          pageId: 'other',
          content: [
            {
              type: 'block',
              id: 'other-note',
              flavour: 'affine:note',
              version: 1,
              props: { xywh: '[0,0,300,100]', index: 'a0' },
              children: [],
            },
            {
              type: 'block',
              id: 'other-surface',
              flavour: 'affine:surface',
              version: 5,
              props: {
                elements: {
                  'other-shape': {
                    id: 'other-shape',
                    type: 'shape',
                    shapeType: 'rect',
                    xywh: '[0,0,100,100]',
                    index: 'a1',
                  },
                },
              },
              children: [],
            },
          ],
        },
      },
    });
    const drop = () => {
      const handle = edgeless.widgetComponents[
        'affine-drag-handle-widget'
      ] as unknown as {
        _dragEventWatcher: { _onDrop(...args: unknown[]): void };
      };
      // The watcher and not the mouse: the payload comes from another editor.
      handle._dragEventWatcher._onDrop(
        edgeless,
        otherCanvas(),
        {},
        { x: 300, y: 200 }
      );
    };

    test.each([
      ['before', () => (lock(), drop())],
      ['while its blocks are converted', () => (drop(), lock())],
    ])('dropping a canvas selection, locked %s', async (_, gesture) => {
      await refused(gesture);
      expect(edgeless.gfx.surface!.elementModels).toHaveLength(0);

      doc.readonly = false;
      drop();
      await wait(200);
      expect(edgeless.gfx.surface!.elementModels).toHaveLength(1);
      expect(doc.getModelsByFlavour('affine:note')).toHaveLength(1);
    });

    test("dragging a block out of its note, by the block's handle", async () => {
      const noteId = doc.addBlock(
        'affine:note',
        { xywh: '[0,0,400,200]' },
        doc.root!
      );
      doc.addBlock('affine:paragraph', { text: new Text('stays') }, noteId);
      const blockId = doc.addBlock(
        'affine:paragraph',
        { text: new Text('dragged') },
        noteId
      );
      await show([noteId], [400, 100]);
      edgeless.gfx.selection.set({ elements: [noteId], editing: true });
      await wait(100);
      const handle = edgeless.widgetComponents[
        'affine-drag-handle-widget'
      ] as unknown as { anchorBlockId: { peek(): string | null } };
      // The handle follows the hovered block a frame or two late.
      for (let tries = 0; tries < 10; tries++) {
        const at = 0.4 + tries * 0.02;
        await pointerMoveTo(`[data-block-id="${blockId}"]`, at, 0.5, 3);
        await wait(100);
        if (handle.anchorBlockId.peek() === blockId) break;
      }
      await pointerMoveTo('.affine-drag-handle-grabber', 0.5, 0.5, 3);
      await wait(50);
      await pointerDown();
      await mouseAt(600, 100);
      await wait(50);

      await refused(async () => {
        lock();
        await pointerUp();
      });
      expect(doc.getModelsByFlavour('affine:note')).toHaveLength(1);
    });

    test("typing and pasting in a shape's text", async () => {
      const id = shape('[0,0,200,100]');
      await show([], [100, 50]);
      const [x, y] = edgeless.gfx.viewport.toViewCoord(100, 50);
      await userEvent.dblClick(edgeless, { position: { x, y } });
      await wait(200);
      await userEvent.keyboard('typed');
      const model = edgeless.gfx.getElementById(id) as ShapeElementModel;
      expect(model.text!.toString()).toBe('typed');

      await refused(async () => {
        const at = caret();
        lock();
        clipboard('paste', text('pasted'), at);
        await userEvent.keyboard('more');
      });
      expect(model.text!.toString()).toBe('typed');
    });
  });

  describe('in a block of the page', () => {
    let noteId!: string;

    beforeEach(async () => {
      const cleanup = await setupEditor('page');
      noteId = doc.addBlock('affine:note', {}, doc.root!);
      return cleanup;
    });

    test('pasting and cutting over cells of a table', async () => {
      const write = vi
        .spyOn(navigator.clipboard, 'write')
        .mockResolvedValue(undefined);
      const id = doc.addBlock(
        'affine:table',
        {
          rows: { r0: { rowId: 'r0', order: 'a0' } },
          columns: {
            c0: { columnId: 'c0', order: 'a0' },
            c1: { columnId: 'c1', order: 'a1' },
          },
          cells: {
            'r0:c0': { text: new Text('a') },
            'r0:c1': { text: new Text('b') },
          },
        },
        noteId
      );
      await wait(150);
      const cell = document.querySelector('affine-table-cell')!;
      await userEvent.click(cell);
      const table = document.querySelector(
        'affine-table'
      ) as unknown as HTMLElement & {
        selectionController: { setSelected(selection: unknown): void };
      };
      table.selectionController.setSelected({
        type: 'area',
        rowStartIndex: 0,
        rowEndIndex: 0,
        columnStartIndex: 0,
        columnEndIndex: 1,
      });
      await wait(100);
      const cells = () => {
        const { props } = doc.getModelById(id) as TableBlockModel;
        return ['r0:c0', 'r0:c1'].map(key => props.cells[key]!.text.toString());
      };

      await refused(async () => {
        lock();
        await wait(20);
        clipboard('paste', text('X\tY'), cell);
        clipboard('cut', {}, cell);
      });
      expect(cells()).toEqual(['a', 'b']);
      // The cut still copies.
      expect(write).toHaveBeenCalled();

      doc.readonly = false;
      await wait(20);
      clipboard('paste', text('X\tY'), cell);
      await wait(50);
      expect(cells()).toEqual(['X', 'Y']);
    });

    test('typing, pasting and undoing in a database title', async () => {
      const databaseId = doc.addBlock(
        'affine:database',
        { columns: [], title: new Text('Plan') },
        noteId
      );
      const rowId = doc.addBlock(
        'affine:paragraph',
        { text: new Text('Alpha') },
        databaseId
      );
      new DatabaseBlockDataSource(
        doc.getModelById(databaseId) as DatabaseBlockModel
      ).viewManager.viewAdd('table');
      await wait(300);
      const tag = 'data-view-header-area-text';
      await userEvent.click(document.querySelector(tag)!);
      await wait(150);
      if (!document.querySelector(tag)!.contains(document.activeElement)) {
        await userEvent.keyboard('{Enter}');
        await wait(150);
      }
      await userEvent.keyboard('!');
      const title = () => doc.getModelById(rowId)!.text!.toString();
      expect(title()).toBe('Alpha!');

      await refused(async () => {
        const at = caret();
        lock();
        await wait(20);
        clipboard('paste', text('pasted'), at);
        await userEvent.keyboard('more');
        await userEvent.keyboard('{Control>}z{/Control}');
      });
      expect(title()).toBe('Alpha!');
    });

    test('pasting over a selection in a code block', async () => {
      const id = doc.addBlock(
        'affine:code',
        { text: new Text('const a') },
        noteId
      );
      await wait(300);
      await userEvent.click(
        document.querySelector(`[data-block-id="${id}"] rich-text`)!
      );
      await wait(150);
      await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
      await wait(20);
      await refused(async () => {
        const at = caret();
        lock();
        await wait(20);
        clipboard('paste', text('pasted'), at);
      });
      expect(doc.getModelById(id)!.text!.toString()).toBe('const a');
    });
  });
});
