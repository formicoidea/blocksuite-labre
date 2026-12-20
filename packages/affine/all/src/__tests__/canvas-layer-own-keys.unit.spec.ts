/**
 * #896 — a layer id is an OWN key of `surface.props.layers`, never an
 * inherited one.
 *
 * `layers` reads back as a plain object (`Object.fromEntries` in the store's
 * `y2Native`), so it inherits from `Object.prototype`: a bare `layers[id]`
 * answered the `Object` function for `constructor`, and every check built on
 * it took `constructor` / `toString` for a layer of this surface. What that
 * did, and what this spec would have caught:
 *
 * - a pasted or dropped snapshot asking for `layer: "constructor"` kept the
 *   junk id instead of landing in the viewer's active layer;
 * - a chosen `constructor` resolved as the active layer;
 * - `canvas.layer.moveElements` to `constructor` persisted the id;
 * - `canvas.layer.rename` of `constructor` threw inside `store.transact`, and
 *   `userLayerName` answered `"Object"`;
 * - `canvas.layer.delete` and "Hide for everyone" took the `Object` function
 *   for a record (the hide wrote `Object.hidden = true`, globally);
 * - a local layer hide restored from `localStorage` kept `constructor`.
 *
 * Every lookup now goes through `userLayerRecord` (`Object.hasOwn`).
 *
 * ponytail: measured risk, not fixed — a `__proto__` KEY in the stored
 * `layers` map. Written through the props proxy, the Y.Map stores the key but
 * the writer's own object has its PROTOTYPE replaced (`Reflect.set` hits the
 * `__proto__` setter), while a peer or a reload reads it back as an own key.
 * No library path writes such a key (layer ids are `nanoid()`); a hostile
 * document carrying one is the trigger to harden the proxy, which is the
 * store's red zone and needs an ADR first. The last test pins today's
 * behaviour so that change is seen.
 */
import {
  applyCreationLayer,
  CanvasActiveLayer,
  deleteUserLayer,
  moveModelsToUserLayer,
  renameUserLayer,
  resolveCreationLayer,
  setUserLayersHiddenForEveryone,
  type SurfaceBlockModel,
  userLayerName,
} from '@labre/affine-block-surface';
import { StoreExtensionManager } from '@labre/affine-ext-loader';
import {
  CanvasLocalVisibility,
  EditPropsStore,
} from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';
import {
  DEFAULT_LAYER_ID,
  GfxControllerIdentifier,
  GfxLocalVisibility,
} from '@labre/std/gfx';
import { type Store, Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { afterEach, describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { getInternalStoreExtensions } from '../extensions/store.js';

let seq = 0;

function createBoard() {
  const id = `layer-own-keys-${seq++}`;
  const manager = new StoreExtensionManager(getInternalStoreExtensions({}));
  const collection = new TestWorkspace({ id });
  collection.storeExtensions = manager.get('store');
  collection.meta.initialize();
  const store = collection.createDoc(id).getStore({ id });
  let surfaceId = '';
  store.load(() => {
    const rootId = store.addBlock('affine:page', { title: new Text('l') });
    surfaceId = store.addBlock('affine:surface', {}, rootId);
  });
  const surface = store.getBlock(surfaceId)!.model as SurfaceBlockModel;
  surface.props.layers = {
    [DEFAULT_LAYER_ID]: { name: 'Layer 1', index: 'a0' },
    mine: { name: 'Mine', index: 'a1' },
  };
  store.resetHistory();
  return { store, surface };
}

function mount(store: Store, surface: SurfaceBlockModel) {
  const gfx = {
    surface,
    surface$: { value: surface },
    localVisibility: new GfxLocalVisibility(),
    gfxElements: [],
    getElementById: (id: string) =>
      surface.getElementById(id) ?? store.getModelById(id) ?? null,
    updateElement: (
      element: string | { id: string },
      props: Record<string, unknown>
    ) =>
      surface.updateElement(
        typeof element === 'string' ? element : element.id,
        props
      ),
    selection: { selectedIds: [] as string[] },
  };
  const services = new Map<unknown, unknown>();
  const std = {
    store,
    get: (identifier: unknown) =>
      identifier === GfxControllerIdentifier ? gfx : services.get(identifier),
    getOptional: (identifier: unknown) => services.get(identifier) ?? null,
  } as unknown as BlockStdScope;
  services.set(EditPropsStore, new EditPropsStore(std));
  const active = new CanvasActiveLayer(std);
  services.set(CanvasActiveLayer, active);
  return { std, active };
}

afterEach(() => {
  localStorage.clear();
  delete (Object as { hidden?: unknown }).hidden;
});

describe('an inherited key is no layer of this surface', () => {
  test('a pasted or dropped snapshot asking for one lands in the active layer', () => {
    const { store, surface } = createBoard();
    const { std, active } = mount(store, surface);
    active.choose('mine');
    expect(resolveCreationLayer(std, 'constructor')).toBe('mine');
    const props: Record<string, unknown> = { layer: 'toString' };
    applyCreationLayer(std, props);
    expect(props.layer).toBe('mine');
  });

  test('a chosen one resolves to the default layer', () => {
    const { store, surface } = createBoard();
    const { active } = mount(store, surface);
    active.choose('constructor');
    expect(active.resolve()).toBe(DEFAULT_LAYER_ID);
  });

  test('moving elements to one writes nothing', () => {
    const { store, surface } = createBoard();
    const { std } = mount(store, surface);
    const shape = surface.addElement({
      type: 'shape',
      xywh: '[0,0,10,10]',
      index: 'a0',
    });
    expect(moveModelsToUserLayer(std, [shape], 'constructor')).toBe(0);
    expect(
      (surface.getElementById(shape) as { layer?: string }).layer
    ).toBeUndefined();
  });

  test('renaming, naming, deleting or hiding one refuses it', () => {
    const { store, surface } = createBoard();
    const { std } = mount(store, surface);
    expect(renameUserLayer(std, 'constructor', 'X')).toBe(false);
    expect(userLayerName(std, 'constructor')).toBeNull();
    expect(deleteUserLayer(std, 'constructor')).toBeNull();
    expect(setUserLayersHiddenForEveryone(std, ['constructor'], true)).toBe(0);
    expect(Object.hasOwn(Object, 'hidden')).toBe(false);
    expect(store.canUndo).toBe(false);
  });

  test('a local hide restored from localStorage is pruned of one', () => {
    const { store, surface } = createBoard();
    const first = new CanvasLocalVisibility(mount(store, surface).std);
    first.mounted();
    first.hideLayers(['mine', 'constructor']);
    first.unmounted();

    const second = new CanvasLocalVisibility(mount(store, surface).std);
    second.mounted();
    expect([...second.hiddenLayerIds$.value]).toEqual(['mine']);
    second.unmounted();
  });

  // Observation, not a defect: pins the `__proto__` behaviour of the docblock.
  test('a `__proto__` key: the writer loses it, a reload reads it as own', () => {
    const { store, surface } = createBoard();
    const layers = surface.props.layers!;
    layers['__proto__'] = { name: 'Proto', index: 'a2' };
    expect(Object.hasOwn(layers, '__proto__')).toBe(false);
    expect(Object.getPrototypeOf(layers)).not.toBe(Object.prototype);
    expect(Object.keys(layers)).toEqual([DEFAULT_LAYER_ID, 'mine']);
    // The record's own fields are inherited now; the own-key check refuses them.
    const { std } = mount(store, surface);
    expect(userLayerName(std, 'name')).toBeNull();

    const fresh = new Y.Doc();
    Y.applyUpdate(fresh, Y.encodeStateAsUpdate(store.doc.spaceDoc));
    const reloaded = (fresh.getMap('blocks') as Y.Map<Y.Map<unknown>>)
      .get(surface.id)
      ?.get('prop:layers') as Y.Map<unknown> | undefined;
    expect(reloaded ? [...reloaded.keys()] : null).toEqual([
      DEFAULT_LAYER_ID,
      'mine',
      '__proto__',
    ]);
  });
});
