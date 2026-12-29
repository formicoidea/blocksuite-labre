import '@toeverything/theme/style.css';
import '@toeverything/theme/fonts.css';

import { ViewExtensionManager } from '@labre/affine/ext-loader';
import { getInternalViewExtensions } from '@labre/affine/extensions/view';
import type { BlockFlags } from '@labre/affine/flags';
import type { DocMode } from '@labre/affine/model';
import { AffineSchemas } from '@labre/affine/schemas';
import {
  CommunityCanvasTextFonts,
  DocModeExtension,
  FeatureFlagService,
  FontConfigExtension,
} from '@labre/affine/shared/services';
import {
  type ViewportTurboRendererExtension,
  ViewportTurboRendererIdentifier,
} from '@labre/affine-gfx-turbo-renderer';
import type { ExtensionType, Store, Transformer } from '@labre/store';
import { Schema, Text } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { Subscription } from 'rxjs';

import { effects } from '../../effects.js';
import { TestAffineEditorContainer } from '../../index.js';
import { getTestStoreManager } from '../../store.js';
import { getTestViewManager } from '../../view.js';

const storeManager = getTestStoreManager();
const viewManager = getTestViewManager();
effects();

const storeExtensions = storeManager.get('store');

export function getRenderer() {
  return editor.std.get(
    ViewportTurboRendererIdentifier
  ) as ViewportTurboRendererExtension;
}

function createCollectionOptions() {
  const schema = new Schema();
  const room = Math.random().toString(16).slice(2, 8);

  schema.register(AffineSchemas);

  const idGenerator = createAutoIncrementIdGenerator();

  return {
    id: room,
    schema,
    idGenerator,
  };
}

function initCollection(collection: TestWorkspace) {
  const doc = collection.createDoc('doc:home').getStore();

  doc.load(() => {
    const rootId = doc.addBlock('affine:page', {
      title: new Text(),
    });
    doc.addBlock('affine:surface', {}, rootId);
  });
  doc.resetHistory();
}

async function createEditor(
  collection: TestWorkspace,
  mode: DocMode = 'page',
  extensions: ExtensionType[] = [],
  flags?: BlockFlags
) {
  // A spec asking for flags gets its own manager; everybody else keeps sharing
  // the module-level one, so the default path is byte-for-byte what it was.
  const views = flags
    ? new ViewExtensionManager(getInternalViewExtensions(flags))
    : viewManager;
  const app = document.createElement('div');
  const blockCollection = collection.docs.values().next().value;
  if (!blockCollection) {
    throw new Error('Need to create a doc first');
  }
  const doc = blockCollection.getStore();
  const editor = new TestAffineEditorContainer();
  editor.doc = doc;
  editor.mode = mode;
  // The stock `DocModeService.getEditorMode()` answers `null`, which
  // `ToolbarContext` reads as `page` — so element toolbars never rendered for
  // a surface selection in any integration test. Answer with whatever the
  // container actually mounted (live: some specs flip `editor.mode` mid-test).
  const docMode = DocModeExtension({
    getEditorMode: () => editor.mode,
    setEditorMode: newMode => editor.switchEditor(newMode),
    getPrimaryMode: () => editor.mode,
    setPrimaryMode: () => {},
    togglePrimaryMode: () => editor.mode,
    onPrimaryModeChange: () => new Subscription(),
  });
  editor.pageSpecs = [
    ...views.get('page'),
    FontConfigExtension(CommunityCanvasTextFonts),
    docMode,
    ...extensions,
  ];
  editor.edgelessSpecs = [
    ...views.get('edgeless'),
    FontConfigExtension(CommunityCanvasTextFonts),
    docMode,
    ...extensions,
  ];
  app.append(editor);

  window.editor = editor;
  window.doc = doc;

  app.style.width = '100%';
  app.style.height = '1280px';
  app.style.overflowY = 'auto';

  document.body.append(app);
  await editor.updateComplete;
  return app;
}

export function createPainterWorker() {
  const worker = new Worker(
    new URL('./turbo-painter.worker.ts', import.meta.url),
    {
      type: 'module',
    }
  );
  return worker;
}

/**
 * Forget where the last edgeless left its viewport.
 *
 * On dispose the edgeless root persists `{ centerX, centerY, zoom }` under
 * `blocksuite:<store id>:edgelessViewport` in `localStorage`, and restores it
 * on mount (`edgeless-root-block.ts`). That is the right behaviour for a real
 * doc — a user finds the board where they left it — but every spec here builds
 * its doc with the same id (`doc:home`) and `isolate: false` shares one browser
 * page, hence one `localStorage`, across every spec file. The last viewport of
 * one spec therefore became the initial viewport of the next: a spec that had
 * panned away left the following spec looking at empty space, and elements
 * created at the origin were culled before any renderer could paint them.
 * Whether a spec passed depended on which specs ran before it.
 */
function forgetPersistedViewport() {
  Object.keys(localStorage)
    .filter(key => key.endsWith(':edgelessViewport'))
    .forEach(key => localStorage.removeItem(key));
}

/**
 * Forget the native selection the last editor left behind.
 *
 * A spec that clicked or typed into a paragraph leaves a DOM range in it, and
 * removing the editor does not clear that range: it collapses onto `<body>`,
 * where the next spec FILE finds it (`isolate: false`, one page). The editor
 * reads `document.getSelection()` as the user's range whatever it points at —
 * `indentBlocks` took the range branch, found no block in it and declined, so
 * Tab on a block selection indented nothing and fell through to the root
 * fallback (`toggle-button-flavour-keymap.spec.ts` after
 * `toolbar-format-bar-width.spec.ts`). A fresh page has no range; neither
 * does a fresh editor here.
 */
function forgetLeftoverSelection() {
  document.getSelection()?.removeAllRanges();
}

/**
 * Forget the editor the last spec left mounted.
 *
 * A spec that drops the cleanup `setupEditor` returns leaves its editor, and
 * every block view of its document, in `<body>` for the rest of the suite (one
 * page, `isolate: false`). `surface-ref.spec.ts` once kept the page editor of
 * its imported snapshot (20 views), and from there on four later files failed
 * every test that read the page back (`document-style-values`,
 * `collapsed-heading-siblings`, `replace-any-element`, `attachment-blob-type`:
 * 40 tests, the nightly runs of 2026-10-30 to 2026-11-07), each of them green
 * alone. A spec that mounts a second editor (`second-editor.ts`) takes it down
 * itself, so whatever is still here belongs
 * to a spec that is over.
 */
function forgetLeftoverEditor() {
  document
    .querySelectorAll('affine-editor-container')
    .forEach(stale => (stale.closest('body > *') ?? stale).remove());
}

/**
 * Dispose of the store and the workspace the last spec built, and forget them.
 *
 * Every `setupEditor` builds a fresh `TestWorkspace`, whose y-protocols
 * `Awareness` starts a 3 s `setInterval` that only `dispose()` clears, and a
 * store whose `BlockMetaService` holds a 30 s `throttleTime` timer after
 * each local edit until the store is disposed. The page's timer list held
 * every workspace of the session that way, and through it the store, its
 * blocks and, on a canvas, the last editor mounted on it: 30 edgeless mounts
 * kept 30 `BlockStdScope`s and about 650 KB of JS heap each, on top of the
 * detached DOM and canvases they hold (`editor-teardown.spec.ts`,
 * docs/lessons.md 39). Run from `cleanup` and again before a mount, for a
 * spec that dropped its cleanup.
 */
function forgetLeftoverCollection() {
  window.doc?.dispose();
  window.collection?.dispose();
  delete (window as any).doc;
  delete (window as any).collection;
}

type SetupEditorOptions = {
  extensions?: ExtensionType[];
  enableDomRenderer?: boolean;
  /**
   * Tooling flags, so a spec can mount an editor with a framework switched OFF
   * and exercise the real gated view layer rather than simulating the effect.
   * Omitted (the default for every other spec) reuses the shared manager, with
   * everything enabled.
   */
  flags?: BlockFlags;
};

export async function setupEditor(
  mode: DocMode = 'page',
  extensionsInput?: ExtensionType[],
  optionsInput?: SetupEditorOptions
) {
  const extensions: ExtensionType[] = extensionsInput ?? [];
  const options: SetupEditorOptions = optionsInput ?? {};
  const enableDomRenderer = options?.enableDomRenderer ?? false;

  forgetPersistedViewport();
  forgetLeftoverSelection();
  forgetLeftoverEditor();
  forgetLeftoverCollection();

  const collection = new TestWorkspace(createCollectionOptions());
  collection.storeExtensions = storeExtensions;
  collection.meta.initialize();

  window.collection = collection;

  initCollection(collection);

  if (enableDomRenderer) {
    const docStore = window.collection.docs.get('doc:home')?.getStore();
    const featureFlagService = docStore?.get(FeatureFlagService);
    featureFlagService?.setFlag('enable_dom_renderer', true);
  }

  let appElement: HTMLElement | null = await createEditor(
    collection,
    mode,
    extensions,
    options.flags
  );

  // Let go of the app once removed: a spec keeps its last cleanup in scope
  // (a `let`, the frame of an async test), and the app holds the editor.
  return () => {
    appElement?.remove();
    appElement = null;
    cleanup();
  };
}

export function cleanup() {
  window.editor?.remove();

  forgetLeftoverCollection();

  delete (window as any).editor;
}

declare global {
  const editor: TestAffineEditorContainer;
  const doc: Store;
  const collection: TestWorkspace;
  const job: Transformer;
  interface Window {
    editor: TestAffineEditorContainer;
    doc: Store;
    job: Transformer;
    collection: TestWorkspace;
    renderer: ViewportTurboRendererExtension;
  }
}
