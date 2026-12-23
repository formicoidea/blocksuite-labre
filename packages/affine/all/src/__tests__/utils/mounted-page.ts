import { ViewExtensionManager } from '@labre/affine-ext-loader';
import { BlockStdScope } from '@labre/std';
import { type ExtensionType, type Store, WorkspaceImpl } from '@labre/store';
import type { BlobSource, BlobState } from '@labre/sync';
import { BehaviorSubject } from 'rxjs';
import { expect, vi } from 'vitest';
import * as Y from 'yjs';

import { getInternalViewExtensions } from '../../extensions/view.js';
import { testStoreExtensions } from './store.js';

const MOUNT_TIMEOUT = 5_000;

const IDLE: BlobState = {
  uploading: false,
  downloading: false,
  overSize: false,
  errorMessage: null,
  needUpload: false,
  needDownload: false,
};

/**
 * What the people on a page share: the stored files, and what the storage does
 * to the next upload.
 */
export class FileServer {
  readonly stored = new Map<string, Blob>();

  /** The files `set` was called with, in order. */
  readonly offered: string[] = [];

  /** Files over the quota: refused before `set` answers. */
  isRefused: (blob: Blob) => boolean = () => false;

  /** What an upload waits for before it lands. Rejects for a broken network. */
  network: Promise<void> = Promise.resolve();

  /** What `set` waits for before it answers, for a host that is slow to. */
  answer: Promise<void> = Promise.resolve();
}

/**
 * One person's side of a host that answers `set` before the upload ends, keeps
 * the bytes meanwhile, and offers a retry when it fails.
 */
function filesOf(server: FileServer): BlobSource {
  const held = new Map<string, Blob>();
  const states = new Map<string, BehaviorSubject<BlobState>>();
  const stateOf = (key: string) => {
    const state = states.get(key) ?? new BehaviorSubject(IDLE);
    states.set(key, state);
    return state;
  };
  const upload = async (key: string) => {
    const blob = held.get(key);
    if (!blob) return false;
    stateOf(key).next({ ...IDLE, uploading: true });
    try {
      await server.network;
      server.stored.set(key, blob);
      held.delete(key);
      stateOf(key).next(IDLE);
      return true;
    } catch {
      stateOf(key).next({
        ...IDLE,
        errorMessage: 'Upload failed',
        needUpload: true,
      });
      return false;
    }
  };
  return {
    name: 'server',
    readonly: false,
    get: async key => {
      const blob = held.get(key);
      if (!blob) return server.stored.get(key) ?? null;
      // A block clears its state right before it asks: said again after.
      queueMicrotask(() => stateOf(key).next({ ...stateOf(key).value }));
      return blob;
    },
    set: async (key, blob) => {
      server.offered.push(key);
      await server.answer;
      if (server.isRefused(blob)) throw new Error('quota exceeded');
      held.set(key, blob);
      void upload(key);
      return key;
    },
    delete: async () => {},
    list: async () => [],
    blobState$: stateOf,
    upload,
  };
}

/**
 * The real page editor, mounted: one person on `server`'s page. `seed` is the
 * page another person has, `extensions` what the host adds to the editor.
 */
export async function mountPage(
  server: FileServer,
  seed?: Y.Doc,
  extensions: ExtensionType[] = []
) {
  const workspace = new WorkspaceImpl({
    id: 'mounted-page',
    blobSources: { main: filesOf(server) },
  });
  workspace.storeExtensions = testStoreExtensions;
  workspace.meta.initialize();
  const page = workspace.createDoc('page');
  const doc = page.spaceDoc;
  if (seed) Y.applyUpdate(doc, Y.encodeStateAsUpdate(seed), 'sync');
  const store = page.getStore({ id: 'page' });
  store.load(() => {
    if (seed) return;
    const root = store.addBlock('affine:page', {});
    store.addBlock('affine:surface', {}, root);
    const note = store.addBlock('affine:note', {}, root);
    store.addBlock('affine:paragraph', {}, note);
  });
  store.resetHistory();

  const viewport = document.createElement('div');
  viewport.className = 'affine-page-viewport';
  document.body.append(viewport);
  const views = new ViewExtensionManager(getInternalViewExtensions());
  const std = new BlockStdScope({
    store,
    extensions: [...views.get('page'), ...extensions],
  });
  viewport.append(std.render());
  const [paragraph] = store.getModelsByFlavour('affine:paragraph');
  await vi.waitFor(
    () => expect(std.view.getBlock(paragraph!.id)).toBeTruthy(),
    { timeout: MOUNT_TIMEOUT }
  );

  return {
    doc,
    std,
    store,
    viewport,
    paragraph: paragraph!,
    leave: () => {
      viewport.remove();
      workspace.dispose();
    },
  };
}

export type MountedPage = Awaited<ReturnType<typeof mountPage>>;

/** Two people on one page, each write reaching the other at once. */
export async function mountTwoPeople(server: FileServer) {
  const author = await mountPage(server);
  const other = await mountPage(server, author.doc);
  const relay = (from: Y.Doc, to: Y.Doc) =>
    from.on('update', (update: Uint8Array, origin: unknown) => {
      if (origin !== 'sync') Y.applyUpdate(to, update, 'sync');
    });
  relay(author.doc, other.doc);
  relay(other.doc, author.doc);
  return { author, other };
}

/** The files a document's blocks name, `undefined` for a block naming none. */
export const namedFiles = (store: Store) =>
  store
    .getModelsByFlavour(['affine:image', 'affine:attachment'])
    .map(({ props }) => (props as { sourceId?: string }).sourceId);
