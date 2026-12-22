/**
 * ADR 0048. A snapshot paste must renew import IDs even inside a whole page.
 * A Yjs reopen must never do so. These guards also catch a flag hiding the
 * card, legacy HTML reaching a host, or an export leaking the stored code.
 * A strict editor schema once rejected the host's baseId and relation fields.
 */
import {
  type EmbedHtmlBlockComponent,
  insertMiniApp,
} from '@labre/affine-block-embed';
import { EmbedViewExtension } from '@labre/affine-block-embed/view';
import { ViewExtensionManager } from '@labre/affine-ext-loader';
import type {
  DatabaseBlockModel,
  EmbedHtmlModel,
  MiniAppImport,
  MiniAppManifest,
} from '@labre/affine-model';
import { HtmlAdapter, MarkdownAdapter } from '@labre/affine-shared/adapters';
import {
  type MiniAppConfig,
  MiniAppConfigExtension,
  MiniAppTool,
} from '@labre/affine-shared/services';
import { SlashMenuConfigIdentifier } from '@labre/affine-widget-slash-menu';
import { Container } from '@labre/global/di';
import { type BlockStdScope, BlockViewIdentifier } from '@labre/std';
import { type Store, Text } from '@labre/store';
import { render } from 'lit';
import { describe, expect, test, vi } from 'vitest';
import * as Y from 'yjs';

import { getInternalViewExtensions } from '../extensions/view.js';
import { openHeadless } from './utils/open-headless.js';
import { createJob } from './utils/create-job.js';

const flavour = 'affine:embed-html';
const manifest: MiniAppManifest = {
  version: 1,
  slots: [
    {
      key: 'results',
      kind: 'read',
      from: 'view',
      properties: [
        { key: 'score', type: 'number' },
        { key: 'team', type: 'relation' },
      ],
    },
    {
      key: 'vote',
      kind: 'write',
      operations: ['add', 'updateOwn', 'removeOwn'],
      properties: [{ key: 'score', type: 'number' }],
    },
    { key: 'me', kind: 'viewer' },
  ],
};
const source = {
  baseId: '00000000-0000-4000-8000-000000000001',
  sourceId: '00000000-0000-4000-8000-000000000002',
};
const app: MiniAppImport = {
  version: 1,
  title: 'Poll',
  importId: 'original',
  fingerprint:
    'afa98dd25a585a5fdc5c301eb2c5245bacc1085494131d43d2d02187b3b655d8',
  html: `<script id="labre-mini-app" type="application/json">${JSON.stringify(manifest)}</script><script>danger()</script>`,
  manifest,
  bindings: [
    {
      slot: 'results',
      ...source,
      viewId: 'secret',
      properties: { score: 'column', team: 'members' },
    },
    { slot: 'vote', ...source, properties: { score: 'column' } },
  ],
};
const extended = {
  ...app,
  extra: { unknown: [1, 2] },
  manifest: { ...manifest, extra: true },
  bindings: app.bindings.map(binding => ({ ...binding, extra: { id: 'new' } })),
};
const future = { ...app, version: 9, extra: { unknown: [1, 2] } };
const missingId: Partial<MiniAppImport> = { ...app };
delete missingId.importId;
const badHtml = { ...app, html: 42 };

function page(value: unknown, canvas = false) {
  const { store } = openHeadless(null);
  const root = store.addBlock('affine:page', { title: new Text('p') });
  const parent = canvas
    ? store.addBlock('affine:surface', {}, root)
    : store.addBlock('affine:note', {}, root);
  const id = store.addBlock(
    flavour,
    {
      miniApp: value as MiniAppImport,
      html: 'old',
      design: 'd',
      caption: 'legend',
      xywh: '[10,20,500,300]',
    },
    parent
  );
  return { store, id, parent };
}

function scope(
  store: Store,
  mode: 'page' | 'edgeless',
  config?: MiniAppConfig,
  embed = true
) {
  const manager = new ViewExtensionManager(
    getInternalViewExtensions({ embed })
  );
  const di = new Container();
  manager.get(mode).forEach(extension => extension.setup(di));
  if (config) MiniAppConfigExtension(config).setup(di);
  const provider = di.provider();
  const std = {
    store,
    selection: { value: [] },
    get: () => ({ layer: { getZIndex: () => 3 } }),
    getOptional: (key: never) =>
      key === MiniAppTool || key === MiniAppConfigExtension.identifier
        ? provider.getOptional(key)
        : undefined,
  } as unknown as BlockStdScope;
  return { std, provider };
}

describe.each(['page', 'edgeless'] as const)('mini app on %s', mode => {
  test('a host using the standalone embed provider keeps the HTML view', () => {
    const manager = new ViewExtensionManager([EmbedViewExtension]);
    const di = new Container();
    manager.get(mode).forEach(extension => extension.setup(di));
    expect(
      di.provider().getOptional(BlockViewIdentifier(flavour))
    ).toBeTruthy();
    expect(customElements.get('affine-embed-html-block')).toBeDefined();
    expect(
      customElements.get('affine-embed-edgeless-html-block')
    ).toBeDefined();
  });

  function card(value: unknown, config?: MiniAppConfig, embed = true) {
    const { store, id } = page(value, mode === 'edgeless');
    const { std, provider } = scope(store, mode, config, embed);
    const view = provider.get(BlockViewIdentifier(flavour));
    const tag =
      mode === 'page'
        ? 'affine-embed-html-block'
        : 'affine-embed-edgeless-html-block';
    expect(
      typeof view === 'function' && view(store.getModelById(id)!)._$litStatic$
    ).toBe(tag);
    const element = document.createElement(tag) as EmbedHtmlBlockComponent;
    element.std = std;
    element.store = store;
    element.dataset.blockId = id;
    const container = document.createElement('div');
    const paint = () => render(element.renderBlock(), container);
    paint();
    if (mode === 'edgeless') {
      expect(element.style.width).toBe('500px');
      expect(element.style.height).toBe('300px');
      expect(element.style.zIndex).toBe('3');
    }
    return { container, paint, store, id };
  }

  test('the host receives a bound import with a relation, closed until Interact', () => {
    const renderBody = vi.fn(() => document.createElement('article'));
    const { container, paint, store, id } = card(app, { renderBody });
    expect(container.textContent).toContain(app.title);
    expect(container.querySelector('[inert] article')).toBeTruthy();
    expect(renderBody).toHaveBeenCalledWith({
      miniApp: app,
      docId: store.id,
      blockId: id,
      scripts: false,
    });
    container.querySelector('button')!.click();
    paint();
    expect(renderBody).toHaveBeenLastCalledWith(
      expect.objectContaining({ scripts: true })
    );
    expect(container.querySelector('[inert]')).toBeNull();
    store.updateBlock(store.getModelById<EmbedHtmlModel>(id)!, {
      miniApp: { ...app, importId: 'replacement' },
    });
    paint();
    expect(container.querySelector('[inert] article')).toBeTruthy();
    expect(renderBody).toHaveBeenLastCalledWith(
      expect.objectContaining({ scripts: false })
    );
  });

  test('the host decides which properties and binding details it supports', () => {
    const renderBody = vi.fn(() => document.createElement('article'));
    const value = {
      ...extended,
      manifest: {
        version: 1,
        slots: [
          {
            ...manifest.slots[0],
            properties: [{ key: 'score', type: 'future' }],
          },
        ],
      },
      bindings: [{ slot: 'results', sourceId: 'source' }],
    };
    for (const miniApp of [extended, value]) {
      expect(
        card(miniApp, { renderBody }).container.querySelector('article')
      ).toBeTruthy();
      expect(renderBody).toHaveBeenLastCalledWith(
        expect.objectContaining({ miniApp })
      );
    }
  });

  test('the original HTML stays retired even with a configured host', () => {
    const renderBody = vi.fn(() => document.createElement('article'));
    const { container } = card(undefined, { renderBody });
    expect(container.querySelector('.affine-embed-html-retired')).toBeTruthy();
    expect(container.textContent).not.toContain('old');
    expect(renderBody).not.toHaveBeenCalled();
  });

  test('absent or declining host, disabled tool, bad shape and future versions are text', () => {
    const renderBody = vi.fn(() => document.createElement('article'));
    for (const { container } of [
      card(app),
      card(app, { renderBody: () => null }),
      card(app, {
        renderBody: () => {
          throw Error('unavailable');
        },
      }),
      card(app, { renderBody }, false),
      card(missingId, { renderBody }),
      card(badHtml, { renderBody }),
      card(future, { renderBody }),
    ]) {
      expect(container.textContent).toContain(app.title);
      expect(container.querySelector('.affine-mini-app-fallback')).toBeTruthy();
      expect(container.querySelector('article, button, script')).toBeNull();
    }
    expect(renderBody).not.toHaveBeenCalled();
  });
});

test.each([app, extended, future, missingId, badHtml])(
  'reopen and resave preserve the import and old fields (#$#)',
  value => {
    const { store, id } = page(value);
    let reader = openHeadless(Y.encodeStateAsUpdate(store.spaceDoc)).store;
    reader.updateBlock(reader.getModelById<EmbedHtmlModel>(id)!, {
      caption: 'changed',
    });
    reader = openHeadless(Y.encodeStateAsUpdate(reader.spaceDoc)).store;
    const props = reader.getModelById<EmbedHtmlModel>(id)!.props;
    expect(props.miniApp).toEqual(value);
    expect([props.caption, props.html, props.design]).toEqual([
      'changed',
      'old',
      'd',
    ]);
  }
);

test('internal snapshot markers inside opaque imports stay ordinary JSON', async () => {
  const value = {
    ...future,
    extra: { '$blocksuite:internal:text$': 'column' },
  };
  const { store, id } = page(value);
  const job = store.getTransformer();
  const snapshot = job.blockToSnapshot(store.getModelById(id)!)!;
  const result = await job.snapshotToModelData(snapshot);
  expect(result?.props).toMatchObject({
    miniApp: { ...value, importId: expect.any(String) },
  });
});

test.each(['mini-app', 'table'])(
  'a pasted database renews the view import and preserves opaque fields in %s layout',
  async mode => {
    const { store, parent } = page(app);
    const miniApp = {
      ...extended,
      extra: { '$blocksuite:internal:text$': 'literal' },
    };
    const { importId, ...content } = miniApp;
    const miniAppContents = { payload: JSON.stringify(content) };
    const miniAppRef = { contentId: 'payload', importId };
    const views = [
      { id: 'other', name: 'Other', mode: 'future', extra: 1 },
      { id: 'app', name: 'Poll', mode, miniAppRef },
    ];
    const id = store.addBlock(
      'affine:database',
      { views, miniAppContents },
      parent
    );
    const model = store.getModelById<DatabaseBlockModel>(id)!;
    const job = store.getTransformer();
    const snapshot = job.blockToSnapshot(model)!;
    const copy = await job.snapshotToModelData(snapshot);
    expect(copy?.props).toEqual(
      expect.objectContaining({
        views: [
          views[0],
          {
            ...views[1],
            miniAppRef: {
              ...miniAppRef,
              importId: expect.not.stringMatching(/^original$/),
            },
          },
        ],
        miniAppContents,
      })
    );
    store.captureSync();
    const changed = vi.fn();
    store.doc.spaceDoc.on('update', changed);
    const pasted = await job.snapshotToBlock(
      { ...snapshot, id: 'pasted' },
      store,
      parent
    );
    expect(changed).toHaveBeenCalledOnce();
    const readCopy = () =>
      store.getModelById<DatabaseBlockModel>('pasted')?.props;
    expect(pasted?.id).toBe('pasted');
    expect(readCopy()?.miniAppContents).toEqual(miniAppContents);
    const ref = readCopy()?.views[1]?.miniAppRef;
    expect(ref?.contentId).toBe('payload');
    expect(ref?.importId).not.toBe(importId);
    store.undo();
    expect(readCopy()).toBeUndefined();
    store.redo();
    expect(readCopy()?.views[1]?.miniAppRef).toEqual(ref);
    expect(readCopy()?.miniAppContents).toEqual(miniAppContents);
    store.doc.spaceDoc.off('update', changed);
    expect(model.props.views).toEqual(views);
    expect(snapshot.props.views).toEqual(views);
  }
);

test('each pasted block and copied page gets an independent import', async () => {
  const { store, id } = page(extended);
  const job = store.getTransformer();
  const snapshot = job.blockToSnapshot(store.getModelById(id)!)!;
  const first = (await job.snapshotToModelData(snapshot))!.props as {
    miniApp: MiniAppImport;
  };
  const second = (await job.snapshotToModelData(snapshot))!.props as {
    miniApp: MiniAppImport;
  };
  const clone = await createJob().snapshotToDoc(job.docToSnapshot(store)!);
  const copied = clone!.getModelById<EmbedHtmlModel>(id)!.props.miniApp!;
  expect(
    new Set([app, first.miniApp, second.miniApp, copied].map(v => v.importId))
      .size
  ).toBe(4);
  first.miniApp.bindings[0].properties.score = 'different';
  for (const copy of [second.miniApp, copied]) {
    expect(copy).toEqual({ ...extended, importId: expect.any(String) });
  }
  expect(snapshot.props.miniApp).toEqual(extended);
});

test('slash picks once, inserts a detached value and leaves a cancelled pick alone', async () => {
  const { store, parent } = page(app);
  const pick = vi
    .fn()
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(structuredClone(app));
  const { std, provider } = scope(store, 'page', {
    renderBody: () => null,
    pick,
  });
  const model = store.getModelById(
    store.addBlock('affine:paragraph', { text: new Text() }, parent)
  )!;
  const items = provider.get(SlashMenuConfigIdentifier(flavour)).items;
  const item =
    Array.isArray(items) &&
    items.find(item => item.searchAlias?.includes('miniapp'));
  if (!item || !('action' in item)) throw Error('missing slash item');
  const callout = store.addBlock('affine:callout', {}, parent);
  const child = store.getModelById(
    store.addBlock('affine:paragraph', { text: new Text() }, callout)
  )!;
  expect(item.when?.({ std, model: child })).toBe(false);
  item.action({ std, model: child });
  expect(pick).not.toHaveBeenCalled();
  expect(insertMiniApp(std, app, { parentId: callout })).toBeUndefined();
  expect(store.hasBlock(child.id)).toBe(true);
  const ctx = { std, model };
  expect(item.when?.(ctx)).toBe(true);
  item.action(ctx);
  await vi.waitFor(() => expect(pick).toHaveBeenCalledOnce());
  expect(store.hasBlock(model.id)).toBe(true);
  item.action(ctx);
  await vi.waitFor(() => expect(store.hasBlock(model.id)).toBe(false));
  expect(store.getModelsByFlavour(flavour)).toHaveLength(2);
  const input = structuredClone(extended);
  const id = insertMiniApp(std, input, { parentId: parent })!;
  input.bindings[0].properties.score = 'other';
  expect(store.getModelById<EmbedHtmlModel>(id)!.props.miniApp).toEqual(
    extended
  );
});

test('both text exports escape the title and omit the HTML and connections', async () => {
  const { store, id } = page({ ...app, title: 'Poll <script>bad()</script>' });
  const snapshot = store
    .getTransformer()
    .blockToSnapshot(store.getModelById(id)!)!;
  for (const Adapter of [HtmlAdapter, MarkdownAdapter]) {
    const { file } = await new Adapter(
      store.getTransformer(),
      store.provider
    ).fromBlockSnapshot({ snapshot });
    expect(file).toContain('Poll');
    expect(file).toContain('legend');
    expect(file).not.toMatch(/danger|secret/);
    if (Adapter === HtmlAdapter) expect(file).not.toContain('<script>');
    else expect(file).not.toMatch(/(?<!\\)<script>/);
  }
});
