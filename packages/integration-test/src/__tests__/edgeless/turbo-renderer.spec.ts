/**
 * Please refer to integration-test/README.md for commands to run tests.
 */
import { ParagraphLayoutHandlerExtension } from '@labre/affine/blocks/paragraph';
import { noop } from '@labre/affine/global/utils';
import {
  TurboRendererConfigFactory,
  ViewportTurboRendererExtension,
} from '@labre/affine-gfx-turbo-renderer';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { addSampleNotes } from '../utils/doc-generator.js';
import {
  createPainterWorker,
  getRenderer,
  setupEditor,
} from '../utils/setup.js';

const FRAME = 16;

describe('viewport turbo renderer', () => {
  let cleanup: () => void;

  beforeEach(async () => {
    cleanup = await setupEditor('edgeless', [
      ParagraphLayoutHandlerExtension,
      TurboRendererConfigFactory({
        painterWorkerEntry: createPainterWorker,
      }),
      ViewportTurboRendererExtension,
    ]);
    return cleanup;
  });

  afterEach(() => cleanup?.());

  test('should access turbo renderer instance', async () => {
    const renderer = getRenderer();
    expect(renderer).toBeDefined();
    expect(renderer instanceof ViewportTurboRendererExtension).toBe(true);
    expect(renderer.canvas).toBeInstanceOf(HTMLCanvasElement);
  });

  test('initial state should be pending', async () => {
    const renderer = getRenderer();
    expect(renderer.state$.value).toBe('pending');
  });

  test('initial layout cache data should be null', () => {
    const renderer = getRenderer();
    expect(renderer.layoutCacheData).toBeNull();
  });

  test('invalidation should reset layout cache data to null', async () => {
    const renderer = getRenderer();
    addSampleNotes(doc, 1);
    await wait(100);

    // Access getter to populate cache
    const _cache = renderer.layoutCache;
    noop(_cache);
    expect(renderer.layoutCacheData).not.toBeNull();

    // Invalidate
    addSampleNotes(doc, 1);
    await wait(100);

    expect(renderer.layoutCacheData).toBeNull();
  });

  test('accessing layoutCache getter should populate cache data', async () => {
    const renderer = getRenderer();
    addSampleNotes(doc, 1);
    await wait(FRAME);
    expect(renderer.layoutCacheData).toBeNull();

    const _cache = renderer.layoutCache;
    noop(_cache);
    expect(renderer.layoutCacheData).not.toBeNull();
    expect(renderer.layoutCache?.roots.length).toBeGreaterThan(0);
  });
});
