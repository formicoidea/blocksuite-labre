import type { SurfaceBlockModel, SurfaceLayerRecord } from '@labre/std/gfx';

/**
 * The record of layer `id` on `surface`, or `undefined` when `id` is no
 * layer of it. An OWN key only (#896): `layers` is a plain object, so a bare
 * `layers[id]` answers `Object.prototype`'s members — `constructor`,
 * `toString` — and an id read from a pasted snapshot, a command's params or a
 * stale choice would pass as a layer of this surface.
 */
export function userLayerRecord(
  surface: SurfaceBlockModel | null | undefined,
  id: string
): SurfaceLayerRecord | undefined {
  const layers = surface?.props.layers;
  return layers && Object.hasOwn(layers, id) ? layers[id] : undefined;
}
