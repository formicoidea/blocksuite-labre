/**
 * Why this spec exists (#804): the "/" menu items of the Figma, GitHub, Loom
 * and YouTube embeds carried bare English literals and no `nameWording` /
 * `descriptionWording` / `captionWording`, so a French host saw them in
 * English (the widget falls back to the literal,
 * `widgets/slash-menu/src/utils.ts`). Their folders are `deferred` surfaces of
 * the literal ratchet (`DEFERRED_DIRS` in affine/all `literals.unit.spec.ts`),
 * which is why nothing failed.
 *
 * Asserted on what the menu DISPLAYS: each item goes through the widget's own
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
  type SlashMenuConfig,
} from '@labre/affine-widget-slash-menu';
import type { BlockStdScope } from '@labre/std';
import { describe, expect, test } from 'vitest';

import { embedFigmaSlashMenuConfig } from '../embed-figma-block/configs/slash-menu.js';
import { embedGithubSlashMenuConfig } from '../embed-github-block/configs/slash-menu.js';
import { embedLoomSlashMenuConfig } from '../embed-loom-block/configs/slash-menu.js';
import { embedYoutubeSlashMenuConfig } from '../embed-youtube-block/configs/slash-menu.js';

/** A fake catalogue: every key reads back as "FR <key>". */
const french: TranslationService = { t: key => `FR ${key}` };

const stdWith = (service?: TranslationService) =>
  ({
    getOptional: (id: unknown) =>
      id === TranslationProvider ? (service ?? null) : null,
  }) as unknown as BlockStdScope;

function displayed(config: SlashMenuConfig, std: BlockStdScope) {
  const [item] = config.items as unknown as [SlashMenuActionItem];
  return [
    resolveSlashItemName(std, item),
    resolveSlashItemDescription(std, item),
    item.tooltip && resolveSlashTooltipCaption(std, item.tooltip),
  ];
}

const CASES = [
  [
    'figma',
    embedFigmaSlashMenuConfig,
    ['Figma', 'Embed a Figma document.', 'Figma'],
    ['name', 'description', 'name'],
  ],
  [
    'github',
    embedGithubSlashMenuConfig,
    ['GitHub', 'Link to a GitHub repository.', 'GitHub Repo'],
    ['name', 'description', 'caption'],
  ],
  [
    'loom',
    embedLoomSlashMenuConfig,
    ['Loom', 'Embed a Loom video.', 'Loom'],
    ['name', 'description', 'name'],
  ],
  [
    'youtube',
    embedYoutubeSlashMenuConfig,
    ['YouTube', 'Embed a YouTube video.', 'YouTube Video'],
    ['name', 'description', 'caption'],
  ],
] as const;

describe('#804 embed slash items are displayed through the catalogue', () => {
  test.each(CASES)(
    '%s: a French host sees catalogue words',
    (service, config, _english, keys) => {
      expect(displayed(config, stdWith(french))).toEqual(
        keys.map(key => `FR com.labre.embed.${service}.slash.${key}`)
      );
    }
  );

  test.each(CASES)(
    '%s: no catalogue keeps the English fallback',
    (_service, config, english) => {
      expect(displayed(config, stdWith())).toEqual(english);
    }
  );
});
