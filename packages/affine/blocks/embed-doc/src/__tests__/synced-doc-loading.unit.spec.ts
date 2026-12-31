import { LinkedDocContentResolverIdentifier } from '@labre/affine-shared/services';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { EmbedSyncedDocBlockComponent } from '../embed-synced-doc-block/embed-synced-doc-block.js';

/**
 * A page embedded while the document is open has no content in memory. The
 * block waited for a root nobody had been asked for: « Loading… » for good.
 */
function embed(resolve: (doc: { root: object | null }) => void) {
  const syncedDoc = {
    meta: { trash: false },
    loaded: true,
    root: null as object | null,
    slots: { rootAdded: new Subject<void>() },
  };
  const asked: string[] = [];
  const resolver = {
    resolve: (id: string) => {
      asked.push(id);
      resolve(syncedDoc);
    },
    timeoutMs: 0,
  };
  const block = {
    _loading: false,
    _error: false,
    _deleted: false,
    _cycle: false,
    _loadId: 0,
    _lateRoot: null,
    _checkCycle: () => {},
    disposables: { add: () => {} },
    refreshData: vi.fn(),
    model: { props: { pageId: 'page' } },
    std: {
      getOptional: (key: unknown) =>
        key === LinkedDocContentResolverIdentifier ? resolver : null,
    },
    syncedDoc,
  };
  const load = () =>
    (
      EmbedSyncedDocBlockComponent.prototype as unknown as {
        _load: () => Promise<void>;
      }
    )._load.call(block as never);
  return { asked, block, load, syncedDoc };
}

describe('embedded page with no content in memory', () => {
  it('asks the host for it', async () => {
    const { asked, block, load } = embed(doc => (doc.root = {}));
    await load();
    expect(asked).toEqual(['page']);
    expect(block).toMatchObject({ _loading: false, _error: false });
  });

  it('says so when nothing comes, and draws it if it comes late', async () => {
    const { block, load, syncedDoc } = embed(() => {});
    await load();
    expect(block).toMatchObject({ _loading: false, _error: true });
    syncedDoc.slots.rootAdded.next();
    expect(block.refreshData).toHaveBeenCalled();
  });

  it('leaves the state to a newer load', async () => {
    const { block, load, syncedDoc } = embed(() => {});
    const stale = load();
    syncedDoc.meta.trash = true;
    await load();
    await stale;
    expect(block).toMatchObject({ _deleted: true, _error: false });
  });

  it('follows a late root once, however many loads failed', async () => {
    const { block, load, syncedDoc } = embed(() => {});
    await load();
    await load();
    syncedDoc.slots.rootAdded.next();
    expect(block.refreshData).toHaveBeenCalledOnce();
  });
});
