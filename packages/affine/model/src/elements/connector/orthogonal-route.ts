import type { IVec } from '@labre/global/gfx';

/**
 * Whether a stored `orthogonalRoute` is one this client can use: a non-empty
 * list of finite points (ADR 0059). Anything else — a newer client's shape, a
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
    value.every(
      point =>
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1])
    )
  );
}
