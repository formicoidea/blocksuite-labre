/**
 * Why this spec exists (#804): the "/" menu's Table item showed its name,
 * description and tooltip caption in English under a French host, because the
 * item carried bare literals and no `nameWording` / `descriptionWording` /
 * `captionWording` (the widget falls back to the literal,
 * `widgets/slash-menu/src/utils.ts`). The literal ratchet did not catch it:
 * the whole `packages/affine/blocks/table/` directory is a `deferred` surface
 * (`DEFERRED_DIRS` in affine/all `literals.unit.spec.ts`). The item now
 * mirrors the callout's: English `name` kept as the search key, every
 * displayed word resolved through a `com.labre.table.slash-menu.*` wording.
 */
import { describe, expect, test } from 'vitest';

import { tableSlashMenuConfig } from '../configs/slash-menu.js';

describe('#804 table slash item is keyed', () => {
  test('name, description and tooltip caption carry com.labre.* keys', () => {
    const [item] = tableSlashMenuConfig.items as unknown as [
      {
        name: string;
        nameWording?: readonly string[];
        descriptionWording?: readonly string[];
        tooltip?: { captionWording?: readonly string[] };
      },
    ];

    expect(item.name).toBe('Table');
    expect(item.nameWording).toEqual([
      'com.labre.table.slash-menu.name',
      'Table',
    ]);
    expect(item.descriptionWording).toEqual([
      'com.labre.table.slash-menu.description',
      'Create a simple table.',
    ]);
    // The caption repeats the name, as the callout's does.
    expect(item.tooltip?.captionWording).toBe(item.nameWording);
  });
});
