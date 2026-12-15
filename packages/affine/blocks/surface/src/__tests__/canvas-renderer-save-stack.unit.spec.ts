import { Bound } from '@labre/global/gfx';
import type { BlockStdScope } from '@labre/std';
import {
  GfxLocalVisibility,
  type SurfaceBlockModel,
  type Viewport,
} from '@labre/std/gfx';
import { signal } from '@preact/signals-core';
import { Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { CanvasRenderer } from '../renderer/canvas-renderer.js';
import type { RoughCanvas } from '../utils/rough/canvas.js';

/**
 * An element whose type has no registered renderer is skipped without
 * unbalancing the context's save stack (#881).
 *
 * What it would catch: the render loop calling `ctx.save()` and then
 * `continue` for such an element, which left one state on the stack per
 * element and per frame. The pass ends with a `restore()` that answers the
 * caller's `save()`; with the leak it popped the skipped element's state
 * instead, so the caller's own state was never given back.
 */

function rendererWithPainter(painted: string[]) {
  return new CanvasRenderer({
    std: {
      get: () => ({
        tool: { dragging$: signal(false) },
        localVisibility: new GfxLocalVisibility(),
        getElementById: () => null,
      }),
      // Only `shape` has a renderer; `orphan` is a type nobody registered.
      getOptional: (id: { variant: string }) =>
        id.variant === 'shape'
          ? (element: { id: string }) => painted.push(element.id)
          : null,
    } as unknown as BlockStdScope,
    viewport: {
      width: 100,
      height: 100,
      viewScale: 1,
      viewportUpdated: new Subject(),
      sizeUpdated: new Subject(),
      zooming$: new Subject<boolean>(),
    } as unknown as Viewport,
    layerManager: { layers: [], getCanvasLayers: () => [] } as never,
    gridManager: {} as never,
    surfaceModel: {
      elementModels: [],
      elementAdded: new Subject(),
      elementRemoved: new Subject(),
      elementUpdated: new Subject(),
      localElementAdded: new Subject(),
      localElementDeleted: new Subject(),
      localElementUpdated: new Subject(),
    } as unknown as SurfaceBlockModel,
  });
}

const element = (id: string, type: string) => ({
  id,
  type,
  x: 0,
  y: 0,
  w: 10,
  h: 10,
  rotate: 0,
  opacity: 1,
  deserializedXYWH: [0, 0, 10, 10],
  elementBound: new Bound(0, 0, 10, 10),
});

describe('canvas renderer save stack', () => {
  it('skips an element with no renderer and still gives the caller its state back', () => {
    const painted: string[] = [];
    const renderer = rendererWithPainter(painted);
    const ctx = new OffscreenCanvas(20, 20).getContext(
      '2d'
    ) as unknown as CanvasRenderingContext2D;

    ctx.fillStyle = '#000000';
    // The caller's save, which the pass's closing `restore()` answers.
    ctx.save();
    ctx.fillStyle = '#ff0000';
    renderer.renderBoundTo(ctx, {} as RoughCanvas, new Bound(0, 0, 20, 20), [
      element('a', 'orphan'),
      element('b', 'shape'),
    ] as never);

    expect(painted).toEqual(['b']);
    expect(ctx.fillStyle).toBe('#000000');
  });
});
