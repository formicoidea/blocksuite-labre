import type { TranslationService } from '@labre/affine-shared/headless';
import { TranslationProvider } from '@labre/affine-shared/headless';
import type { BlockStdScope } from '@labre/std';

import type { Template, TemplateCategory } from './toolbar/template-type.js';

/**
 * `@labre/affine-gfx-template/catalogue` — the Templates panel's catalogue
 * with no editor behind it (ADR 0045, amendment of 2026-12-11), for a host
 * that reads, searches and places templates without a DOM, Lit or a `std`:
 * the Labre workspace connector over MCP.
 *
 * **What it holds.** The built-in categories in the panel's order
 * ({@link builtInTemplateCategories}: `Other`, then `Slides`), the panel's own
 * search predicate ({@link templateMatches}), a template's stable id
 * ({@link templateId}), its snapshot in a host's language
 * ({@link localizeTemplate}), and the slide-number rule an `afterInsert` hook
 * applies in the editor ({@link slideNumberOf}). The other categories that
 * can be built with no editor ship from their package's own `./interchange`
 * entry: the mind map's (`mindmapTemplateCategory`) and the DDD aggregate's
 * (`aggregateTemplateCategory`); the frameworks' composed templates, see
 * ADR 0045 (second amendment of 2026-12-11).
 *
 * The panel's order of all categories is stated in ADR 0045 (amendment of
 * 2026-12-11) and held by `template-catalogue-panel.unit.spec.ts`.
 *
 * **What stays in the editor.** `afterInsert` (it receives the editor's `std`
 * and the minted ids; Slides is the only built-in that has one, and
 * {@link slideNumberOf} is what it computes), and the `Saved frames` category,
 * which is the host's own `FrameTemplateProvider`.
 *
 * **Tables.** A template with `requiresBlock` (the slide masks that hold a
 * table) carries blocks beside its surface: the page's `affine:note` children,
 * owned by the frame through `childElementIds`. A placer that writes elements and
 * frames only must place them too, or leave the template out.
 *
 * **`assets` and stickers.** No shipped template carries `assets` or is a
 * `type: 'sticker'` today: every one is a `'template'` whose `content` is the
 * whole snapshot. `assets` are URLs the panel fetches into blobs on
 * insertion, so a placer with no blob store may refuse a template that has
 * them rather than place it without its images.
 *
 * Held editor-free by `interchange-headless.unit.spec.ts` in
 * `packages/affine/all`.
 */

export { slideNumberOf } from './builtin/slides/build.js';
export {
  makeTemplateSnapshot,
  type SurfaceElementsJSON,
  surfaceText,
  surfaceYMap,
} from './make-snapshot.js';
export {
  builtInTemplateCategories,
  loadTemplates,
  templateMatches,
} from './toolbar/builtin-templates.js';
export type { Template, TemplateCategory } from './toolbar/template-type.js';

/**
 * A template's identity across the catalogue: `<category name>/<template
 * name>`, both the English names, which are the stable identity (the drag
 * payload and the panel's cache key read `name`; the displayed name is
 * resolved from `nameKey`). `template-catalogue-panel.unit.spec.ts` in
 * `packages/affine/all` holds every id unique, every template named and no
 * category name with a `/`.
 */
export function templateId(
  category: Pick<TemplateCategory, 'name'>,
  template: Pick<Template, 'name'>
): string {
  if (template.name === undefined) {
    throw new Error(
      `templateId: a template of "${category.name}" has no name, hence no id`
    );
  }
  return `${category.name}/${template.name}`;
}

/**
 * The template's snapshot in the language of `translation`, with no editor:
 * the template's own `localize`, the one the panel runs at insertion, run
 * against a host that answers the translation seam and nothing else. So a
 * seed reads exactly as the panel would write it: `translateKey` asks
 * `translation.t(key, params)`, and an `undefined` or empty answer means "no
 * entry", for which the library fills its English fallback's `{{name}}`
 * placeholders itself.
 *
 * `translation` is the very object a host passes to `TranslationExtension`
 * (`TranslationService` of `@labre/affine-shared/services`). Without it, the
 * host answers no translation, and every seed is its English fallback: the
 * result equals `content`, the English build.
 *
 * **The result is the caller's to mutate.** It is always a fresh object,
 * never `content` itself (a template with no `localize` gets a
 * `structuredClone` of it): placing a snapshot rewrites it in place (the
 * template job's `replaceIdMiddleware`, the reason the panel clones before
 * inserting), and `content` is shared by every caller in the process.
 *
 * A `localize` that reads anything else from its `std` throws here: those are
 * templates derived from editor commands, which this catalogue does not
 * carry.
 */
export function localizeTemplate(
  template: Template,
  translation?: TranslationService
): unknown {
  if (!template.localize) return structuredClone(template.content);
  return template.localize(translationHost(translation));
}

/**
 * A `std` that answers `TranslationProvider`, as `translateKey` reads it, and
 * nothing else; with no `translation`, it answers that no host translates.
 */
function translationHost(translation?: TranslationService): BlockStdScope {
  const getOptional = (identifier: unknown) =>
    identifier === TranslationProvider ? (translation ?? null) : null;
  return { getOptional } as unknown as BlockStdScope;
}
