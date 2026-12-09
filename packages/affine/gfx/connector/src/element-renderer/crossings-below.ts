import { type CanvasRenderer, isPainted } from '@labre/affine-block-surface';
import {
  CONNECTOR_CROSSINGS,
  type ConnectorCrossing,
  ConnectorElementModel,
  ConnectorMode,
  type LocalConnectorElementModel,
  PointStyle,
} from '@labre/affine-model';
import type { IVec } from '@labre/global/gfx';
import {
  GfxControllerIdentifier,
  type GfxModel,
  type LayerManager,
} from '@labre/std/gfx';

import { type CrossingPlan, planCrossings } from './crossings.js';

/**
 * Who a `bump` / `gap` connector hops over, read from the canvas the renderer
 * paints (ADR 0060): the connectors whose bound meets its own, that this
 * viewer sees painted, and that the canvas paints strictly BELOW it.
 *
 * Pure paint. Nothing here writes, and the answer is recomputed on every
 * paint of the connector: a crossing appears or vanishes with the geometry of
 * either connector, never through a stored list.
 */

/** The stored value, when it is one this build draws; anything else is flat. */
export function crossingModeOf(
  model: ConnectorElementModel | LocalConnectorElementModel
): ConnectorCrossing | null {
  if (!(model instanceof ConnectorElementModel)) return null;
  const crossing = model.crossing;
  return crossing !== undefined &&
    (CONNECTOR_CROSSINGS as readonly string[]).includes(crossing)
    ? crossing
    : null;
}

/**
 * Whether a connector of this shape can hop in v1: a polyline the planner can
 * cut.
 *
 * ponytail: a curved connector never hops, and is ignored as "below" — its
 * bezier is not a polyline. Upgrade: sample the bezier
 * (`getBezierParameters`) into a polyline for "below", and trace the hop on
 * the sampled curve for "above".
 *
 * ponytail: a hand-drawn (`rough`) connector does not hop either — rough.js
 * draws its own jittered polyline, which takes no arc. Upgrade: split the
 * polyline at the hops, hand each run to `rc.linearPath`, and `rc.arc` over a
 * bump.
 */
function canHop(model: ConnectorElementModel): boolean {
  return model.mode !== ConnectorMode.Curve && !model.rough;
}

/** A path needs two points to have a segment to hop on. */
const MIN_PATH_POINTS = 2;

const rankTables = new WeakMap<LayerManager, Map<GfxModel, number>>();
const watchedLayerManagers = new WeakSet<LayerManager>();

/**
 * Every element's rank in paint order, in a table built once per change of
 * the stacking rather than once per pair: `compare` (`std/utils/layer.ts`)
 * walks the user layers and the group chains of both sides, which a renderer
 * painting hundreds of connectors cannot afford per crossing.
 *
 * `layerManager.layers` is what the canvas paints, in order, user layers (ADR
 * 0031) and groups already applied; `layerUpdated` fires on every change of
 * it (add, delete, an `index` or a user-layer move, the layer list) and drops
 * the table before the next paint.
 */
export function paintRanks(
  layerManager: LayerManager
): ReadonlyMap<GfxModel, number> {
  if (!watchedLayerManagers.has(layerManager)) {
    watchedLayerManagers.add(layerManager);
    // Completed with the layer manager on dispose: nothing to unsubscribe.
    layerManager.slots.layerUpdated.subscribe(() =>
      rankTables.delete(layerManager)
    );
  }

  let ranks = rankTables.get(layerManager);
  if (!ranks) {
    ranks = new Map(
      layerManager.layers
        .flatMap(layer => layer.elements as GfxModel[])
        .map((member, rank) => [member, rank])
    );
    rankTables.set(layerManager, ranks);
  }
  return ranks;
}

/**
 * The hops `model` draws on this canvas, in its own frame (the one `path` is
 * in), or `null` to draw the plain polyline.
 */
export function crossingPlanOf(
  model: ConnectorElementModel | LocalConnectorElementModel,
  renderer: CanvasRenderer
): CrossingPlan | null {
  if (crossingModeOf(model) === null) return null;
  const connector = model as ConnectorElementModel;
  if (!canHop(connector) || connector.path.length < MIN_PATH_POINTS) {
    return null;
  }

  // A ghost or a detached preview is not on this canvas: nothing is below it.
  const ranks = paintRanks(renderer.layerManager);
  const own = ranks.get(connector);
  if (own === undefined) return null;

  const { localVisibility } = renderer.std.get(GfxControllerIdentifier);
  // The search's filter already kept connectors alone.
  const candidates = renderer.grid.search(connector.elementBound, {
    filter: [candidate => candidate instanceof ConnectorElementModel],
  }) as ConnectorElementModel[];
  const below = candidates
    // The rank before the field reads: about half the candidates are above.
    .filter(
      other =>
        (ranks.get(other) ?? Infinity) < own &&
        other.mode !== ConnectorMode.Curve &&
        isPainted(other, localVisibility)
    )
    .map(other => other.absolutePath);

  // Planned on the canvas, where every path already is; a hop is a distance
  // along a segment, so only the points move to the connector's own frame.
  const plan = planCrossings(
    connector.absolutePath,
    below,
    connector.strokeWidth,
    {
      front: connector.frontEndpointStyle !== PointStyle.None,
      rear: connector.rearEndpointStyle !== PointStyle.None,
    }
  );
  if (!plan) return null;
  const [x, y] = connector.deserializedXYWH;
  return {
    ...plan,
    points: plan.points.map<IVec>(([px, py]) => [px - x, py - y]),
  };
}
