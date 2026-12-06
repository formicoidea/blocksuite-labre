/**
 * Why this spec exists (#804): the "/" menu items of the Figma, GitHub, Loom
 * and YouTube embeds carried bare English literals and no `nameWording` /
 * `descriptionWording` / `captionWording`, so a French host saw them in
 * English (the widget falls back to the literal,
 * `widgets/slash-menu/src/utils.ts`). Their folders are `deferred` surfaces of
 * the literal ratchet (`DEFERRED_DIRS` in affine/all `literals.unit.spec.ts`),
 * which is why nothing failed. Each item now resolves every displayed word
 * through a `com.labre.embed.<service>.slash.*` wording, its English `name`
 * kept as the search key.
 */
import { describe, expect, test } from 'vitest';

import { embedFigmaSlashMenuConfig } from '../embed-figma-block/configs/slash-menu.js';
import { embedGithubSlashMenuConfig } from '../embed-github-block/configs/slash-menu.js';
import { embedLoomSlashMenuConfig } from '../embed-loom-block/configs/slash-menu.js';
import { embedYoutubeSlashMenuConfig } from '../embed-youtube-block/configs/slash-menu.js';
import { EMBED_WORDINGS } from '../translations.js';

type KeyedItem = {
  name: string;
  nameWording?: readonly string[];
  descriptionWording?: readonly string[];
  tooltip?: { captionWording?: readonly string[] };
};

const CASES = [
  ['figma', embedFigmaSlashMenuConfig],
  ['github', embedGithubSlashMenuConfig],
  ['loom', embedLoomSlashMenuConfig],
  ['youtube', embedYoutubeSlashMenuConfig],
] as const;

describe('#804 embed slash items are keyed', () => {
  test.each(CASES)(
    '%s: name, description and caption carry keys',
    (service, config) => {
      const [item] = config.items as unknown as [KeyedItem];
      const wordings = [
        item.nameWording,
        item.descriptionWording,
        item.tooltip?.captionWording,
      ];
      const prefix = `com.labre.embed.${service}.slash.`;

      expect(wordings.filter(w => !w?.[0]?.startsWith(prefix))).toEqual([]);
      // Declared in the package's manifest contribution, so the host's
      // catalogue can find it.
      expect(
        wordings.filter(
          w => !(EMBED_WORDINGS as readonly unknown[]).includes(w)
        )
      ).toEqual([]);
      // The English name stays the search key and equals the name's fallback.
      expect(item.nameWording?.[1]).toBe(item.name);
    }
  );
});
