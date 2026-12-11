/**
 * The Templates panel's catalogue as a host with no editor reads it
 * (`@labre/affine-gfx-template/catalogue`, ADR 0045 amendment of 2026-12-11),
 * held to the panel of a real editor.
 *
 * What it would catch:
 * - a panel whose tab order is no longer what data says it is: the built-in
 *   categories, then the categories no flag gates (the mind map's), then each
 *   framework's in `FRAMEWORK_DESCRIPTORS` order, then the auxiliary bundles'
 *   (`AUXILIARY_BUNDLES`). A host with no editor rebuilds the order from those
 *   lists; a registration moved in `extensions/view.ts` without its descriptor
 *   would show one order in the editor and another over MCP;
 * - a headless category that is a copy rather than the object the view
 *   extension registers;
 * - two templates with one `templateId`, a template with no name (it has no
 *   id), a category name with the `/` the id is split on, or a shipped
 *   template carrying `assets` or a sticker, which a placer with no blob
 *   store cannot honour (the catalogue's docblock promises there is none).
 */
import { ViewExtensionManager } from '@labre/affine-ext-loader';
import { aggregateTemplateCategory } from '@labre/affine-gfx-ddd-aggregate/interchange';
import { mindmapTemplateCategory } from '@labre/affine-gfx-mindmap/interchange';
import {
  TemplateCategoryIdentifier,
  templateManagerFor,
} from '@labre/affine-gfx-template';
import {
  builtInTemplateCategories,
  loadTemplates,
  templateId,
} from '@labre/affine-gfx-template/catalogue';
import { Container } from '@labre/global/di';
import type { BlockStdScope } from '@labre/std';
import { describe, expect, test } from 'vitest';

import { getInternalViewExtensions } from '../extensions/view.js';
import { type BlockFlags, OPTIONAL_BLOCKS } from '../flags.js';
import { AUXILIARY_BUNDLES, FRAMEWORK_DESCRIPTORS } from '../frameworks.js';

const ALL_OFF = Object.fromEntries(
  OPTIONAL_BLOCKS.map(block => [block, false])
) as BlockFlags;

/** The categories the view extensions of an edgeless editor register, in order. */
function contributed(flags: BlockFlags) {
  const manager = new ViewExtensionManager(getInternalViewExtensions(flags));
  const container = new Container();
  manager.get('edgeless').forEach(ext => ext.setup(container));
  const provider = container.provider();
  return {
    provider,
    categories: [...provider.getAll(TemplateCategoryIdentifier).values()],
  };
}

const names = (flags: BlockFlags) =>
  contributed(flags).categories.map(category => category.name);

describe('the catalogue a host with no editor reads', () => {
  test('the panel order is built-ins, ungated, descriptors, auxiliaries', async () => {
    const ungated = names(ALL_OFF);
    /** What one flag adds to an editor with every other flag off. */
    const ownedBy = (flag: string) =>
      names({ ...ALL_OFF, [flag]: true }).filter(n => !ungated.includes(n));

    const expected = [
      ...builtInTemplateCategories.map(category => category.name),
      ...ungated,
      ...FRAMEWORK_DESCRIPTORS.flatMap(descriptor => ownedBy(descriptor.id)),
      ...AUXILIARY_BUNDLES.flatMap(bundle =>
        bundle.extensions.flatMap(ext => (ext.flag ? ownedBy(ext.flag) : []))
      ),
    ];

    const { provider } = contributed({});
    const panel = await templateManagerFor({
      provider,
    } as unknown as BlockStdScope).categories();
    expect(panel).toEqual(expected);
    // Every framework contributes, so a descriptor that lost its category
    // shows here rather than as a shorter list that still matches.
    expect(ungated).toEqual(['Mind Map']);
    expect(FRAMEWORK_DESCRIPTORS.every(d => ownedBy(d.id).length > 0)).toBe(
      true
    );
  });

  test('the headless categories are the objects the editor registers', () => {
    const { categories } = contributed({});
    expect(categories).toContain(mindmapTemplateCategory);
    expect(categories).toContain(aggregateTemplateCategory);
  });

  test('every template has a unique id, and none needs a blob store', async () => {
    const categories = [
      ...builtInTemplateCategories,
      ...contributed({}).categories,
    ];
    const ids: string[] = [];
    for (const category of categories) {
      expect(category.name, 'a category name holds no "/"').not.toContain('/');
      for (const template of await loadTemplates(category)) {
        expect(template.name, `a template of ${category.name}`).toBeTruthy();
        expect(template.assets, templateId(category, template)).toBeUndefined();
        expect(template.type, templateId(category, template)).toBe('template');
        ids.push(templateId(category, template));
      }
    }
    expect(ids.length).toBeGreaterThan(100);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
});
