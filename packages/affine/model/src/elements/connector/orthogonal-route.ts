import type { IVec } from '@labre/global/gfx';

/**
 * The most points a stored route may hold. A hand-made route has a few dozen
 * at most (a segment drag adds two); the bound keeps a hostile or damaged
 * document — tens of thousands of points from a peer — from freezing every
 * viewer in the router, readonly ones included (ADR 0059).
 */
export const MAX_ORTHOGONAL_ROUTE_POINTS = 256;

/**
 * Whether a stored `orthogonalRoute` is one this client can use: a non-empty
 * list of at most {@link MAX_ORTHOGONAL_ROUTE_POINTS} finite points (ADR 0059). Anything else — a newer client's shape, a
 * damaged document, a peer's malformed write — is NOT a route: the router
 * draws the automatic one, and every transform (move, resize, paste,
 * inversion) leaves the stored value exactly as it found it rather than
 * throwing on it or writing `NaN` back.
 *
 * Lives in the model so the model's own transforms and the connector package's
 * router read one rule.
 */
export function isOrthogonalRoute(value: unknown): value is IVec[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_ORTHOGONAL_ROUTE_POINTS &&
    value.every(
      point =>
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1])
    )
  );
}
