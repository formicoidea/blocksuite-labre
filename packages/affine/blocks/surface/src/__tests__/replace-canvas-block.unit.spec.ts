/**
 * What a block put in place of another inherits, on a real store. Each view
 * change used to carry its own half of the list, so a conversion lost the depth,
 * the shared hide or the discussions. This would have caught a prop left behind,
 * an empty key stored, a write on a read-only document, a source deleted for a
 * block the schema refused, and a gesture split into two undo steps. Frame
 * adoption needs a mounted editor: `canvas-layers-derived.spec.ts` holds it.
 */
import {
  AttachmentBlockSchemaExtension,
  BookmarkBlockSchemaExtension,
  type ConnectorElementModel,
  EmbedIframeBlockSchemaExtension,
  type GroupElementModel,
  ImageBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import type { BlockStdScope } from '@labre/std';
import {
  DEFAULT_LAYER_ID,
  type GfxBlockElementModel,
  GfxControllerIdentifier,
} from '@labre/std/gfx';
import { Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  handOver,
  replaceCanvasBlock,
} from '../commands/replace-canvas-block.js';
import {
  type SurfaceBlockModel,
  SurfaceBlockSchemaExtension,
} from '../surface-model.js';

const XYWH = '[0,0,300,100]';
const FULL = {
  index: 'a7',
  rotate: 15,
  layer: 'top',
  hiddenForEveryone: true,
  comments: { thread: true },
  lockedBySelf: true,
};

let seq = 0;

function scene(props: Record<string, unknown>) {
  const workspace = new TestWorkspace({ id: `replace-canvas-${seq++}` });
  workspace.storeExtensions = [
    RootBlockSchemaExtension,
    SurfaceBlockSchemaExtension,
    AttachmentBlockSchemaExtension,
    BookmarkBlockSchemaExtension,
    EmbedIframeBlockSchemaExtension,
    ImageBlockSchemaExtension,
  ];
  workspace.meta.initialize();
  const store = workspace.createDoc('doc').getStore();
  let surfaceId = '';
  store.load(() => {
    const root = store.addBlock('affine:page', { title: new Text('p') });
    surfaceId = store.addBlock('affine:surface', {}, root);
  });
  const surface = store.getModelById(surfaceId) as SurfaceBlockModel;
  surface.props.layers = {
    [DEFAULT_LAYER_ID]: { name: 'Layer 1', index: 'a0' },
    top: { name: 'Layer 2', index: 'a1' },
  };
  const id = store.addBlock(
    'affine:bookmark',
    { url: 'https://example.com', xywh: XYWH, ...props },
    surface
  );
  const std = {
    store,
    get: (identifier: unknown) => {
      expect(identifier).toBe(GfxControllerIdentifier);
      return { surface };
    },
    getOptional: () => null,
  } as unknown as BlockStdScope;
  const old = store.getModelById(id) as GfxBlockElementModel;
  store.resetHistory();
  const propsOf = (blockId: string | null) =>
    (store.getModelById(blockId ?? '') as GfxBlockElementModel).props as Record<
      string,
      unknown
    >;
  const storedKeys = (blockId: string) =>
    [...store.getBlock(blockId)!.model.yBlock.keys()].map(String);
  return { store, surface, std, old, id, propsOf, storedKeys };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('replaceCanvasBlock', () => {
  it('refuses a supplied id before it can delete the source or reuse a neighbour', () => {
    const { store, surface, old, std } = scene({});
    const other = store.addBlock('affine:attachment', {}, surface);
    store.resetHistory();
    for (const id of [old.id, other]) {
      expect(
        replaceCanvasBlock(std, old, 'affine:attachment', { id })
      ).toBeNull();
      expect(store.hasBlock(old.id)).toBe(true);
      expect(store.hasBlock(other)).toBe(true);
      expect(store.canUndo).toBe(false);
    }
  });

  it('keeps an image and its nested image if the card cannot carry the child', () => {
    const { store, surface, std } = scene({});
    const id = store.addBlock('affine:image', {}, surface);
    const child = store.addBlock('affine:image', {}, id);
    const image = store.getModelById(id) as GfxBlockElementModel;
    store.resetHistory();
    expect(replaceCanvasBlock(std, image, 'affine:attachment', {})).toBeNull();
    expect(store.getModelById(child)?.parent?.id).toBe(id);
    expect(store.canUndo).toBe(false);
  });

  it('does not hand a group over on a read-only store', () => {
    const { store, surface, std, old } = scene({});
    const id = store.addBlock('affine:attachment', {}, surface);
    const next = store.getModelById(id) as GfxBlockElementModel;
    const groupId = surface.addElement({
      type: 'group',
      children: { [old.id]: true },
    });
    store.resetHistory();
    store.readonly = true;
    handOver(std, surface, old, next);
    expect(
      (surface.getElementById(groupId) as GroupElementModel).childIds
    ).toEqual([old.id]);
    expect(store.canUndo).toBe(false);
  });

  it('hands over depth, rotation, layer, hide and comments, not the lock', () => {
    const { store, std, old, id, propsOf } = scene(FULL);
    const newId = replaceCanvasBlock(std, old, 'affine:attachment', {
      name: 'a.pdf',
      xywh: XYWH,
    });

    expect(store.hasBlock(id)).toBe(false);
    expect(propsOf(newId)).toMatchObject({
      name: 'a.pdf',
      xywh: XYWH,
      index: 'a7',
      rotate: 15,
      layer: 'top',
      hiddenForEveryone: true,
      comments: { thread: true },
      lockedBySelf: false,
    });
  });

  it('stores no key for what the source does not have', () => {
    const { std, old, storedKeys } = scene({ comments: {} });
    const newId = replaceCanvasBlock(std, old, 'affine:embed-iframe', {
      xywh: XYWH,
    })!;

    const keys = storedKeys(newId);
    expect(keys).toContain('prop:index');
    for (const key of ['layer', 'comments', 'hiddenForEveryone', 'rotate']) {
      expect(keys).not.toContain(`prop:${key}`);
    }
  });

  it('leaves the rotation to the flavours that store one', () => {
    const { std, old, storedKeys } = scene(FULL);
    const newId = replaceCanvasBlock(std, old, 'affine:embed-iframe', {
      xywh: XYWH,
    })!;
    expect(storedKeys(newId)).not.toContain('prop:rotate');
  });

  it('keeps a group it empties, its connectors, and is one undo step', () => {
    const { store, surface, std, old, id } = scene(FULL);
    const groupId = surface.addElement({
      type: 'group',
      children: { [id]: true },
    });
    const connectorId = surface.addElement({
      type: 'connector',
      source: { id, position: [1, 0.5] },
      target: { position: [900, 0] },
    });
    store.resetHistory();
    const children = () =>
      (surface.getElementById(groupId) as GroupElementModel | null)?.childIds;
    const source = () =>
      (surface.getElementById(connectorId) as ConnectorElementModel).source;

    const newId = replaceCanvasBlock(std, old, 'affine:attachment', {
      xywh: XYWH,
    })!;
    expect(children()).toEqual([newId]);
    expect(source()).toEqual({ id: newId, position: [1, 0.5] });

    store.undo();
    expect(store.canUndo).toBe(false);
    expect(store.hasBlock(newId)).toBe(false);
    expect(children()).toEqual([id]);
    expect(source()).toEqual({ id, position: [1, 0.5] });
  });

  it('writes nothing on a read-only document, nor for a block that is gone', () => {
    const readonly = scene(FULL);
    readonly.store.readonly = true;
    expect(
      replaceCanvasBlock(readonly.std, readonly.old, 'affine:attachment', {})
    ).toBeNull();
    expect(readonly.store.hasBlock(readonly.id)).toBe(true);

    const gone = scene(FULL);
    gone.store.deleteBlock(gone.old);
    expect(
      replaceCanvasBlock(gone.std, gone.old, 'affine:attachment', {})
    ).toBeNull();
    expect(gone.store.getModelsByFlavour('affine:attachment')).toEqual([]);
  });

  it('keeps the source when the schema refuses the new block', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { store, std, old, id } = scene(FULL);
    expect(replaceCanvasBlock(std, old, 'affine:unknown', {})).toBeNull();
    expect(store.hasBlock(id)).toBe(true);
    expect(store.canUndo).toBe(false);
  });
});
