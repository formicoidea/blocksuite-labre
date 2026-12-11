/**
 * The snapshot markers of a surface `Y.Text` and `Y.Map` field: std's
 * `SURFACE_TEXT_UNIQ_IDENTIFIER` and `SURFACE_YMAP_UNIQ_IDENTIFIER`, written
 * out because the template catalogue loads no std (ADR 0045, amendment of
 * 2026-12-11). Stored in every snapshot, so they never move;
 * `template-catalogue.unit.spec.ts` holds them to std's.
 */
export const SURFACE_TEXT_MARKER = 'affine:surface:text';
export const SURFACE_YMAP_MARKER = 'affine:surface:ymap';

const KEY_DIGITS =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/**
 * The `n`th key `fractional-indexing` hands out from nothing onward
 * (`generateKeyBetween(previous, null)` from `null`): `a0`…`az`, then
 * `b00`…`bzz`. Written out for the same reason as the markers above, like
 * the mind map's `mindmapChildIndex`; `template-catalogue.unit.spec.ts` holds
 * it to the package. 3 906 keys, far beyond any template; past them it
 * throws rather than mint a key out of order.
 */
export function templateIndexKey(n: number): string {
  const base = KEY_DIGITS.length;
  if (n < base) return `a${KEY_DIGITS[n]}`;
  const m = n - base;
  if (m >= base * base) {
    throw new Error(`templateIndexKey: ${n} is past the last two-digit key`);
  }
  return `b${KEY_DIGITS[Math.floor(m / base)]}${KEY_DIGITS[m % base]}`;
}
