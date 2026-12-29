import type { SurfaceBlockModel } from '../surface-model';

/**
 * Re-point every connector end bound to `oldId` at `newId`, keeping the rest
 * of the endpoint (its `position`). Not exported by the package: connectors are
 * one part of a place, and `replaceCanvasBlock` hands over the whole of it.
 */
export function reassociateConnectors(
  surface: Pick<SurfaceBlockModel, 'getConnectors' | 'updateElement'>,
  oldId: string,
  newId: string
) {
  const connectors = surface.getConnectors(oldId);
  for (const { id, source, target } of connectors) {
    if (source.id === oldId) {
      surface.updateElement(id, {
        source: {
          ...source,
          id: newId,
        },
      });
    }
    if (target.id === oldId) {
      surface.updateElement(id, {
        target: {
          ...target,
          id: newId,
        },
      });
    }
  }
}
