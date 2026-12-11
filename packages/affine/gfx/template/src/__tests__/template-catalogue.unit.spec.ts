/**
 * The editor-free template catalogue (`./catalogue`, ADR 0045 amendment of
 * 2026-12-11): what a host with no editor (the Labre workspace connector)
 * reads, searches, localizes and places.
 *
 * What it would catch:
 * - a catalogue that drifts from the panel: a copied category list, a second
 *   search predicate, a slide-number rule of its own;
 * - a `localizeTemplate` that is not the panel's translation path (it must
 *   give, seed for seed, what `localize` gives on an editor with the same
 *   `TranslationExtension`), or that alters `content` with no host;
 * - a marker or an index key of `makeTemplateSnapshot` that moved away from
 *   std's when the import of `@labre/std/gfx` was written out: both are
 *   stored in every template inserted.
 */
import { TranslationExtension } from '@labre/affine-shared/services';
import { Container } from '@labre/global/di';
import type { BlockStdScope } from '@labre/std';
import {
  generateKeyBetween,
  SURFACE_TEXT_UNIQ_IDENTIFIER,
  SURFACE_YMAP_UNIQ_IDENTIFIER,
} from '@labre/std/gfx';
import { describe, expect, it } from 'vitest';

import { slideNumberOf as slideNumberRule } from '../builtin/slides/build.js';
import {
  builtInTemplateCategories,
  localizeTemplate,
  slideNumberOf,
  templateId,
  templateMatches,
} from '../catalogue.js';
import {
  SURFACE_TEXT_MARKER,
  SURFACE_YMAP_MARKER,
  templateIndexKey,
} from '../snapshot-keys.js';
import {
  builtInTemplates,
  templateMatches as panelPredicate,
} from '../toolbar/builtin-templates.js';
import type { Template } from '../toolbar/template-type.js';
import { SWOT_SEED_STRENGTHS } from '../translations.js';

const builtIns = builtInTemplateCategories.flatMap(category =>
  (category.templates as Template[]).map(template => ({ category, template }))
);

/** The std an editor with this host's `TranslationExtension` would hand. */
function editorStd(t: (key: string) => string | undefined): BlockStdScope {
  const container = new Container();
  TranslationExtension({ t, language: 'fr' }).setup(container);
  const provider = container.provider();
  return {
    provider,
    getOptional: provider.getOptional.bind(provider),
  } as unknown as BlockStdScope;
}

const upper = (key: string) => key.toUpperCase();

describe('the catalogue is the panel', () => {
  it('lists the built-in categories the panel lists, in its order', async () => {
    expect(builtInTemplateCategories.map(c => c.name)).toEqual([
      'Other',
      'Slides',
    ]);
    await expect(builtInTemplates.categories()).resolves.toEqual(
      builtInTemplateCategories.map(c => c.name)
    );
  });

  it('searches with the panel predicate and numbers slides with its rule', () => {
    expect(templateMatches).toBe(panelPredicate);
    expect(slideNumberOf).toBe(slideNumberRule);
  });
});

describe('templateId', () => {
  it('is the category name and the template name, both English', () => {
    const swot = builtIns.find(({ template }) => template.name === 'SWOT')!;
    expect(templateId(swot.category, swot.template)).toBe('Other/SWOT');
  });

  it('refuses a template with no name', () => {
    expect(() =>
      templateId({ name: 'Other' }, { name: undefined })
    ).toThrowError('no name');
  });
});

describe('localizeTemplate', () => {
  it('builds content with no translation', () => {
    for (const { template } of builtIns) {
      expect(localizeTemplate(template)).toEqual(template.content);
    }
  });

  it('hands back a snapshot the caller may mutate, content untouched', () => {
    // Placing a snapshot rewrites it in place (`replaceIdMiddleware`): a
    // result that WAS `content` would corrupt the catalogue for the process.
    const withoutLocalize: Template = {
      name: 'Plain',
      type: 'template',
      content: { blocks: { id: 'block:x' } },
    };
    for (const template of [
      ...builtIns.map(({ template }) => template),
      withoutLocalize,
    ]) {
      for (const translation of [undefined, { t: upper }]) {
        const before = structuredClone(template.content);
        const result = localizeTemplate(template, translation) as {
          blocks: { id: string };
        };
        expect(result).not.toBe(template.content);
        result.blocks.id = 'mutated';
        expect(template.content).toEqual(before);
      }
    }
  });

  it('builds exactly content when the host has no entry', () => {
    // "No entry" is `undefined` or `''`: the English fallback, its
    // placeholders filled by the library (the Gantt's "Week {{n}}").
    for (const t of [() => undefined, () => '']) {
      for (const { template } of builtIns) {
        expect(localizeTemplate(template, { t })).toEqual(template.content);
      }
    }
  });

  it('runs the panel path: the same snapshot localize gives in an editor', () => {
    for (const { template } of builtIns) {
      expect(localizeTemplate(template, { t: upper })).toEqual(
        template.localize!(editorStd(upper))
      );
    }
  });

  it('writes the host words into the seeds', () => {
    const swot = builtIns.find(({ template }) => template.name === 'SWOT')!;
    const [strengthsKey] = SWOT_SEED_STRENGTHS;
    const t = (key: string) => (key === strengthsKey ? 'Forces' : undefined);
    const localized = JSON.stringify(localizeTemplate(swot.template, { t }));
    expect(localized).toContain('"insert":"Forces"');
    expect(JSON.stringify(swot.template.content)).not.toContain('Forces');
    // A slide's frame title is a seed too.
    const cover = builtIns.find(
      ({ category }) => category.name === 'Slides'
    )!.template;
    expect(JSON.stringify(localizeTemplate(cover, { t: upper }))).toContain(
      `"insert":"${cover.nameKey!.toUpperCase()}"`
    );
  });
});

describe('makeTemplateSnapshot loads no std', () => {
  it('writes the markers std reads', () => {
    expect(SURFACE_TEXT_MARKER).toBe(SURFACE_TEXT_UNIQ_IDENTIFIER);
    expect(SURFACE_YMAP_MARKER).toBe(SURFACE_YMAP_UNIQ_IDENTIFIER);
  });

  it('mints the keys fractional-indexing mints, to the last one', () => {
    // `a0`…`az`, then `b00`…`bzz`: 62 one-digit keys, 62 × 62 two-digit ones.
    const DIGITS = 62;
    const KEY_COUNT = DIGITS + DIGITS * DIGITS;
    let previous: string | null = null;
    for (let n = 0; n < KEY_COUNT; n++) {
      previous = generateKeyBetween(previous, null);
      expect(templateIndexKey(n), `key ${n}`).toBe(previous);
    }
    expect(() => templateIndexKey(KEY_COUNT)).toThrowError('past the last');
  });
});
