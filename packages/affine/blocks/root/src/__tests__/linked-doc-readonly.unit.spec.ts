/**
 * The canvas's two linked-page gestures create no page on a document that is
 * read-only by the time the title is given (#906).
 *
 * « Turn into linked page » (a note) and « Create linked page » (a selection)
 * ask for a title, create the page, then write its card here. The store
 * refused the card after the page was created: a page nobody links stayed in
 * the workspace, holding a copy of the content. The page editor's half is in
 * `blocks/note/src/__tests__/linked-doc-readonly.unit.spec.ts`.
 */
import {
  EdgelessCRUDIdentifier,
  SurfaceBlockSchemaExtension,
} from '@labre/affine-block-surface';
import {
  EmbedLinkedDocBlockSchemaExtension,
  EmbedSyncedDocBlockSchemaExtension,
  FrameBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  CHROME_NOTHING_CHANGED,
  NotificationProvider,
  type ToolbarContext,
} from '@labre/affine-shared/services';
import type { BlockModel } from '@labre/store';
import { Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { moreActions } from '../edgeless/configs/toolbar/more.js';

vi.mock('../edgeless/configs/toolbar/utils.js', () => ({
  getEdgelessWith: (ctx: ToolbarContext) => {
    const { store } = ctx;
    return {
      store,
      surfaceBlockModel: store.getBlocksByFlavour('affine:surface')[0]!.model,
      service: {
        getConnectors: () => [],
        removeElement: (id: string) => store.deleteBlock(id),
      },
    };
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

type Runnable = { id: string; run?: (ctx: ToolbarContext) => void };
type Entry = Runnable & { actions?: Runnable[] };

function run(id: string, ctx: ToolbarContext) {
  const found = (moreActions as unknown as Entry[])
    .flatMap(entry => entry.actions ?? [entry])
    .find(entry => entry.id === id);
  if (!found?.run) throw new Error(`no action ${id}`);
  found.run(ctx);
}

function openCanvas() {
  const workspace = new TestWorkspace({ id: 'canvas-linked-doc-readonly' });
  workspace.storeExtensions = [
    RootBlockSchemaExtension,
    SurfaceBlockSchemaExtension,
    NoteBlockSchemaExtension,
    ParagraphBlockSchemaExtension,
    FrameBlockSchemaExtension,
    EmbedLinkedDocBlockSchemaExtension,
    EmbedSyncedDocBlockSchemaExtension,
  ];
  workspace.meta.initialize();
  const store = workspace.createDoc('page').getStore();
  let noteId = '';
  let frameId = '';
  store.load(() => {
    const root = store.addBlock('affine:page', { title: new Text('') });
    const surface = store.addBlock('affine:surface', {}, root);
    noteId = store.addBlock('affine:note', {}, root);
    store.addBlock('affine:paragraph', { text: new Text('a') }, noteId);
    frameId = store.addBlock(
      'affine:frame',
      { title: new Text('f'), xywh: '[0,0,100,100]' },
      surface
    );
  });

  const prompt = Promise.withResolvers<string | null>();
  const asked = vi.fn(() => prompt.promise);
  const notified = vi.fn();
  const said = vi.fn();
  const std = {
    store,
    get: (id: unknown) =>
      id === EdgelessCRUDIdentifier
        ? {
            addBlock: (flavour: string, props: object, parent: string) =>
              store.addBlock(flavour, props, parent),
            updateElement: vi.fn(),
          }
        : {
            setPrimaryMode: vi.fn(),
            // The canvas controller's, read by `replaceCanvasBlock`.
            surface: store.getBlocksByFlavour('affine:surface')[0]!.model,
          },
    getOptional: (id: unknown) =>
      id === NotificationProvider
        ? { prompt: asked, notifyWithUndoAction: notified, toast: said }
        : null,
  };
  const contextFor = (model: BlockModel) =>
    ({
      std,
      store,
      host: { std, store },
      gfx: { selection: { set: vi.fn() } },
      track: vi.fn(),
      getCurrentModelByType: () => model,
      getSurfaceModels: () => [model],
    }) as unknown as ToolbarContext;

  return {
    workspace,
    store,
    prompt,
    asked,
    notified,
    said,
    note: () => store.getModelById(noteId)!,
    frame: () => store.getModelById(frameId)!,
    contextFor,
  };
}

type Canvas = ReturnType<typeof openCanvas>;
const GESTURES: [string, string, (c: Canvas) => BlockModel, string][] = [
  [
    'Turn into linked page',
    'a.turn-into-linked-doc',
    c => c.note(),
    'affine:embed-synced-doc',
  ],
  [
    'Create linked page',
    'b.create-linked-doc',
    c => c.frame(),
    'affine:embed-linked-doc',
  ],
];

/** Past the microtasks the gesture chains after the prompt's answer. */
const settled = () => new Promise(resolve => setTimeout(resolve));

describe('the canvas’s linked-page gestures on a read-only document', () => {
  test.each(GESTURES)(
    '%s: locked while the title is asked, no page is created and it is said',
    async (_, id, pick) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const canvas = openCanvas();
      try {
        const model = pick(canvas);
        run(id, canvas.contextFor(model));
        canvas.store.readonly = true;
        canvas.prompt.resolve('Title');
        await settled();

        expect.soft(canvas.asked).toHaveBeenCalledTimes(1);
        expect.soft([...canvas.workspace.docs.keys()]).toEqual(['page']);
        expect.soft(canvas.notified).not.toHaveBeenCalled();
        expect
          .soft(canvas.said.mock.calls)
          .toEqual([[CHROME_NOTHING_CHANGED[1]]]);
        expect.soft(canvas.store.getBlock(model.id)).toBeDefined();
      } finally {
        canvas.workspace.dispose();
      }
    }
  );

  test.each(GESTURES)(
    '%s: read-only from the start, no title is asked',
    async (_, id, pick) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const canvas = openCanvas();
      try {
        canvas.store.readonly = true;
        run(id, canvas.contextFor(pick(canvas)));
        canvas.prompt.resolve('Title');
        await settled();

        expect.soft(canvas.asked).not.toHaveBeenCalled();
        expect.soft([...canvas.workspace.docs.keys()]).toEqual(['page']);
      } finally {
        canvas.workspace.dispose();
      }
    }
  );

  test.each(GESTURES)(
    '%s: still writable, one page and its card',
    async (_, id, pick, flavour) => {
      const canvas = openCanvas();
      try {
        run(id, canvas.contextFor(pick(canvas)));
        canvas.prompt.resolve('Title');
        await settled();

        const [card] = canvas.store.getBlocksByFlavour(flavour);
        const { pageId } = card!.model.props as { pageId: string };
        expect([...canvas.workspace.docs.keys()]).toEqual(['page', pageId]);
      } finally {
        canvas.workspace.dispose();
      }
    }
  );
});
