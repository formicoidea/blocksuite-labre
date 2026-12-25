/**
 * The clipboard adapter of a host may leave its files in
 * `uploadingAssetsMap` and count on the page's clipboard to store and name
 * them. No adapter of the library does it any more, so nothing else here would
 * notice the day the middleware is unmounted, or the ids are no longer paired
 * again: the host's file would be lost without a word.
 */
import { ImageAdapter } from '@labre/affine-shared/adapters';
import { sha } from '@labre/global/utils';
import { ClipboardAdapterConfigExtension } from '@labre/std';
import type { SliceSnapshot } from '@labre/store';
import type { Subject } from 'rxjs';
import { expect, test, vi } from 'vitest';

import { FileServer, mountPage, namedFiles } from './utils/mounted-page.js';

const MIME = 'application/x-host-picture';

/** Writes the block first, and leaves its file for the clipboard to name. */
class HostAdapter extends ImageAdapter {
  override async toSliceSnapshot({
    assets,
    file: files,
    pageId,
    workspaceId,
  }: Parameters<ImageAdapter['toSliceSnapshot']>[0]): Promise<SliceSnapshot> {
    const content = files.map((blob, i) => {
      const id = `host-${i}`;
      assets?.uploadingAssetsMap.set(id, {
        blob,
        mapInto: sourceId => ({ sourceId }),
      });
      return {
        type: 'block' as const,
        flavour: 'affine:image',
        id,
        props: { size: blob.size },
        children: [],
      };
    });
    return { type: 'slice', content, pageId, workspaceId };
  }
}

test('a file left in uploadingAssetsMap is stored and named', async () => {
  const server = new FileServer();
  const { std, store, paragraph, leave } = await mountPage(server, undefined, [
    ClipboardAdapterConfigExtension({
      mimeType: MIME,
      adapter: HostAdapter,
      priority: 1000,
    }),
  ]);
  try {
    const files = [1, 2].map(
      byte => new File([new Uint8Array([byte])], `${byte}`, { type: MIME })
    );
    const event = Object.assign(new Event('paste'), {
      clipboardData: { types: ['Files'], files, getData: () => '' },
    }) as unknown as ClipboardEvent;
    await std.clipboard.paste(event, store, store.getParent(paragraph.id)!.id);

    const ids = await Promise.all(
      files.map(async file => sha(await file.arrayBuffer()))
    );
    await vi.waitFor(() => expect(namedFiles(store)).toEqual(ids));
    await vi.waitFor(() => expect([...server.stored.keys()]).toEqual(ids));
  } finally {
    leave();
  }
});

// Each paste left a listener for the life of the page, one more call for every
// block drawn.
test('a paste that brings no such file leaves nothing listening', async () => {
  const { std, store, paragraph, leave } = await mountPage(new FileServer());
  try {
    const listeners = () =>
      (std.view.viewUpdated as Subject<unknown>).observers.length;
    const note = store.getParent(paragraph.id)!.id;
    const before = listeners();
    for (let i = 0; i < 10; i++) {
      await std.clipboard.pasteBlockSnapshot(
        {
          type: 'block',
          id: `pasted-${i}`,
          flavour: 'affine:divider',
          props: {},
          children: [],
        },
        store,
        note
      );
    }
    expect(store.getModelsByFlavour('affine:divider')).toHaveLength(10);
    expect(listeners()).toBe(before);
  } finally {
    leave();
  }
});
