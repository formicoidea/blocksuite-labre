/**
 * ADR 0065. A view is an independent import, never a link to the original
 * file. A late dialog must not bind a different source or reopen a frame.
 */
import {
  effects as menuEffects,
  type PopupTarget,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { DataViewRootUILogic } from '@labre/affine-database-engine';
import { effects as dataViewEffects } from '@labre/affine-database-engine/effects';
import {
  MiniAppSingleView,
  type MiniAppViewData,
  type TableSingleView,
} from '@labre/affine-database-engine/view-presets';
import {
  DatabaseBlockModel,
  DatabaseBlockSchema,
  DatabaseBlockSchemaExtension,
  type MiniAppImport,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  FeatureFlagService,
  type MiniAppBody,
  type MiniAppConfig,
} from '@labre/affine-shared/services';
import { BlockSchemaExtension, Text } from '@labre/store';
import { applyUpdate, encodeStateAsUpdate, Map as YMap } from 'yjs';
import {
  TestWorkspace,
  createAutoIncrementIdGenerator,
} from '@labre/store/test';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';

import { DatabaseBlockDataSource } from '../data-source.js';
import { configureMiniAppView } from '../views/index.js';

// The engine registers these elements via effects but does not export their
// classes. Only the public gestures we exercise are needed here.
type ViewLogic = NonNullable<DataViewRootUILogic['currentView$']['value']>;
type ViewsBar = HTMLElement & {
  dataViewLogic: ViewLogic;
  _addViewMenu(event: MouseEvent): void;
  openViewOption(target: PopupTarget, id: string): void;
};
type ViewOptions = HTMLElement & {
  dataViewLogic: ViewLogic;
  openMoreAction(target: PopupTarget): void;
};
type ViewElement = HTMLElement & {
  logic: ViewLogic;
  readonly updateComplete: Promise<boolean>;
};

const app: MiniAppImport = {
  version: 1,
  title: 'Poll',
  importId: 'original',
  fingerprint: 'a'.repeat(64),
  html: '<script>privateCode()</script>',
  manifest: {
    version: 1,
    slots: [
      { key: 'scores', kind: 'read', from: 'source', properties: [] },
      { key: 'votes', kind: 'write', operations: ['add'], properties: [] },
    ],
  },
  bindings: [
    { slot: 'scores', baseId: 'base', sourceId: 'source', properties: {} },
    { slot: 'votes', baseId: 'another', sourceId: 'target', properties: {} },
  ],
};

beforeAll(() => {
  if (!customElements.get('affine-data-view-renderer')) dataViewEffects();
  if (!customElements.get('affine-menu')) menuEffects();
});

afterEach(() => {
  for (const element of document.querySelectorAll('affine-menu'))
    element.menu.close();
  document.body.replaceChildren();
});

function setup(
  config?: MiniAppConfig,
  miniApp?: unknown,
  mode = 'mini-app',
  schema = DatabaseBlockSchemaExtension
) {
  const workspace = new TestWorkspace({
    id: 'mini-app-views',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  workspace.meta.initialize();
  const doc = workspace.createDoc('doc');
  doc.load();
  const store = doc.getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      schema,
      ParagraphBlockSchemaExtension,
      FeatureFlagService,
    ],
  });
  const page = store.addBlock('affine:page', { title: new Text('Page') });
  const note = store.addBlock('affine:note', {}, page);
  const id = store.addBlock('affine:database', {}, note);
  const model = store.getModelById<DatabaseBlockModel>(id)!;
  const source = new DatabaseBlockDataSource(model, ds =>
    configureMiniAppView(ds, model, config)
  );
  const manager = source.viewManager;
  const viewId = manager.viewAdd(mode);
  source.viewDataUpdate<MiniAppViewData>(viewId, () => ({
    sourceId: 'source',
    databaseId: 'base',
    ...(miniApp === undefined
      ? {}
      : { miniAppRef: model.storeMiniApp(miniApp as MiniAppImport) }),
  }));
  const eventTrace = vi.fn();
  const root = new DataViewRootUILogic({
    dataSource: source,
    eventTrace,
  } as never);
  const view = root.currentView$.value!.view as MiniAppSingleView;
  store.captureSync();
  store.resetHistory();
  const mount = async () => {
    const ui = document.createElement('dv-mini-app-view-ui') as ViewElement;
    ui.logic = root.currentView$.value!;
    document.body.append(ui);
    await ui.updateComplete;
    return ui;
  };
  return {
    workspace,
    model,
    store,
    manager,
    source,
    root,
    view,
    eventTrace,
    mount,
  };
}

test('a width change stays below 2 KiB with a 256 KiB mini app', () => {
  const { manager, store } = setup(undefined, {
    ...app,
    html: 'a'.repeat(256 * 1024),
  });
  const table = manager.viewGet(manager.viewAdd('table')) as TableSingleView;
  const column = table.properties$.value[0]!;
  const updates: number[] = [];
  const record = (update: Uint8Array) => updates.push(update.byteLength);
  store.doc.spaceDoc.on('update', record);
  column.updateWidth(320);
  store.doc.spaceDoc.off('update', record);
  expect(column.width$.value).toBe(320);
  expect(updates).toHaveLength(1);
  expect(updates[0]).toBeLessThan(2048);
});

test('two imports give their tabs distinct titles and leave truncation to the views bar', async () => {
  const longTitle = 'Results of the annual survey '.repeat(5).trim();
  const { root, view, manager } = setup({
    views: true,
    pick: vi
      .fn()
      .mockResolvedValueOnce(app)
      .mockResolvedValueOnce({
        ...app,
        importId: 'results',
        title: '  ' + longTitle + '  ',
      }),
    renderBody: () => null,
  });
  const signal = new AbortController().signal;
  await view.pick(signal);
  const second = manager.viewGet(
    manager.viewAdd('mini-app')
  ) as MiniAppSingleView;
  await second.pick(signal);
  const bar = document.createElement('data-view-header-views') as ViewsBar;
  bar.dataViewLogic = root.currentView$.value!;
  document.body.append(bar);
  const tabs = await vi.waitUntil(() => {
    const items = bar.querySelectorAll('[data-testid="database-view-tab"]');
    return items.length === 2 && items[1]!.querySelector('svg path') && items;
  });
  expect([...tabs].map(tab => tab.querySelector('.name')?.textContent)).toEqual(
    [app.title, longTitle]
  );
  expect(tabs[1]!.querySelector('svg path')?.getAttribute('fill')).toBe(
    'currentColor'
  );
});

test('a rename before the first pick or during replacement wins over the import title', async () => {
  const { view } = setup({
    views: true,
    pick: vi
      .fn()
      .mockResolvedValueOnce(app)
      .mockResolvedValueOnce({
        ...app,
        importId: 'next',
        title: 'Next',
      }),
    renderBody: () => null,
  });
  const signal = new AbortController().signal;
  view.nameSet('Custom');
  await view.pick(signal);
  expect(view.name$.value).toBe('Custom');
  const pending = view.pick(signal);
  view.nameSet('Mini app');
  await pending;
  expect(view.miniApp$.value).toMatchObject({ title: 'Next' });
  expect(view.name$.value).toBe('Mini app');
});

test('a localized default follows the title until a rename during the picker', async () => {
  const { view } = setup({
    views: true,
    pick: vi
      .fn()
      .mockResolvedValueOnce(app)
      .mockResolvedValueOnce({
        ...app,
        importId: 'next',
        title: 'Next',
      }),
    renderBody: () => null,
  });
  const signal = new AbortController().signal;
  view.nameSet('Mini application');
  await view.pick(signal, 'Mini application');
  expect(view.name$.value).toBe(app.title);
  const pending = view.pick(signal, 'Mini application');
  view.nameSet('Results');
  await pending;
  expect(view.name$.value).toBe('Results');
});

test('one Yjs transaction per pick, duplicate, replacement, deletion and undo/redo', async () => {
  const replacement = {
    ...app,
    title: 'Next',
    importId: 'next',
    html: 'another app',
  };
  const pick = vi
    .fn()
    .mockResolvedValueOnce(app)
    .mockResolvedValueOnce(replacement);
  const { model, view, store, manager } = setup({
    views: true,
    pick,
    renderBody: () => null,
  });
  const updates: Uint8Array[] = [];
  store.doc.spaceDoc.on('update', update => updates.push(update));
  const once = () => expect(updates.splice(0)).toHaveLength(1);
  const contents = () => Object.keys(model.props.miniAppContents ?? {});
  expect(contents()).toEqual([]);
  await view.pick(new AbortController().signal);
  once();
  const original = view.data$.value!.miniAppRef!;
  expect(view.name$.value).toBe(app.title);
  const map = model.yBlock.get('prop:miniAppContents') as YMap<string>;
  expect(map).toBeInstanceOf(YMap);
  expect(JSON.parse(map.get(original.contentId)!)).toEqual(
    expect.objectContaining({ html: app.html })
  );
  expect(JSON.parse(map.get(original.contentId)!)).not.toHaveProperty(
    'importId'
  );
  expect(JSON.stringify(model.props.views)).not.toContain('privateCode');
  view.duplicate();
  once();
  const copy = manager.currentView$.value as MiniAppSingleView;
  expect(copy.data$.value?.miniAppRef?.contentId).toBe(original.contentId);
  expect(contents()).toEqual([original.contentId]);
  manager.setCurrentView(view.id);
  await view.pick(new AbortController().signal);
  once();
  expect(view.miniApp$.value).toEqual(replacement);
  expect(view.name$.value).toBe(replacement.title);
  expect(contents()).toHaveLength(2);
  expect(model.yBlock.get('prop:miniAppContents')).toBe(map);
  store.undo();
  once();
  expect(contents()).toEqual([original.contentId]);
  expect(view.miniApp$.value).toEqual(app);
  expect(view.name$.value).toBe(app.title);
  store.redo();
  once();
  expect(view.miniApp$.value).toEqual(replacement);
  expect(view.name$.value).toBe(replacement.title);
  copy.delete();
  once();
  expect(contents()).toEqual([view.data$.value!.miniAppRef!.contentId]);
  store.undo();
  once();
  expect(contents()).toHaveLength(2);
  store.redo();
  once();
  view.delete();
  once();
  expect(contents()).toEqual([]);
  store.undo();
  once();
  expect(view.miniApp$.value).toEqual(replacement);
});

test('a late entry replaces the inert fallback, ignoring an inline payload', async () => {
  const renderBody = vi.fn(() => document.createElement('article'));
  const { model, view, source, mount, store } = setup({
    views: true,
    renderBody,
  });
  const { importId, ...content } = app;
  store.transact(() => {
    model.props.miniAppContents = {};
  });
  source.viewDataUpdate<MiniAppViewData>(view.id, () => ({
    miniAppRef: { contentId: 'late', importId },
    miniApp: app,
  }));
  const ui = await mount();
  expect(ui.textContent).toContain('unavailable');
  expect(renderBody).not.toHaveBeenCalled();
  const map = model.yBlock.get('prop:miniAppContents') as YMap<string>;
  store.doc.spaceDoc.transact(
    () => map.set('late', JSON.stringify(content)),
    'remote-peer'
  );
  await ui.updateComplete;
  expect(renderBody).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ miniApp: app, scripts: false })
  );
  expect(ui.querySelector('article')).toBeTruthy();
});

function connectPeer(
  { workspace, store, model }: ReturnType<typeof setup>,
  config: MiniAppConfig
) {
  const peer = new TestWorkspace({
    id: 'mini-app-views',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  applyUpdate(peer.doc, encodeStateAsUpdate(workspace.doc));
  const doc = peer.getDoc('doc')!;
  const sync = () =>
    applyUpdate(
      doc.spaceDoc,
      encodeStateAsUpdate(store.doc.spaceDoc),
      'remote-peer'
    );
  sync();
  const otherStore = doc.getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      DatabaseBlockSchemaExtension,
      ParagraphBlockSchemaExtension,
      FeatureFlagService,
    ],
  });
  doc.load();
  const other = otherStore.getModelById<DatabaseBlockModel>(model.id)!;
  const otherSource = new DatabaseBlockDataSource(other, ds =>
    configureMiniAppView(ds, other, config)
  );
  return { doc, otherSource, sync };
}

test.each(['add', 'convert', 'duplicate'] as const)(
  'undo preserves a peer’s import after a remote %s',
  async gesture => {
    const config = {
      views: true,
      pick: async () => app,
      renderBody: () => null,
    };
    const local = setup(
      config,
      undefined,
      gesture === 'duplicate' ? 'mini-app' : 'table'
    );
    const { store, model, view, source } = local;
    if (gesture === 'add') {
      local.manager.viewAdd('mini-app');
    } else if (gesture === 'convert') {
      local.manager.viewChangeType(view.id, 'mini-app');
    } else {
      await view.pick(new AbortController().signal);
    }
    expect(model.yBlock.get('prop:miniAppContents')).toBeInstanceOf(YMap);
    const { otherSource, doc, sync } = connectPeer(local, config);
    const manager = otherSource.viewManager;
    if (gesture !== 'duplicate') {
      const id = manager.viewAdd('mini-app');
      await (manager.viewGet(id) as MiniAppSingleView).pick(
        new AbortController().signal
      );
    } else {
      manager.viewDuplicate(view.id);
    }
    const copy = manager.currentView$.value as MiniAppSingleView;
    const expected = copy.miniApp$.value;
    expect(expected).toMatchObject({ html: app.html });
    applyUpdate(
      store.doc.spaceDoc,
      encodeStateAsUpdate(doc.spaceDoc),
      'remote-peer'
    );
    const updates: Uint8Array[] = [];
    store.doc.spaceDoc.on('update', update => updates.push(update));
    for (const action of ['undo', 'redo', 'undo'] as const) {
      store[action]();
      expect(updates.splice(0)).toHaveLength(1);
      sync();
      for (const data of [source, otherSource]) {
        const kept = data.viewManager.viewGet(copy.id) as MiniAppSingleView;
        expect(kept.miniApp$.value).toEqual(expected);
      }
    }
    source.viewManager.viewDelete(copy.id);
    expect(model.props.miniAppContents).toEqual({});
  }
);

test('undo keeps the empty map for a peer who has yet to pick an app', () => {
  const config = { views: true, pick: async () => app, renderBody: () => null };
  const local = setup(config, undefined, 'table');
  local.manager.viewAdd('mini-app');
  const map = local.model.yBlock.get('prop:miniAppContents');
  const { otherSource, doc } = connectPeer(local, config);
  otherSource.viewManager.viewAdd('mini-app');
  applyUpdate(
    local.store.doc.spaceDoc,
    encodeStateAsUpdate(doc.spaceDoc),
    'remote-peer'
  );
  local.store.undo();
  expect(map).toBeInstanceOf(YMap);
  expect(local.model.yBlock.get('prop:miniAppContents')).toBe(map);
});

test('redo falls back if a peer has since deleted the last shared copy', async () => {
  const config = {
    views: true,
    pick: async () => app,
    renderBody: vi.fn(() => null),
  };
  const local = setup(config);
  await local.view.pick(new AbortController().signal);
  const ref = local.view.data$.value!.miniAppRef!;
  const { otherSource, doc, sync } = connectPeer(local, config);
  const manager = otherSource.viewManager;
  manager.viewDuplicate(local.view.id);
  const id = manager.currentView$.value!.id;
  const receive = () =>
    applyUpdate(
      local.store.doc.spaceDoc,
      encodeStateAsUpdate(doc.spaceDoc),
      'remote-peer'
    );
  receive();
  local.store.undo();
  sync();
  manager.viewDelete(id);
  receive();
  local.store.redo();
  expect(local.view.data$.value?.miniAppRef).toEqual(ref);
  expect(local.model.miniAppContent(ref.contentId)).toBeUndefined();
  const ui = await local.mount();
  expect(ui.textContent).toContain('unavailable');
  expect(config.renderBody).not.toHaveBeenCalled();
});

test.each([true, false])(
  'disconnected peers converge on different imports (replacement: %s)',
  async replacing => {
    const first = { ...app, html: 'new first', importId: 'first' };
    const second = { ...app, html: 'new second', importId: 'second' };
    const config = {
      views: true,
      pick: vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second),
      renderBody: () => null,
    };
    const local = setup(config, replacing ? app : undefined);
    const { store, view, manager, model, source } = local;
    const id = manager.viewAdd('mini-app');
    if (replacing)
      store.transact(() => {
        const miniAppRef = model.storeMiniApp({
          ...app,
          importId: 'other',
          html: 'other',
        });
        source.viewDataUpdate<MiniAppViewData>(id, () => ({ miniAppRef }));
      });
    const { doc, otherSource } = connectPeer(local, config);
    manager.setCurrentView(view.id);
    otherSource.viewManager.setCurrentView(id);
    const target = otherSource.viewManager.viewGet(id) as MiniAppSingleView;
    await view.pick(new AbortController().signal);
    await target.pick(new AbortController().signal);
    const left = encodeStateAsUpdate(store.doc.spaceDoc);
    const right = encodeStateAsUpdate(doc.spaceDoc);
    applyUpdate(store.doc.spaceDoc, right, 'remote-peer');
    applyUpdate(doc.spaceDoc, left, 'remote-peer');
    for (const data of [source, otherSource]) {
      const result = (key: string) =>
        (data.viewManager.viewGet(key) as MiniAppSingleView).miniApp$.value;
      expect(result(view.id)).toEqual(first);
      expect(result(id)).toEqual(second);
      expect(Object.keys(data.hostModel.props.miniAppContents!)).toHaveLength(
        2
      );
    }
  }
);

function previousDatabaseSchema() {
  return BlockSchemaExtension({
    version: DatabaseBlockSchema.version,
    model: {
      ...DatabaseBlockSchema.model,
      props(internal) {
        const { miniAppContents: _omitted, ...props } =
          DatabaseBlockSchema.model.props(internal);
        return props;
      },
    },
  });
}

test('opening, editing and saving a legacy table never adds a content map', () => {
  const legacy = setup(undefined, undefined, 'table', previousDatabaseSchema());
  const key = 'prop:miniAppContents';
  expect(legacy.model.yBlock.has(key)).toBe(false);
  const { otherSource, doc } = connectPeer(legacy, {
    views: true,
    renderBody: () => null,
  });
  expect(otherSource.hostModel.yBlock.has(key)).toBe(false);
  otherSource.viewManager.viewGet(legacy.view.id)!.nameSet('Renamed');
  expect(otherSource.hostModel.yBlock.has(key)).toBe(false);
  applyUpdate(
    legacy.store.doc.spaceDoc,
    encodeStateAsUpdate(doc.spaceDoc),
    'remote-peer'
  );
  expect(legacy.model.props.views[0]?.name).toBe('Renamed');
  expect(legacy.model.yBlock.has(key)).toBe(false);
});

test('a peer with the previous schema and no preset edits views without erasing the content map', () => {
  const { workspace, model, store, view, manager } = setup(undefined, app);
  const tableId = manager.viewAdd('table');
  const peer = new TestWorkspace({
    id: 'mini-app-views',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  applyUpdate(peer.doc, encodeStateAsUpdate(workspace.doc));
  const doc = peer.getDoc('doc')!;
  applyUpdate(
    doc.spaceDoc,
    encodeStateAsUpdate(store.doc.spaceDoc),
    'remote-peer'
  );
  const oldStore = doc.getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      previousDatabaseSchema(),
      ParagraphBlockSchemaExtension,
      FeatureFlagService,
    ],
  });
  doc.load();
  const oldModel = oldStore.getModelById<DatabaseBlockModel>(model.id)!;
  const oldSource = new DatabaseBlockDataSource(oldModel);
  const meta = oldSource.viewMetaGet.bind(oldSource);
  oldSource.viewMetaGet = mode => meta(mode === 'mini-app' ? 'table' : mode);
  expect(oldSource.viewManager.viewGet(view.id)?.shownAsFallback$.value).toBe(
    true
  );
  const map = oldModel.yBlock.get('prop:miniAppContents');
  doc.spaceDoc.on('update', update =>
    applyUpdate(store.doc.spaceDoc, update, 'remote-peer')
  );
  // The old writer replaces the whole array even if a newer client has
  // added a prop it doesn't understand. Do not call today's updateView.
  oldStore.transact(() => {
    oldModel.props.views = oldModel.props.views.map(item =>
      item.id === tableId
        ? { ...item, name: 'From the previous version' }
        : item
    );
  });
  expect(oldModel.yBlock.get('prop:miniAppContents')).toBe(map);
  expect(manager.viewGet(tableId)?.name$.value).toBe(
    'From the previous version'
  );
  expect(view.miniApp$.value).toEqual(app);
});

test('the add menu creates one translated preset and reports only the existing event', async () => {
  const { root, manager, eventTrace, store } = setup({
    views: true,
    pick: vi.fn(),
    renderBody: () => null,
  });
  const bar = document.createElement('data-view-header-views') as ViewsBar;
  bar.dataViewLogic = root.currentView$.value!;
  const anchor = document.createElement('button');
  document.body.append(anchor);
  bar._addViewMenu({ currentTarget: anchor } as never);
  const item = await vi.waitUntil(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '[data-testid="database-add-view-preset"]'
      ),
    ].find(el => el.textContent?.trim() === 'Mini app')
  );
  expect(item.querySelector('svg path')?.getAttribute('fill')).toBe(
    'currentColor'
  );
  item.click();
  expect(manager.currentView$.value).toBeInstanceOf(MiniAppSingleView);
  expect(manager.views$.value).toHaveLength(2);
  expect(eventTrace).toHaveBeenCalledExactlyOnceWith('DatabaseViewAdded', {
    viewType: 'mini-app',
    source: 'existing',
  });
  store.undo();
  expect(manager.views$.value).toHaveLength(1);
  store.redo();
  expect(manager.views$.value).toHaveLength(2);
});

test('pick stores both sources in one undo step and detaches the host copy', async () => {
  const chosen = structuredClone(app);
  const pick = vi.fn(async () => chosen);
  const renderBody = vi.fn(() => document.createElement('article'));
  const { view, store, model, mount } = setup({
    views: true,
    pick,
    renderBody,
  });
  const ui = await mount();
  expect(ui.textContent).toContain('No mini app selected');
  ui.querySelector('button')!.click();
  await vi.waitUntil(() => view.miniApp$.value);
  await ui.updateComplete;
  const context = {
    blockId: model.id,
    viewId: view.id,
    databaseId: 'base',
    sourceId: 'source',
  };
  expect(pick).toHaveBeenCalledWith({ docId: store.id, view: context });
  expect(renderBody).toHaveBeenCalledWith({
    miniApp: app,
    docId: store.id,
    blockId: model.id,
    view: context,
    scripts: false,
  });
  chosen.bindings[1]!.sourceId = 'changed';
  expect(view.miniApp$.value).toEqual(app);
  store.undo();
  expect(view.data$.value?.miniAppRef).toBeUndefined();
  expect(model.props.miniAppContents).toEqual({});
  store.redo();
  expect(view.miniApp$.value).toEqual(app);
});

test.each(['tab', 'settings'])(
  'a whole name is committed once from the %s menu',
  async entry => {
    const { root, view, store } = setup(undefined, app);
    const anchor = document.createElement('button');
    document.body.append(anchor);
    const target = popupTargetFromElement(anchor);
    if (entry === 'tab') {
      const bar = document.createElement('data-view-header-views') as ViewsBar;
      bar.dataViewLogic = root.currentView$.value!;
      bar.openViewOption(target, view.id);
    } else {
      const tool = document.createElement(
        'data-view-header-tools-view-options'
      ) as ViewOptions;
      tool.dataViewLogic = root.currentView$.value!;
      tool.openMoreAction(target);
    }
    const input = await vi.waitUntil(() =>
      document.querySelector<HTMLInputElement>('affine-menu-input input')
    );
    input.focus();
    for (const name of ['R', 'Re', 'Res', 'Results']) {
      input.value = name;
      input.dispatchEvent(new InputEvent('input', { bubbles: true }));
    }
    expect(view.name$.value).toBe('Mini app');
    if (entry === 'tab')
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      );
    else input.blur();
    expect(view.name$.value).toBe('Results');
    store.undo();
    expect(view.name$.value).toBe('Mini app');
    store.redo();
    expect(view.name$.value).toBe('Results');
  }
);

test('rename, duplicate, order and delete are independent undo steps', () => {
  const { manager, view, store } = setup(
    { views: true, renderBody: () => null },
    app
  );
  view.nameSet('Results');
  view.duplicate();
  const copy = manager.currentView$.value as MiniAppSingleView;
  expect(copy.id).not.toBe(view.id);
  const copied = copy.miniApp$.value as MiniAppImport;
  expect(copied).toEqual({ ...app, importId: expect.any(String) });
  expect(copied.importId).not.toBe(app.importId);
  manager.moveTo(copy.id, 'start');
  expect(manager.views$.value).toEqual([copy.id, view.id]);
  copy.delete();
  expect(manager.views$.value).toEqual([view.id]);
  store.undo();
  expect(manager.views$.value).toEqual([copy.id, view.id]);
  store.undo();
  expect(manager.views$.value).toEqual([view.id, copy.id]);
  store.undo();
  expect(manager.views$.value).toEqual([view.id]);
  expect(view.name$.value).toBe('Results');
  store.undo();
  expect(view.name$.value).toBe('Mini app');
  for (let i = 0; i < 4; i++) store.redo();
  expect(manager.views$.value).toEqual([view.id]);
  expect(view.name$.value).toBe('Results');
});

test('duplicate while shown as a table renews the dormant import', () => {
  const { manager, view } = setup(
    { views: true, pick: vi.fn(), renderBody: () => null },
    app
  );
  manager.viewChangeType(view.id, 'table');
  manager.viewDuplicate(view.id);
  const copyId = manager.currentViewId$.value!;
  manager.viewChangeType(copyId, 'mini-app');
  manager.viewChangeType(view.id, 'mini-app');
  const copy = manager.viewGet(copyId) as MiniAppSingleView;
  expect(copy.miniApp$.value).toEqual({
    ...app,
    importId: expect.any(String),
  });
  expect(copy.data$.value?.miniAppRef?.importId).not.toBe(app.importId);
  expect(view.miniApp$.value).toEqual(app);
});

test.each(['missing', 'block only', 'future', 'decline', 'throw'])(
  'inert fallback without a write: %s',
  async mode => {
    const renderBody = vi.fn(() => {
      if (mode === 'throw') throw Error('unavailable');
      return null;
    });
    const { mount, store, source } = setup(
      mode === 'missing'
        ? undefined
        : { views: mode !== 'block only', renderBody },
      mode === 'future' ? { ...app, version: 2 } : app
    );
    const changed = vi.fn();
    store.doc.spaceDoc.on('update', changed);
    const ui = await mount();
    expect(ui.textContent).toContain('Poll');
    expect(ui.textContent).toContain('unavailable');
    expect(ui.textContent).not.toContain('privateCode');
    expect(ui.querySelector('button, iframe, script')).toBeNull();
    expect(source.viewMetas.some(meta => meta.type === 'mini-app')).toBe(false);
    expect(renderBody).toHaveBeenCalledTimes(
      ['decline', 'throw'].includes(mode) ? 1 : 0
    );
    expect(changed).not.toHaveBeenCalled();
    store.doc.spaceDoc.off('update', changed);
  }
);

test('only Interact starts scripts and a source change invalidates the session', async () => {
  const resume = vi.fn();
  const renderBody = vi.fn(() => {
    const body = document.createElement('article');
    body.addEventListener('labre:mini-app-interact', resume);
    return body;
  });
  const { mount, view, source } = setup({ views: true, renderBody }, app);
  const ui = await mount();
  const toggle = ui.querySelector<HTMLButtonElement>('[aria-pressed]')!;
  expect(ui.querySelector('[inert] article')).toBeTruthy();
  toggle.click();
  await ui.updateComplete;
  expect(renderBody).toHaveBeenLastCalledWith(
    expect.objectContaining({ scripts: true })
  );
  const body = ui.querySelector('article');
  view.nameSet('New name');
  await ui.updateComplete;
  expect(ui.querySelector('article')).toBe(body);
  toggle.click();
  await ui.updateComplete;
  toggle.click();
  await ui.updateComplete;
  expect(resume).toHaveBeenCalledOnce();
  source.viewDataUpdate<MiniAppViewData>(view.id, () => ({
    sourceId: 'other',
  }));
  await ui.updateComplete;
  expect(ui.querySelector('article')).not.toBe(body);
  expect(renderBody).toHaveBeenLastCalledWith(
    expect.objectContaining({
      scripts: false,
      view: expect.objectContaining({ sourceId: 'other' }),
    })
  );
});

test('a dialog keeps Escape and Tab and closing the view unbinds its local listener', async () => {
  const { mount } = setup(
    {
      views: true,
      renderBody: () => document.createElement('article'),
    },
    app
  );
  const ui = await mount();
  const toggle = ui.querySelector<HTMLButtonElement>('[aria-pressed]')!;
  toggle.click();
  await ui.updateComplete;
  const dialog = document.createElement('dialog');
  const input = document.createElement('input');
  dialog.append(input);
  dialog.open = true;
  const press = (target: HTMLElement, key: string) => {
    // Measure what leaves the view before the editor or browser harness
    // gets a chance to handle the same key at document level.
    const bubbled = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
    document.body.addEventListener('keydown', bubbled);
    try {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(event);
      expect(bubbled).toHaveBeenCalledOnce();
      expect(bubbled).toHaveReturnedWith(false);
    } finally {
      document.body.removeEventListener('keydown', bubbled);
    }
  };
  for (const parent of [document.body, ui.querySelector('article')!]) {
    parent.append(dialog);
    press(toggle, 'Escape');
    input.focus();
    press(input, 'Tab');
    press(input, 'Escape');
    expect(document.activeElement).toBe(input);
    await ui.updateComplete;
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  }
  dialog.remove();
  press(toggle, 'Tab');
  press(toggle, 'w');
  const removed = vi.spyOn(ui, 'removeEventListener');
  ui.remove();
  expect(removed.mock.calls.some(([type]) => type === 'keydown')).toBe(true);
});

const moreButton = (ui: HTMLElement) =>
  ui.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]');
const actionButtons = () => [
  ...document.querySelectorAll<HTMLElement>('affine-menu .affine-menu-button'),
];

test('a reader can withdraw only while the current body offers it, even in a locked view', async () => {
  const pick = vi.fn();
  const { mount, source, view } = setup(
    {
      views: true,
      pick,
      renderBody: () => document.createElement('article'),
    },
    app
  );
  source.locked$.value = true;
  const ui = await mount();
  const changed = 'labre:mini-app-withdraw-changed';
  expect(moreButton(ui)).toBeNull();
  const preview = ui.querySelector('article')!;
  const removePreview = vi.spyOn(preview, 'removeEventListener');
  ui.querySelector('button')!.click();
  await ui.updateComplete;
  expect(removePreview).toHaveBeenCalledWith(changed, expect.any(Function));
  const body: MiniAppBody = ui.querySelector('article')!;
  const remove = vi.spyOn(body, 'removeEventListener');
  const withdraw = vi.fn();
  body.withdraw = withdraw;
  body.dispatchEvent(new Event(changed));
  await ui.updateComplete;
  const more = moreButton(ui)!;
  more.click();
  await vi.waitUntil(() => actionButtons().length);
  expect(actionButtons().map(item => item.textContent?.trim())).toEqual([
    'Withdraw my permission',
  ]);
  actionButtons()[0]!.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true })
  );
  actionButtons()[0]!.click();
  expect(withdraw).toHaveBeenCalledOnce();
  expect(pick).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(more);
  expect(ui.querySelector('[aria-pressed]')?.getAttribute('aria-pressed')).toBe(
    'true'
  );
  delete body.withdraw;
  body.dispatchEvent(new Event(changed));
  await ui.updateComplete;
  expect(moreButton(ui)).toBeNull();
  source.viewDataUpdate<MiniAppViewData>(view.id, () => ({
    sourceId: 'another',
  }));
  await ui.updateComplete;
  expect(remove).toHaveBeenCalledWith(changed, expect.any(Function));
  body.withdraw = withdraw;
  body.dispatchEvent(new Event(changed));
  await ui.updateComplete;
  expect(moreButton(ui)).toBeNull();
  const removeCurrent = vi.spyOn(
    ui.querySelector('article')!,
    'removeEventListener'
  );
  ui.remove();
  expect(removeCurrent).toHaveBeenCalledWith(changed, expect.any(Function));
});

test('the menu gives Escape back to the trigger and reports a rejected host action', async () => {
  const error = Error('rejected');
  const report = vi.spyOn(console, 'error').mockImplementation(() => {});
  const pick = vi.fn(async () => null);
  const { mount } = setup(
    {
      views: true,
      pick,
      requestFullscreen: vi.fn(),
      renderBody: () =>
        Object.assign(document.createElement('article'), {
          withdraw: async () => {
            throw error;
          },
        }),
    },
    app
  );
  const ui = await mount();
  const more = moreButton(ui)!;
  more.click();
  await vi.waitUntil(() => actionButtons().length === 2);
  expect(actionButtons().map(item => item.textContent?.trim())).toEqual([
    'Replace',
    'Withdraw my permission',
  ]);
  document
    .querySelector('affine-menu input')!
    .dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
  expect(document.activeElement).toBe(more);
  expect(actionButtons()).toHaveLength(0);
  more.click();
  await vi.waitUntil(() => actionButtons().length === 2);
  actionButtons()[1]!.click();
  await vi.waitFor(() =>
    expect(report).toHaveBeenCalledWith('Mini app withdrawal failed', error)
  );
  report.mockRestore();
  more.click();
  await vi.waitUntil(() => actionButtons().length === 2);
  actionButtons()[0]!.click();
  expect(pick).toHaveBeenCalledOnce();
});

test('a locked view allows interaction and full screen, but no replacement', async () => {
  const requestFullscreen = vi.fn();
  const { mount, source } = setup(
    {
      views: true,
      pick: vi.fn(),
      renderBody: () => document.createElement('article'),
      requestFullscreen,
    },
    app
  );
  source.locked$.value = true;
  const ui = await mount();
  const toggle = ui.querySelector<HTMLButtonElement>('[aria-pressed]')!;
  const full = ui.querySelector<HTMLButtonElement>('button[aria-label]')!;
  expect(ui.querySelectorAll('button')).toHaveLength(2);
  expect(full.disabled).toBe(true);
  toggle.click();
  await ui.updateComplete;
  full.click();
  expect(requestFullscreen).toHaveBeenCalledExactlyOnceWith(
    ui.querySelector('article'),
    full
  );
  full.focus();
  full.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
  );
  await ui.updateComplete;
  expect(document.activeElement).toBe(toggle);
  expect(full.disabled).toBe(true);
  expect(ui.querySelector('[inert] article')).toBeTruthy();
  toggle.click();
  await ui.updateComplete;
  document.body.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true })
  );
  await ui.updateComplete;
  expect(toggle.getAttribute('aria-pressed')).toBe('false');
});

test.each(['source', 'locked', 'removed', 'cancel'])(
  'a late pick cannot overwrite a view: %s',
  async mode => {
    const pick = vi.fn(async () => (mode === 'cancel' ? null : app));
    const { mount, source, view } = setup({
      views: true,
      pick,
      renderBody: () => null,
    });
    const ui = await mount();
    ui.querySelector('button')!.click();
    if (mode === 'source')
      source.viewDataUpdate<MiniAppViewData>(view.id, () => ({
        sourceId: 'other',
      }));
    if (mode === 'locked') source.locked$.value = true;
    if (mode === 'removed') ui.remove();
    await ui.updateComplete;
    expect(pick).toHaveBeenCalledOnce();
    expect(view.data$.value?.miniAppRef).toBeUndefined();
  }
);
