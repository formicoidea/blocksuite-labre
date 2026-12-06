/**
 * Why this spec exists (#804): the "/" menu's Table item showed its name,
 * description and tooltip caption in English under a French host, because the
 * item carried bare literals and no `nameWording` / `descriptionWording` /
 * `captionWording` (the widget falls back to the literal,
 * `widgets/slash-menu/src/utils.ts`). The literal ratchet did not catch it:
 * the whole `packages/affine/blocks/table/` directory is a `deferred` surface
 * (`DEFERRED_DIRS` in affine/all `literals.unit.spec.ts`).
 *
 * Asserted on what the menu DISPLAYS: the item goes through the widget's own
 * resolvers, with a host catalogue and without one.
 */
import {
  TranslationProvider,
  type TranslationService,
} from '@labre/affine-shared/services';
import {
  resolveSlashItemDescription,
  resolveSlashItemName,
  resolveSlashTooltipCaption,
  type SlashMenuActionItem,
} from '@labre/affine-widget-slash-menu';
import type { BlockStdScope } from '@labre/std';
import { describe, expect, test } from 'vitest';

import { tableSlashMenuConfig } from '../configs/slash-menu.js';

const FRENCH: Record<string, string> = {
  'com.labre.table.slash-menu.name': 'Tableau',
  'com.labre.table.slash-menu.description': 'Créer un tableau simple.',
};

const stdWith = (service?: TranslationService) =>
  ({
    getOptional: (id: unknown) =>
      id === TranslationProvider ? (service ?? null) : null,
  }) as unknown as BlockStdScope;

const french: TranslationService = { t: key => FRENCH[key] ?? '' };

const [item] = tableSlashMenuConfig.items as unknown as [SlashMenuActionItem];

function displayed(std: BlockStdScope) {
  return {
    name: resolveSlashItemName(std, item),
    description: resolveSlashItemDescription(std, item),
    caption: item.tooltip && resolveSlashTooltipCaption(std, item.tooltip),
  };
}

describe('#804 table slash item is displayed through the catalogue', () => {
  test('a French host sees French words', () => {
    expect(displayed(stdWith(french))).toEqual({
      name: 'Tableau',
      description: 'Créer un tableau simple.',
      caption: 'Tableau',
    });
  });

  test('no catalogue keeps the English fallback, and the search key', () => {
    expect(displayed(stdWith())).toEqual({
      name: 'Table',
      description: 'Create a simple table.',
      caption: 'Table',
    });
    expect(item.name).toBe('Table');
  });
});
