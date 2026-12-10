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

import {
  type ConnectorCrossingPlan,
  type Cubic,
  curvePolyline,
  planCrossings,
  planCurveCrossings,
} from './crossings.js';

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
 * Whether a connector of this kind can hop: straight, elbowed and curved ones
 * all do (a curve's hops are cut into its bezier, ADR 0060).
 *
 * ponytail: a hand-drawn (`rough`) connector does not hop either — rough.js
 * draws its own jittered polyline, which takes no arc. Upgrade: split the
 * polyline at the hops, hand each run to `rc.linearPath`, and `rc.arc` over a
 * bump.
 */
function canHop(model: ConnectorElementModel): boolean {
  return !model.rough;
}

/**
 * A connector's path as the polyline a connector above it hops over: a curve
 * is sampled within one model unit of its bezier (`curvePolyline`).
 */
function polylineOf(connector: ConnectorElementModel): readonly IVec[] {
  return connector.mode === ConnectorMode.Curve
    ? curvePolyline(connector.absolutePath)
    : connector.absolutePath;
}

/**
 * The candidates of a plan: connectors alone, as a set. Unsorted on purpose —
 * the planner reads the paint order from `paintRanks`, and the grid's sort
 * by `compare` walks layers and group chains for every hopping connector on
 * every paint. One object for every search: no filter rebuilt per call.
 */
const CONNECTOR_SEARCH = {
  filter: (model: unknown) => model instanceof ConnectorElementModel,
  useSet: true,
} as const;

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
 * in), or `null` to draw the plain path. A curved connector gets a curve plan
 * (`planCurveCrossings`), any other a polyline plan.
 */
export function crossingPlanOf(
  model: ConnectorElementModel | LocalConnectorElementModel,
  renderer: CanvasRenderer
): ConnectorCrossingPlan | null {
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
  const below: (readonly IVec[])[] = [];
  // The search's filter already kept connectors alone.
  for (const other of renderer.grid.search(
    connector.elementBound,
    CONNECTOR_SEARCH
  ) as Set<ConnectorElementModel>) {
    // The rank before the field reads: about half the candidates are above.
    if ((ranks.get(other) ?? Infinity) >= own) continue;
    if (isPainted(other, localVisibility)) below.push(polylineOf(other));
  }

  // Planned on the canvas, where every path already is; a hop is a distance
  // along a segment or a parameter on a cubic, so only the points move to the
  // connector's own frame.
  const heads = {
    front: connector.frontEndpointStyle !== PointStyle.None,
    rear: connector.rearEndpointStyle !== PointStyle.None,
  };
  const [x, y] = connector.deserializedXYWH;
  const toOwnFrame = ([px, py]: IVec): IVec => [px - x, py - y];

  if (connector.mode === ConnectorMode.Curve) {
    const plan = planCurveCrossings(
      connector.absolutePath,
      below,
      connector.strokeWidth,
      heads
    );
    if (!plan) return null;
    return {
      ...plan,
      curves: plan.curves.map(cubic => cubic.map(toOwnFrame) as Cubic),
    };
  }

  const plan = planCrossings(
    connector.absolutePath,
    below,
    connector.strokeWidth,
    heads
  );
  if (!plan) return null;
  return { ...plan, points: plan.points.map(toOwnFrame) };
}
