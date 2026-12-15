/**
 * #862 — an element with a huge box must not freeze the grid index.
 *
 * `GridManager` files an element in one cell per `DEFAULT_GRID_SIZE` units its
 * box covers, and indexes every element of the surface when the editor mounts.
 * With no ceiling, a stored `xywh` of 1e8 x 1e8 cost about 1.1e9 cell writes
 * on load (a freeze, then out of memory), and `1e309` reads back as `Infinity`:
 * an endless loop. Every client opening the document froze, and nobody could
 * open the canvas to delete the element. A query box past the same size froze
 * `search` / `has` the same way.
 *
 * The contract pinned here: such an element loads, is found by a search that
 * covers it (and only by one: the bound test still decides), follows an update
 * and a removal, and a normal element is indexed as before. A stored negative
 * side (one empty side times an infinite one) loads too. Before the fix none of
 * the huge cases returned.
 */
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { afterEach, describe, expect, test } from 'vitest';

import { effects } from '../../effects.js';
import { GfxControllerIdentifier } from '../../gfx/identifiers.js';
import { TestEditorContainer } from '../test-editor.js';
import {
  RootBlockSchemaExtension,
  type SurfaceBlockModel,
  SurfaceBlockSchemaExtension,
  TestGfxBlockSchemaExtension,
} from '../test-schema.js';
import { testSpecs } from '../test-spec.js';

effects();

const extensions = [
  RootBlockSchemaExtension,
  SurfaceBlockSchemaExtension,
  TestGfxBlockSchemaExtension,
];

/** Stores the elements BEFORE the editor mounts: the load path indexes them. */
async function load(xywhs: string[]) {
  const collection = new TestWorkspace({
    id: 'grid-huge-box',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  collection.meta.initialize();
  const doc = collection.createDoc('home');
  const store = doc.getStore({ extensions });
  doc.load();
  const rootId = store.addBlock('test:page');
  const surfaceId = store.addBlock('test:surface', {}, rootId);
  const surface = store.getBlock(surfaceId)!.model as SurfaceBlockModel;
  const ids = xywhs.map(xywh =>
    surface.addElement({ type: 'testShape', xywh })
  );

  const editor = new TestEditorContainer();
  editor.doc = store;
  editor.specs = testSpecs;
  document.body.append(editor);
  await editor.updateComplete;

  return { gfx: editor.std.get(GfxControllerIdentifier), surface, ids };
}

afterEach(() => {
  document.body.innerHTML = '';
});

type Gfx = Awaited<ReturnType<typeof load>>['gfx'];
type Box = { x: number; y: number; w: number; h: number };

const NORMAL = '[5000,5000,10,10]';
/** Where NORMAL lies, and the 1e8 box covers it. */
const AT_NORMAL: Box = { x: 5000, y: 5000, w: 10, h: 10 };
/** Outside every box but the moved one; the huge boxes start at the origin. */
const BEFORE_ORIGIN: Box = { x: -100, y: -100, w: 10, h: 10 };
/** Only the huge boxes reach that far. */
const FAR_INSIDE: Box = { x: 2e6, y: 2e6, w: 1, h: 1 };
/** A query far past the cell cap. */
const EVERYWHERE: Box = { x: -1e9, y: -1e9, w: 2e9, h: 2e9 };

const searchIds = (gfx: Gfx, box: Box) => gfx.grid.search(box).map(m => m.id);

describe('grid index, huge boxes (#862)', () => {
  test.each([
    ['1e8 side', '[0,0,100000000,100000000]'],
    ['1e309 side (Infinity)', '[0,0,1e309,1e309]'],
  ])('a %s box loads and is found where it lies', async (_, xywh) => {
    const { gfx, ids } = await load([xywh, NORMAL]);
    const [huge, normal] = ids;

    expect(searchIds(gfx, AT_NORMAL).sort()).toEqual([huge, normal].sort());
    // Overflow is still filtered by the bound test.
    expect(searchIds(gfx, BEFORE_ORIGIN)).toEqual([]);
    expect(gfx.grid.has(FAR_INSIDE)).toBe(true);
    expect(gfx.grid.has(BEFORE_ORIGIN)).toBe(false);
  });

  // A negative size is stored as is: one empty side times one infinite or
  // huge side passed the cap, and the row loop then ran to Infinity. Past
  // 2^53 a one-cell box at 1e20 passed it too, and `i++` stood still.
  test.each(['[0,0,1e309,-6001]', '[0,0,1e15,-3001]', '[1e20,0,10,10]'])(
    'a %s box loads',
    async xywh => {
      const { gfx, ids } = await load([xywh, NORMAL]);

      expect(searchIds(gfx, AT_NORMAL)).toContain(ids[1]);
    }
  );

  test('a query box past the cap scans instead of iterating cells', async () => {
    const { gfx, ids } = await load(['[0,0,1e309,1e309]', NORMAL]);

    expect(searchIds(gfx, EVERYWHERE).sort()).toEqual([...ids].sort());
    expect(gfx.grid.has(EVERYWHERE, true)).toBe(true);
  });

  test('a huge element follows an update and a removal', async () => {
    const { gfx, surface, ids } = await load(['[0,0,1e8,1e8]']);
    const [huge] = ids;

    surface.updateElement(huge, { xywh: '[-100,-100,10,10]' });
    expect(searchIds(gfx, AT_NORMAL)).toEqual([]);
    expect(searchIds(gfx, BEFORE_ORIGIN)).toEqual([huge]);

    surface.updateElement(huge, { xywh: '[0,0,1e8,1e8]' });
    expect(searchIds(gfx, AT_NORMAL)).toEqual([huge]);

    surface.deleteElement(huge);
    expect(searchIds(gfx, AT_NORMAL)).toEqual([]);
    expect(searchIds(gfx, EVERYWHERE)).toEqual([]);
  });

  test('a normal element is indexed as before', async () => {
    const { gfx, ids } = await load([NORMAL]);

    expect(searchIds(gfx, AT_NORMAL)).toEqual(ids);
    expect(searchIds(gfx, BEFORE_ORIGIN)).toEqual([]);
  });
});
