/**
 * Picking a doc in quick search inserts a link without the editor-setting
 * seam (#895).
 *
 * `insertLinkByQuickSearchCommand` read `EditorSettingProvider` with
 * `std.get`, before the mode check, so a host that registers
 * `QuickSearchExtension` but no `EditorSettingExtension` got a rejected
 * `insertedLinkType` and no link, in page mode too where the setting is not
 * used. The seams table (docs/integrate/04-host-seams.md) promises the
 * defaults of `GeneralSettingSchema` instead; this is the test that runs the
 * command without the provider.
 */
import {
  insertEmbedLinkedDocCommand,
  insertEmbedSyncedDocCommand,
} from '@labre/affine-block-embed-doc';
import {
  DocModeProvider,
  QuickSearchProvider,
} from '@labre/affine-shared/services';
import { Container } from '@labre/global/di';
import { describe, expect, test, vi } from 'vitest';

import { insertLinkByQuickSearchCommand } from '../commands/insert-link-by-quick-search';

function runWithoutSettingSeam(mode: 'page' | 'edgeless') {
  const container = new Container();
  container.addValue(DocModeProvider, {
    getEditorMode: () => mode,
  } as never);
  const provider = container.provider();
  const exec = vi.fn();
  const std = {
    get: (id: never) => provider.get(id),
    getOptional: (id: unknown) =>
      id === QuickSearchProvider
        ? { openQuickSearch: () => Promise.resolve({ docId: 'other' }) }
        : provider.getOptional(id as never),
    command: { exec },
  };
  let out: { insertedLinkType: Promise<unknown> } | undefined;
  insertLinkByQuickSearchCommand({ std } as never, o => {
    out = o;
  });
  return { insertedLinkType: out!.insertedLinkType, exec };
}

describe('the quick-search link without EditorSettingExtension (#895)', () => {
  test('page mode inserts a linked doc', async () => {
    const { insertedLinkType, exec } = runWithoutSettingSeam('page');

    await expect(insertedLinkType).resolves.toEqual({
      flavour: 'affine:embed-linked-doc',
    });
    expect(exec).toHaveBeenCalledTimes(1);
    expect(exec.mock.calls[0][0]).toBe(insertEmbedLinkedDocCommand);
  });

  test('edgeless mode inserts the schema default view', async () => {
    const { insertedLinkType, exec } = runWithoutSettingSeam('edgeless');

    await expect(insertedLinkType).resolves.toEqual({
      flavour: 'affine:embed-synced-doc',
    });
    expect(exec).toHaveBeenCalledTimes(1);
    expect(exec.mock.calls[0][0]).toBe(insertEmbedSyncedDocCommand);
  });
});
