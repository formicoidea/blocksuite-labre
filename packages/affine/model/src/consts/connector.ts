import { createEnumMap } from '../utils/enum.js';

export enum ConnectorEndpoint {
  Front = 'Front',
  Rear = 'Rear',
}

/**
 * The endpoint head painted at each end of a connector.
 *
 * **These string values are PERSISTED.** Every connector stores two of them
 * (`frontEndpointStyle` / `rearEndpointStyle`, see
 * `../elements/connector/connector.ts`), so the enum is **append-only**: a
 * member may be added, never renamed, never removed, and never given a
 * different string value. Renaming one would silently turn every stored
 * connector that carries it into an unknown style.
 *
 * **Adding a member is safe in both directions.** The canvas `renderEndpoint`
 * switch (`@labre/affine-gfx-connector`) and the DOM renderer's
 * `createArrowMarker` both have **no `default` branch** on purpose: a client
 * built before a member was added simply paints no head for it. The connector
 * itself, its geometry, its label and its bindings all still load and still
 * round-trip — degraded, never broken. The reverse is free: an older document
 * only ever carries members that already existed.
 *
 * `TriangleHollow` and `DiamondHollow` are the UML 2.5.1 heads — a hollow
 * closed triangle for generalization and realization, a hollow diamond for
 * shared aggregation. They are the same geometry as `Triangle` / `Diamond`,
 * filled with the notation card fill instead of the stroke colour; see
 * `docs/adr/0016-hollow-endpoint-styles.md`.
 */
export enum PointStyle {
  Arrow = 'Arrow',
  Circle = 'Circle',
  Diamond = 'Diamond',
  None = 'None',
  Triangle = 'Triangle',
  TriangleHollow = 'TriangleHollow',
  DiamondHollow = 'DiamondHollow',
}

export const PointStyleMap = createEnumMap(PointStyle);

export const DEFAULT_FRONT_ENDPOINT_STYLE = PointStyle.None;

export const DEFAULT_REAR_ENDPOINT_STYLE = PointStyle.Arrow;

export const CONNECTOR_LABEL_MAX_WIDTH = 280;

export enum ConnectorLabelOffsetAnchor {
  Bottom = 'bottom',
  Center = 'center',
  Top = 'top',
}

export enum ConnectorMode {
  Straight,
  Orthogonal,
  Curve,
}

export const DEFAULT_CONNECTOR_MODE = ConnectorMode.Curve;

/**
 * How a connector draws where it crosses a connector painted BELOW it — the
 * network-diagram "line jump" (ADR 0060).
 *
 * - `bump`: a half-circle hop over the lower connector;
 * - `gap`: the stroke is interrupted across it (draw.io's "gap").
 *
 * **These string values are PERSISTED** (`ConnectorElementModel.crossing`), so
 * the list is **append-only**. There is no `flat` member on purpose: flat, the
 * behaviour of every connector before ADR 0060, is the ABSENT key, so a
 * connector that never hops stores exactly what it always did. A renderer
 * meeting a value it does not know paints flat.
 */
export type ConnectorCrossing = 'bump' | 'gap';

/** Every {@link ConnectorCrossing}, in menu order. Append-only, like the type. */
export const CONNECTOR_CROSSINGS = [
  'bump',
  'gap',
] as const satisfies readonly ConnectorCrossing[];
