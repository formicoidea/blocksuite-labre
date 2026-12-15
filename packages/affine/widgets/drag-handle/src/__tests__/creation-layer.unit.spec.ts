/**
 * A block a drag drops onto the canvas lands in the viewer's ACTIVE layer
 * (ADR 0031 §6, #883).
 *
 * The drag handle's drops onto the canvas — a gfx block dropped on the
 * surface or the page, the linked-doc card a drop from another document
 * makes, a board's blocks merged from another document — all write through
 * `Transformer.snapshotToSlice` with the job `_getJob` builds, which had no
 * layer middleware: every such block fell in the default layer, the one rule
 * the clipboard's block path and the CRUD `addBlock` already follow. What
 * this pins, through a real transformer writing a real store:
 *
 * - a block dropped on the surface or the page, no layer named, is written in
 *   the active layer;
 * - a layer of this surface named by the snapshot is kept;
 * - a block dropped INTO a note is not a canvas model and gets no `layer`.
 */
import {
  CanvasActiveLayer,
  SurfaceBlockSchemaExtension,
} from '@labre/affine-block-surface';
import {
  BookmarkBlockSchemaExtension,
  NoteBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import type { BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import type { BlockSnapshot, SliceSnapshot } from '@labre/store';
import { Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { describe, expect, test } from 'vitest';

import { creationLayer } from '../middleware/creation-layer.js';

let seq = 0;

function openCanvas() {
  const workspace = new TestWorkspace({ id: `drop-layer-${seq++}` });
  workspace.storeExtensions = [
    RootBlockSchemaExtension,
    SurfaceBlockSchemaExtension,
    NoteBlockSchemaExtension,
    BookmarkBlockSchemaExtension,
  ];
  workspace.meta.initialize();
  const store = workspace.createDoc('target').getStore();
  let surfaceId = '';
  let noteId = '';
  store.load(() => {
    const rootId = store.addBlock('affine:page', { title: new Text('p') });
    surfaceId = store.addBlock('affine:surface', {}, rootId);
    noteId = store.addBlock('affine:note', {}, rootId);
  });
  const surface = store.getModelById(surfaceId) as unknown as {
    id: string;
    props: { layers?: Record<string, { name: string; index: string }> };
  };
  surface.props.layers = {
    '@default': { name: 'Layer 1', index: 'a0' },
    back: { name: 'Back', index: 'Zz' },
    front: { name: 'Front', index: 'a5' },
  };

  const std = {
    store,
    get: (id: unknown) => {
      if (id !== GfxControllerIdentifier) throw new Error('unexpected get');
      return { surface };
    },
    getOptional: (id: unknown) =>
      id === CanvasActiveLayer ? { resolve: () => 'front' } : null,
  } as unknown as BlockStdScope;

  const drop = async (block: BlockSnapshot, parent: string) => {
    const slice: SliceSnapshot = {
      type: 'slice',
      content: [block],
      workspaceId: workspace.id,
      pageId: 'another-doc',
    };
    const job = store.getTransformer([creationLayer(std)]);
    await job.snapshotToSlice(slice, store, parent);
    return store.getModelById(block.id) as unknown as {
      props: { layer?: string };
    };
  };
  return { store, surfaceId, noteId, drop };
}

let blockSeq = 0;

function bookmark(layer?: string): BlockSnapshot {
  return {
    type: 'block',
    id: `bookmark-${blockSeq++}`,
    flavour: 'affine:bookmark',
    version: 1,
    props: {
      url: 'https://example.com',
      xywh: '[10,10,320,120]',
      index: 'a1',
      ...(layer ? { layer } : {}),
    },
    children: [],
  };
}

describe('a block dropped onto the canvas follows the layer rule', () => {
  test('dropped on the surface, it lands in the active layer', async () => {
    const { surfaceId, drop } = openCanvas();
    const model = await drop(bookmark(), surfaceId);
    expect(model.props.layer).toBe('front');
  });

  test('a layer of this surface named by the snapshot is kept', async () => {
    const { surfaceId, drop } = openCanvas();
    const model = await drop(bookmark('back'), surfaceId);
    expect(model.props.layer).toBe('back');
  });

  test('a layer this surface does not have goes to the active one', async () => {
    const { surfaceId, drop } = openCanvas();
    const model = await drop(bookmark('elsewhere'), surfaceId);
    expect(model.props.layer).toBe('front');
  });

  test('dropped into a note, it gets no layer', async () => {
    const { noteId, drop } = openCanvas();
    const model = await drop(bookmark(), noteId);
    expect(model.props.layer).toBeUndefined();
  });
});
