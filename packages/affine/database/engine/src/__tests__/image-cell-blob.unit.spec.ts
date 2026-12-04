/**
 * A database image cell shows a picture stored in the document's blob sources.
 *
 * An image BLOCK keeps a blob id in its `sourceId` and resolves it through
 * `store.blobSync`; the image CELL handed its value straight to `<img src>`, so
 * a cell holding that same id showed a broken image and the browser fetched
 * the id relative to the page. The cell now resolves a value with no scheme the
 * way the block does, keeps a URL as it was, and shows nothing for anything
 * else.
 *
 * **What it would catch**: a blob id rendered as a raw `src` again; an object
 * URL leaked when the cell leaves the DOM or its value changes; a throw when
 * there is no editor scope (no blob source) or the source fails — the
 * degraded path is a cell with no picture.
 */
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { coreEffects } from '../core/effect.js';
import {
  createStandaloneCell,
  type PropertyMetaConfig,
  type StandaloneCellSource,
} from '../core/index.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { imageCellSource } from '../property-presets/image/cell-renderer.js';
import { propertyPresets } from '../property-presets/index.js';

const KEY = 'n4bQgYhMfWWaL-qgxVrQFaO_TxsrC4Is0V1sFbDwCgg=';

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-image-cell')) {
    propertyPresetsEffects();
  }
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('imageCellSource', () => {
  it('keeps a URL, resolves a bare id, refuses another scheme', () => {
    expect(imageCellSource('https://x/a.png')).toEqual({
      url: 'https://x/a.png',
    });
    expect(imageCellSource('data:image/png;base64,AA')).toEqual({
      url: 'data:image/png;base64,AA',
    });
    expect(imageCellSource(KEY)).toEqual({ blobId: KEY });
    expect(imageCellSource(` ${KEY} `)).toEqual({ blobId: KEY });
    expect(imageCellSource('javascript:alert(1)')).toBeNull();
    expect(imageCellSource('file:/etc/passwd')).toBeNull();
    expect(imageCellSource('')).toBeNull();
    expect(imageCellSource(null)).toBeNull();
  });
});

interface CellElement extends HTMLElement {
  cell: unknown;
  chromeStd: unknown;
  updateComplete: Promise<boolean>;
}

async function mount(value: string, std: unknown) {
  const value$ = signal<unknown>(value);
  const src = {
    propertyId: 'p',
    name$: signal('Picture'),
    data$: signal({}),
    value$,
    readonly$: signal(true),
    valueSet: vi.fn(),
  } as unknown as StandaloneCellSource;
  const el = document.createElement(
    'affine-database-image-cell'
  ) as CellElement;
  el.cell = createStandaloneCell(
    propertyPresets.imagePropertyConfig as PropertyMetaConfig,
    src
  );
  el.chromeStd = std;
  document.body.append(el);
  await el.updateComplete;
  return { el, value$ };
}

const settle = async (el: CellElement) => {
  await new Promise(resolve => setTimeout(resolve, 0));
  await el.updateComplete;
};

const stdWith = (get: (id: string) => Promise<Blob | null>) => ({
  store: { blobSync: { get: vi.fn(get) } },
});

describe('the image cell', () => {
  it('resolves a blob id through the blob sources, and releases it', async () => {
    const create = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:resolved');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
    const std = stdWith(async () => new Blob(['png'], { type: 'image/png' }));
    const { el } = await mount(KEY, std);
    await settle(el);

    expect(std.store.blobSync.get).toHaveBeenCalledWith(KEY);
    expect(create).toHaveBeenCalledOnce();
    expect(el.querySelector('img')?.getAttribute('src')).toBe('blob:resolved');

    el.remove();
    expect(revoke).toHaveBeenCalledWith('blob:resolved');
  });

  it('keeps a URL as its src, and asks no blob source', async () => {
    const std = stdWith(async () => null);
    const { el } = await mount('https://x/a.png', std);
    expect(el.querySelector('img')?.getAttribute('src')).toBe(
      'https://x/a.png'
    );
    expect(std.store.blobSync.get).not.toHaveBeenCalled();
  });

  it('shows nothing with no blob source, a missing blob or a failing one', async () => {
    const bare = await mount(KEY, undefined);
    await settle(bare.el);
    expect(bare.el.querySelector('img')).toBeNull();

    const missing = await mount(
      KEY,
      stdWith(async () => null)
    );
    await settle(missing.el);
    expect(missing.el.querySelector('img')).toBeNull();

    const failing = await mount(
      KEY,
      stdWith(async () => {
        throw new Error('offline');
      })
    );
    await settle(failing.el);
    expect(failing.el.querySelector('img')).toBeNull();
  });
});
