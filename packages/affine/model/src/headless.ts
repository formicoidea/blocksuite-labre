/**
 * `@labre/affine-model/headless` — the model's data with no element class
 * behind it: the enums and constants every surface element is written with,
 * and the pure geometry an interchange reader computes with (ADR 0012, P3 as
 * amended 2026-10-14).
 *
 * The package index re-exports every one of these unchanged; this entry
 * exists for a caller that must not load `@labre/std/gfx` (and with it Lit and
 * the drag-and-drop adapter): the headless `./interchange` entries of the
 * framework bundles. Held by `interchange-headless.unit.spec.ts` in
 * `packages/affine/all`. Add only from files that import nothing but
 * `@labre/global`, `zod` and types. Not `@toeverything/theme`: the theme reads
 * its palette from its own copy, `themes/palette-values.ts` (ADR 0045,
 * amendment of 2026-11-12).
 *
 * The theme's `DefaultTheme`, `Color`, `ColorScheme` and `resolveColor` joined with the
 * template catalogue (ADR 0045, amendment of 2026-12-11): the slide masks
 * and the generic diagrams are painted from it. It was already in this
 * graph through the mind map styles; only its exports are new here.
 */
export * from './consts/index.js';
export * from './elements/bpmn/consts.js';
export * from './elements/c4/consts.js';
export * from './elements/connector/end-label.js';
export * from './elements/mindmap/style.js';
export { DEFAULT_POLYGON_VERTICES } from './elements/shape/api/polygon.js';
export * from './elements/uml/consts.js';
export * from './elements/uml/lifeline.js';
export {
  type Color,
  ColorScheme,
  DefaultTheme,
  resolveColor,
} from './themes/index.js';
