---
'@labre/affine-gfx-template': minor
'@labre/affine-gfx-mindmap': minor
'@labre/affine-gfx-ddd-aggregate': minor
'@labre/affine-shared': minor
'@labre/affine-model': minor
'@labre/affine': minor
---

A host with no editor (a server, the Labre workspace connector) can now read, search, localize and place the Templates panel's catalogue: `@formicoidea/labre-core/gfx/template/catalogue` exports the built-in categories in the panel's order (`builtInTemplateCategories`: Other, then Slides), the panel's own search predicate (`templateMatches`), `loadTemplates`, a template's stable id (`templateId(category, template)`, `<category name>/<template name>` in English), `localizeTemplate(template, translation?)`, which takes the object you pass to `TranslationExtension` and returns the snapshot the panel would insert in that language (the English build without one), always a fresh copy you may mutate, and `slideNumberOf`, the rank a slide mask's last element (its number) is given after insertion. The Mind Map category is `mindmapTemplateCategory` on `@formicoidea/labre-core/gfx/mindmap/interchange`, the Aggregate Design Canvas's `aggregateTemplateCategory` on the new `@formicoidea/labre-framework-ddd-aggregate/interchange`; these entries load no DOM, no Lit and no editor. The nine frameworks' full template categories still need the editor (their hand-composed templates do not: each framework's `...ComposedTemplateCategory` on its `/interchange`). `@formicoidea/labre-core/shared/headless` gains `translateKey`, `TranslationProvider`, `HEADING_SCALE` and three chrome wordings, `@formicoidea/labre-core/model/headless` `DefaultTheme`, `Color`, `ColorScheme` and `resolveColor`. Every template inserts exactly what it inserted before; nothing new is stored.
