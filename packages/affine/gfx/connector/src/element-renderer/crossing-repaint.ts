import { canvasRendererOf } from '@labre/affine-block-surface';
import { ConnectorElementModel } from '@labre/affine-model';
import { Bound } from '@labre/global/gfx';
import { LifeCycleWatcher } from '@labre/std';
import {
  GfxControllerIdentifier,
  type SurfaceBlockModel,
} from '@labre/std/gfx';
import { effect } from '@preact/signals-core';

import { crossingModeOf } from './crossings-below.js';

/**
 * What moves a crossing: the geometry of a connector, or its shape. A change
 * of stacking or of visibility already repaints the whole canvas.
 */
const CROSSING_PROPS = ['xywh', 'path', 'mode'] as const;

/**
 * Repaints the `bump` / `gap` connectors a moved connector crosses (ADR 0060).
 *
 * The canvas repaints per stacking canvas: a connector that moves dirties its
 * own layer, and a hopping connector above it may sit on another one (a note
 * in between splits the canvas layers), where its hop would stay frozen at
 * the old crossing. So every change of a connector's geometry — local or
 * remote, a drag or an undo — refreshes the hopping connectors that meet its
 * old or new bound. Pure paint: nothing is ever written.
 */
export class ConnectorCrossingRepaintWatcher extends LifeCycleWatcher {
  static override key = 'connector-crossing-repaint';

  private _disposeSurfaceEffect: (() => void) | null = null;

  private _subscription: { unsubscribe(): void } | null = null;

  override mounted() {
    super.mounted();
    // The surface is a signal: null at mount, replaced with its block.
    this._disposeSurfaceEffect = effect(() => {
      this._resubscribe(this.std.get(GfxControllerIdentifier).surface$.value);
    });
  }

  override unmounted() {
    this._disposeSurfaceEffect?.();
    this._disposeSurfaceEffect = null;
    this._subscription?.unsubscribe();
    this._subscription = null;
    super.unmounted();
  }

  private _resubscribe(surface: SurfaceBlockModel | null) {
    this._subscription?.unsubscribe();
    this._subscription = null;
    if (!surface) return;

    this._subscription = surface.elementUpdated.subscribe(
      ({ id, props, oldValues }) => {
        if (!CROSSING_PROPS.some(key => key in props)) return;
        const moved = surface.getElementById(id);
        if (!(moved instanceof ConnectorElementModel)) return;
        const renderer = canvasRendererOf(this.std);
        if (!renderer) return;

        const bounds = [moved.elementBound];
        const oldXYWH = oldValues['xywh'];
        if (typeof oldXYWH === 'string') {
          bounds.push(Bound.deserialize(oldXYWH));
        }
        const hopping = new Set(
          bounds.flatMap(bound =>
            renderer.grid.search(bound, {
              filter: [
                other =>
                  other !== moved &&
                  other instanceof ConnectorElementModel &&
                  crossingModeOf(other) !== null,
              ],
            })
          )
        );
        if (hopping.size === 0) return;
        renderer.refresh({
          type: 'elements',
          elements: [...hopping] as ConnectorElementModel[],
        });
      }
    );
  }
}
