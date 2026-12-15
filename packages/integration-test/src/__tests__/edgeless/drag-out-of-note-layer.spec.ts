/**
 * A block dragged out of a note onto the canvas lands in a new note in the
 * viewer's ACTIVE layer, on top of the stack (ADR 0031 §6, #883).
 *
 * The drag handle wraps a dropped text block in a note it creates with
 * `store.addSiblingBlocks` (`drag-event-watcher.ts`, `_dropAsGfxBlock`), which
 * wrote an `xywh` and nothing else: the note fell in the default layer
 * whatever layer was active, at the schema's index `a0`, under everything the
 * canvas held. Every other creation site stamps both. A canvas block (an
 * image) dragged out of its note is moved onto the surface by the same drop,
 * through a transformer job that had no layer middleware: it stayed in the
 * default layer too. A real mouse drives the real drag handle here, because
 * the drop path is only reached through the native drag-and-drop the handle
 * starts.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { CanvasActiveLayer, DefaultTool } from '@labre/affine/blocks/surface';
import type { NoteBlockModel } from '@labre/affine/model';
import { EditorSettingExtension } from '@labre/affine/shared/services';
import { Text } from '@labre/store';
import { signal } from '@preact/signals-core';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

describe('dragging a block out of a note onto the canvas', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    // The drag image reads the editor settings, which the harness does not
    // provide by default.
    const cleanup = await setupEditor('edgeless', [
      EditorSettingExtension({ setting$: signal({}) }),
    ]);
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    edgeless.std.event.active = true;
    return cleanup;
  });

  /**
   * A note holding the blocks `fill` adds, under an active user layer, in
   * editing so that hovering a block shows its drag handle.
   */
  async function noteInEditing(fill: (noteId: string) => void) {
    const store = window.doc;
    const gfx = edgeless.gfx;
    gfx.surface!.props.layers = {
      '@default': { name: 'Layer 1', index: 'a0' },
      front: { name: 'Front', index: 'a5' },
    };
    edgeless.std.get(CanvasActiveLayer).choose('front');

    const noteId = store.addBlock(
      'affine:note',
      { xywh: '[0,0,400,200]', index: gfx.layer.generateIndex() },
      store.root!
    );
    store.addBlock('affine:paragraph', { text: new Text('stays') }, noteId);
    fill(noteId);

    gfx.tool.setTool(DefaultTool);
    gfx.viewport.setZoom(1);
    gfx.viewport.setCenter(400, 100);
    gfx.selection.set({ elements: [noteId], editing: true });
    await edgeless.updateComplete;
    await wait(100);
    return noteId;
  }

  /**
   * Hover the block, then the handle the hover shows, then drag it to an
   * empty part of the canvas, right of the note.
   */
  async function dragOut(blockId: string) {
    // The handle follows the hovered block a frame or two late, and the
    // shared page may leave the mouse anywhere: hover until it anchors there.
    const handle = edgeless.widgetComponents['affine-drag-handle-widget'] as
      | (HTMLElement & { anchorBlockId: { peek(): string | null } })
      | undefined;
    for (let tries = 0; tries < 10; tries++) {
      await pointerMoveTo(
        `[data-block-id="${blockId}"]`,
        0.4 + tries * 0.02,
        0.5,
        3
      );
      await wait(100);
      if (handle?.anchorBlockId.peek() === blockId) break;
    }
    expect(handle?.anchorBlockId.peek(), 'the handle anchors the block').toBe(
      blockId
    );
    await pointerMoveTo('.affine-drag-handle-grabber', 0.5, 0.5, 3);
    await wait(50);
    await pointerDown();
    edgeless.dataset.gestureCanvas = 'current';
    await pointerMoveTo('[data-gesture-canvas="current"]', 0.8, 0.5, 12);
    await wait(50);
    await pointerUp();
    await wait(200);
  }

  const onTop = (id: string, index: string) =>
    [...edgeless.gfx.surface!.elementModels, ...edgeless.gfx.layer.blocks]
      .filter(model => model.id !== id)
      .every(model => model.index < index);

  test('a text block: the note wrapping it is in the active layer, on top', async () => {
    let draggedId = '';
    const noteId = await noteInEditing(id => {
      draggedId = window.doc.addBlock(
        'affine:paragraph',
        { text: new Text('dragged out') },
        id
      );
    });

    await dragOut(draggedId);

    const created = window.doc
      .getModelsByFlavour('affine:note')
      .filter((model): model is NoteBlockModel => model.id !== noteId)
      .find(note => note.children.some(child => child.id === draggedId));
    expect(created, 'the drop wrapped the block in a new note').toBeDefined();
    expect(created!.props.layer).toBe('front');
    expect(onTop(created!.id, created!.index), 'on top of the stack').toBe(
      true
    );
  });

  test('a canvas block: moved onto the surface, in the active layer', async () => {
    let imageId = '';
    await noteInEditing(id => {
      imageId = window.doc.addBlock('affine:image', {}, id);
    });

    await dragOut(imageId);

    const image = window.doc.getModelById(imageId) as unknown as {
      parent: { flavour: string } | null;
      props: { layer?: string };
    };
    expect(image.parent?.flavour, 'dropped on the surface').toBe(
      'affine:surface'
    );
    expect(image.props.layer).toBe('front');
  });
});
