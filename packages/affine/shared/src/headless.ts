/**
 * `@labre/affine-shared/headless` — the few shared helpers an interchange
 * reader or writer calls, with no editor behind them (ADR 0012, P3 as amended
 * 2026-10-14). The barrels (`./consts`, `./services`, `./utils`) re-export the
 * same bindings; this entry exists for the headless `./interchange` graphs,
 * held by `interchange-headless.unit.spec.ts` in `packages/affine/all`.
 *
 * The translation seam and three chrome wordings joined it with the template
 * catalogue (ADR 0045, amendment of 2026-12-11): a template's seeds are
 * resolved by `translateKey` against a host that answers
 * `TranslationProvider` alone, and the slide masks are set in the heading
 * scale. The translation-service module imports `@labre/global/di` and types.
 */
export { HEADING_SCALE } from './consts/heading.js';
export { NOTATION_NEUTRALS } from './consts/notation.js';
export {
  BLOCK_TYPE_QUOTE,
  CATALOGUE_OTHER,
  type ChromeWording,
  MINDMAP_NAME,
} from './services/translation-service/chrome.js';
export {
  fillPlaceholders,
  translateKey,
  TranslationProvider,
  type TranslationParams,
  type TranslationService,
} from './services/translation-service/index.js';
export { safeFilename } from './utils/file/filesys.js';
