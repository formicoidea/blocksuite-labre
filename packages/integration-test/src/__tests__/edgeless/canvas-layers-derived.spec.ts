/**
 * User layers (ADR 0031 §6): a block DERIVED from another one goes beside it.
 *
 * `canvas-layers.spec.ts` owns what lands in the active layer (a new drawing,
 * a foreign paste, a template, an import) and what a duplicate keeps. This
 * one owns the gestures that make a block out of an existing one and delete
 * nothing of the user's intent about where it lives:
 *
 * - the note or shape an auto-complete arrow clones beside its source;
 * - the note the note slicer splits off;
 * - the block that replaces a link when its view changes on the canvas
 *   (bookmark → embed, an external embed → card, an iframe → card);
 * - a linked doc turned into a synced doc and back;
 * - the note "duplicate as note" puts beside a synced doc.
 *
 * Each one used to write through `store.addBlock` with no layer (the default
 * layer) or through the CRUD `addBlock` with none (the active layer); both
 * left the new block away from its source once the viewer had picked another
 * layer. A source in the default layer keeps its derived block there too,
 * whatever layer is active.
 *
 * The last describe is a table of every CONVERSION, a block deleted for another
 * one in its place, by every container the block may sit in. It would have
 * caught each of them losing the depth, the shared hide, the discussions (the
 * next opening then resolved the thread), the connectors, the group or the
 * frame, and the block left in both its group and the frame around it. Frame
 * adoption exists in a real editor only. A canvas toolbar that gains a
 * `conversions` group fails here until the table covers it.
 */
import { importPage } from '@labre/affine/blocks/bookmark';
import {
  replaceBlockWithShape,
  replaceWithAnswer,
} from '@labre/affine/blocks/image';
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { EdgelessLegacySlotIdentifier } from '@labre/affine/blocks/surface';
import {
  type AttachmentBlockModel,
  type BookmarkBlockModel,
  type ConnectorElementModel,
  type ImageBlockModel,
  ShapeType,
} from '@labre/affine/model';
import {
  HtmlFileConfigExtension,
  SelectionPaneProvider,
  type ToolbarAction,
  type ToolbarActions,
  ToolbarContext,
  ToolbarRegistryIdentifier,
} from '@labre/affine/shared/services';
import {
  DEFAULT_LAYER_ID,
  type GfxModel,
  isGfxGroupCompatibleModel,
  ownLayerOf,
} from '@labre/affine/std/gfx';
import { Text } from '@labre/store';
import { page, userEvent } from 'vitest/browser';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

const PANE_WIDGET = 'edgeless-selection-pane-widget';
const YOUTUBE = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

describe('a derived block lands beside its source', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless', [
      HtmlFileConfigExtension({
        importPage: async () => ({
          status: 'imported',
          asset: {
            sourceId: 'page',
            name: 'page.html',
            type: 'text/html',
            size: 1,
          },
        }),
      }),
    ]);
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    edgeless.std.event.active = true;
    return cleanup;
  });

  const gfx = () => edgeless.service.gfx;
  const surface = () => edgeless.service.surface;
  const crud = () => edgeless.service.crud;
  const model = (id: string) => gfx().getElementById(id) as GfxModel;
  const root = () => edgeless.widgetComponents[PANE_WIDGET]!.shadowRoot!;
  const layerRow = (id: string) =>
    Array.from(
      root().querySelectorAll<HTMLElement>(
        '[data-testid="selection-pane-layer"]'
      )
    ).find(row => row.dataset.id === id)!;
  const blockIds = () => new Set(gfx().layer.blocks.map(block => block.id));
  const newBlocks = (before: Set<string>, flavour: string) =>
    gfx()
      .layer.blocks.filter(
        block => !before.has(block.id) && block.flavour === flavour
      )
      .map(block => block.id);

  const settle = async () => {
    await edgeless.updateComplete;
    await wait(50);
  };

  const frames = async (count = 4) => {
    for (let i = 0; i < count; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  };

  /** A second layer, made active: what is created next lands in it. */
  const secondLayer = async () => {
    edgeless.std.get(SelectionPaneProvider).open();
    await settle();
    await userEvent.click(
      page.elementLocator(
        root().querySelector('[data-testid="selection-pane-new-layer"]')!
      )
    );
    await settle();
    await userEvent.keyboard('{Enter}');
    await settle();
    return Object.keys(surface().props.layers ?? {}).find(
      id => id !== DEFAULT_LAYER_ID
    )!;
  };

  /** Make the default layer the active one, from its row. */
  const activateDefault = async () => {
    await userEvent.click(
      page.elementLocator(
        layerRow(DEFAULT_LAYER_ID).querySelector('.selection-pane-label')!
      )
    );
    await settle();
    expect(layerRow(DEFAULT_LAYER_ID).hasAttribute('data-active')).toBe(true);
  };

  const addNote = (xywh: string, paragraphs = 1) => {
    const note = crud().addBlock('affine:note', { xywh }, window.doc.root!.id);
    for (let i = 0; i < paragraphs; i++) {
      window.doc.addBlock(
        'affine:paragraph',
        { text: new Text(`line ${i + 1}`) },
        note
      );
    }
    return note;
  };

  /** Select, then let the toolbar widget resolve the selection as a user's. */
  const selectAndRender = async (id: string) => {
    gfx().selection.set({ elements: [id], editing: false });
    await wait(250);
    await edgeless.updateComplete;
    await frames();
  };

  /** The canvas toolbar's own action, run as its button runs it. */
  const runSurfaceAction = (flavour: string, actionId: string) => {
    const find = (actions: ToolbarActions): ToolbarAction | undefined => {
      for (const action of actions) {
        if (action.id === actionId && 'run' in action && action.run) {
          return action as ToolbarAction;
        }
        if ('actions' in action && Array.isArray(action.actions)) {
          const found = find(action.actions as ToolbarActions);
          if (found) return found;
        }
      }
      return undefined;
    };
    const row = `affine:surface:${flavour.split(':').pop()}`;
    const registry = edgeless.std.get(ToolbarRegistryIdentifier);
    for (const [variant, module] of registry.modules) {
      if (!variant.endsWith(row)) continue;
      const action = find(module.config.actions);
      if (action) {
        action.run!(new ToolbarContext(edgeless.std));
        return;
      }
    }
    throw new Error(`no canvas toolbar action ${actionId} for ${flavour}`);
  };

  const otherDoc = () => {
    const store = window.collection.createDoc('doc:other').getStore({
      id: 'doc:other',
    });
    store.load(() => {
      const rootId = store.addBlock('affine:page', {
        title: new Text('Other'),
      });
      store.addBlock('affine:surface', {}, rootId);
      const note = store.addBlock('affine:note', {}, rootId);
      store.addBlock('affine:paragraph', { text: new Text('borrowed') }, note);
    });
    return 'doc:other';
  };

  const autoCompleteArrow = () => {
    const rect = document.querySelector('edgeless-selected-rect');
    const widget = (rect?.shadowRoot ?? rect)?.querySelector(
      'edgeless-auto-complete'
    );
    return (widget?.shadowRoot ?? widget)?.querySelector<HTMLElement>(
      '.edgeless-auto-complete-arrow'
    );
  };

  describe('what an auto-complete arrow clones', () => {
    const cloneByArrow = async (note: string) => {
      const before = blockIds();
      await selectAndRender(note);
      const arrow = autoCompleteArrow();
      expect(arrow, 'the note offers an arrow').toBeTruthy();
      await userEvent.click(page.elementLocator(arrow!));
      await settle();
      const clones = newBlocks(before, 'affine:note');
      expect(clones).toHaveLength(1);
      return clones[0];
    };

    test('beside a note in a user layer', async () => {
      const created = await secondLayer();
      const note = addNote('[0,0,400,100]');
      await settle();
      expect(ownLayerOf(model(note))).toBe(created);
      await activateDefault();

      expect(ownLayerOf(model(await cloneByArrow(note)))).toBe(created);
    });

    test('beside a note in the default layer, a user layer active', async () => {
      const note = addNote('[0,0,400,100]');
      await settle();
      const created = await secondLayer();
      expect(ownLayerOf(model(note))).toBeUndefined();

      const clone = await cloneByArrow(note);
      expect(created).toBeTruthy();
      expect(ownLayerOf(model(clone))).toBeUndefined();
    });

    // The element counterpart: the clone is built from `serialize()`, which
    // names no layer for a default-layer shape, so it asks explicitly.
    test('beside a shape in the default layer, a user layer active', async () => {
      const shape = crud().addElement('shape', {
        shapeType: ShapeType.Rect,
        xywh: '[0,0,100,100]',
      })!;
      await settle();
      const created = await secondLayer();
      expect(ownLayerOf(model(shape))).toBeUndefined();
      const before = new Set(surface().elementModels.map(e => e.id));

      await selectAndRender(shape);
      const arrow = autoCompleteArrow();
      expect(arrow, 'the shape offers an arrow').toBeTruthy();
      await userEvent.click(page.elementLocator(arrow!));
      await settle();

      const clones = surface()
        .getElementsByType('shape')
        .filter(element => !before.has(element.id));
      expect(clones).toHaveLength(1);
      expect(created).toBeTruthy();
      expect(ownLayerOf(clones[0])).toBeUndefined();
      expect(clones[0].yMap.has('layer')).toBe(false);
    });
  });

  test('the note split off by the note slicer', async () => {
    const created = await secondLayer();
    const note = addNote('[0,0,400,200]', 3);
    await settle();
    await activateDefault();
    const before = blockIds();

    await selectAndRender(note);
    // The pointer is over the note first (any viewport change hides the
    // slicer until it moves), then the toolbar's scissors toggle it on.
    await userEvent.hover(
      page.elementLocator(edgeless.std.view.getBlock(note)!)
    );
    edgeless.std.get(EdgelessLegacySlotIdentifier).toggleNoteSlicer.next();
    await settle();
    await frames();
    const slicer = document.querySelector('note-slicer');
    const button = slicer?.shadowRoot?.querySelector<HTMLElement>(
      '.note-slicer-button'
    );
    expect(button, 'the slicer offers its button').toBeTruthy();
    await userEvent.click(page.elementLocator(button!));
    await settle();

    const split = newBlocks(before, 'affine:note');
    expect(split).toHaveLength(1);
    expect(ownLayerOf(model(split[0]))).toBe(created);
  });

  describe('the block that replaces a link when its view changes', () => {
    const replace = async (
      flavour: string,
      props: Record<string, unknown>,
      actionId: string
    ) => {
      const created = await secondLayer();
      const source = crud().addBlock(flavour, props, surface().id);
      await settle();
      expect(ownLayerOf(model(source))).toBe(created);
      await activateDefault();
      const before = blockIds();

      await selectAndRender(source);
      runSurfaceAction(flavour, actionId);
      await settle();

      expect(window.doc.getBlock(source), 'the source is replaced').toBeFalsy();
      const replacement = [...blockIds()].filter(id => !before.has(id));
      expect(replacement).toHaveLength(1);
      expect(ownLayerOf(model(replacement[0]))).toBe(created);
    };

    test('a bookmark shown as an embed', async () => {
      await replace(
        'affine:bookmark',
        { url: YOUTUBE, xywh: '[0,0,400,100]', style: 'horizontal' },
        'embed'
      );
    });

    test('an external embed shown as a card', async () => {
      await replace(
        'affine:embed-youtube',
        { url: YOUTUBE, xywh: '[0,0,400,300]', style: 'video' },
        'card'
      );
    });

    test('an iframe shown as a card', async () => {
      await replace(
        'affine:embed-iframe',
        { url: YOUTUBE, xywh: '[0,0,400,300]' },
        'card'
      );
    });
  });

  describe('a doc embed', () => {
    const convert = async (
      flavour: string,
      style: string,
      method: 'convertToEmbed' | 'convertToCard'
    ) => {
      const pageId = otherDoc();
      const created = await secondLayer();
      const source = crud().addBlock(
        flavour,
        { pageId, xywh: '[0,0,400,300]', style },
        surface().id
      );
      await settle();
      expect(ownLayerOf(model(source))).toBe(created);
      await activateDefault();
      const before = blockIds();

      (
        edgeless.std.view.getBlock(source) as unknown as Record<
          typeof method,
          () => void
        >
      )[method]();
      await settle();

      const replacement = [...blockIds()].filter(id => !before.has(id));
      expect(replacement).toHaveLength(1);
      expect(ownLayerOf(model(replacement[0]))).toBe(created);
    };

    test('a linked doc turned into a synced doc', async () => {
      await convert('affine:embed-linked-doc', 'vertical', 'convertToEmbed');
    });

    test('a synced doc turned into a linked doc', async () => {
      await convert('affine:embed-synced-doc', 'syncedDoc', 'convertToCard');
    });

    test('the note "duplicate as note" puts beside a synced doc', async () => {
      const pageId = otherDoc();
      const created = await secondLayer();
      const synced = crud().addBlock(
        'affine:embed-synced-doc',
        { pageId, xywh: '[0,0,400,300]', style: 'syncedDoc' },
        surface().id
      );
      await settle();
      await activateDefault();
      const before = blockIds();

      await selectAndRender(synced);
      runSurfaceAction('affine:embed-synced-doc', 'c.duplicate-as-note');
      await wait(200);
      await settle();

      const notes = newBlocks(before, 'affine:note');
      expect(notes).toHaveLength(1);
      expect(ownLayerOf(model(notes[0]))).toBe(created);
    });
  });

  describe('a conversion keeps the place of the block it replaces', () => {
    type Conversion = {
      name: string;
      flavour: string;
      props: Record<string, unknown> | (() => Promise<Record<string, unknown>>);
      /** The canvas toolbar action that runs it. */
      action?: string;
      /** The toolbar row that offers the action, when not the flavour's own. */
      row?: string;
      run?: (id: string) => unknown;
    };

    const XYWH = '[100,100,400,300]';
    const link = (url: string, style?: string) => ({
      url,
      title: 't',
      description: 'd',
      ...(style ? { style } : {}),
    });
    const picture = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 40;
      canvas.height = 20;
      canvas.getContext('2d')!.fillRect(0, 0, 40, 20);
      const blob = await new Promise<Blob>(resolve =>
        canvas.toBlob(png => resolve(png!), 'image/png')
      );
      const sourceId = await window.doc.blobSync.set(blob);
      return { sourceId, size: blob.size };
    };
    const component = <T>(id: string) =>
      edgeless.std.view.getBlock(id) as unknown as T;

    const CONVERSIONS: Conversion[] = [
      {
        name: 'a bookmark shown as an embed',
        flavour: 'affine:bookmark',
        props: link(YOUTUBE, 'horizontal'),
        action: 'embed',
      },
      {
        name: 'a bookmark shown as an iframe',
        flavour: 'affine:bookmark',
        props: link('https://open.spotify.com/track/1', 'horizontal'),
        action: 'embed',
      },
      ...[
        ['youtube', YOUTUBE, 'video'],
        ['github', 'https://github.com/a/b/issues/1', 'horizontal'],
        ['figma', 'https://www.figma.com/file/abc/x', 'figma'],
        [
          'loom',
          'https://www.loom.com/share/0123456789abcdef0123456789abcdef',
          'video',
        ],
      ].map(([name, url, style]) => ({
        name: `a ${name} embed shown as a card`,
        flavour: `affine:embed-${name}`,
        props: link(url, style),
        action: 'card',
      })),
      {
        name: 'an iframe shown as a card',
        flavour: 'affine:embed-iframe',
        props: link(YOUTUBE),
        action: 'card',
      },
      {
        name: 'an iframe whose link cannot be embedded',
        flavour: 'affine:embed-iframe',
        props: { url: '' },
        run: id => {
          const input = document.createElement('embed-iframe-link-input-popup');
          Object.assign(input, {
            std: edgeless.std,
            model: model(id),
            inSurface: true,
          });
          (
            input as unknown as { tryToAddBookmark(url: string): void }
          ).tryToAddBookmark('https://example.com/a');
        },
      },
      {
        name: 'a linked doc turned into a synced doc',
        flavour: 'affine:embed-linked-doc',
        props: async () => ({ pageId: otherDoc(), style: 'vertical' }),
        action: 'embed',
      },
      {
        name: 'a synced doc turned into a linked doc',
        flavour: 'affine:embed-synced-doc',
        props: async () => ({ pageId: otherDoc(), style: 'syncedDoc' }),
        action: 'card',
      },
      {
        name: 'a picture file shown as an image',
        flavour: 'affine:attachment',
        props: async () => ({
          ...(await picture()),
          name: 'p.png',
          type: 'image/png',
          style: 'cubeThick',
        }),
        action: 'embed',
      },
      {
        name: 'an image turned into a file card',
        flavour: 'affine:image',
        props: async () => ({ ...(await picture()), width: 40, height: 20 }),
        run: id =>
          component<{ convertToCardView(): void }>(id).convertToCardView(),
      },
      {
        name: 'a note turned into a linked page',
        flavour: 'affine:note',
        props: {},
        row: 'affine:*',
        action: 'a.turn-into-linked-doc',
      },
      {
        name: 'a bookmark imported as the page it points at',
        flavour: 'affine:bookmark',
        props: link('https://example.com/a', 'horizontal'),
        run: id => importPage(edgeless.std, model(id) as BookmarkBlockModel),
      },
      {
        name: 'a file replaced by a picture',
        flavour: 'affine:attachment',
        props: { sourceId: 'f', name: 'a.pdf', type: 'application/pdf' },
        run: id =>
          replaceWithAnswer(edgeless.std, model(id) as AttachmentBlockModel, {
            kind: 'image',
            source: { sourceId: 'p', size: 1, width: 40, height: 20 },
          }),
      },
      {
        name: 'an image replaced by a file',
        flavour: 'affine:image',
        props: { sourceId: 'p', width: 40, height: 20 },
        run: id =>
          replaceWithAnswer(edgeless.std, model(id) as ImageBlockModel, {
            kind: 'file',
            source: {
              sourceId: 'f',
              name: 'a.pdf',
              type: 'application/pdf',
              size: 1,
            },
          }),
      },
    ];

    const PLACES = [
      'free',
      'in a frame',
      'in a group inside a frame',
      'alone in a group',
    ] as const;

    const shape = (xywh: string, index: string) =>
      surface().addElement({ type: 'shape', xywh, index });
    const group = (...ids: string[]) =>
      surface().addElement({
        type: 'group',
        index: 'a2',
        children: Object.fromEntries(ids.map(id => [id, true])),
      });
    const frame = (...ids: string[]) =>
      window.doc.addBlock(
        'affine:frame',
        {
          xywh: '[-500,-500,3000,3000]',
          index: 'Zz',
          childElementIds: Object.fromEntries(ids.map(id => [id, true])),
        },
        surface().id
      );

    /** The block under a sibling, on its layer, hidden, discussed, connected. */
    const place = async (
      { flavour, props }: Pick<Conversion, 'flavour' | 'props'>,
      where: (typeof PLACES)[number],
      extra: Record<string, unknown> = { comments: { thread: true } }
    ) => {
      surface().props.layers = {
        [DEFAULT_LAYER_ID]: { name: 'Layer 1', index: 'a0' },
        top: { name: 'Layer 2', index: 'a1' },
      };
      const isNote = flavour === 'affine:note';
      const id = window.doc.addBlock(
        flavour,
        {
          ...(typeof props === 'function' ? await props() : props),
          xywh: XYWH,
          index: 'a1',
          layer: 'top',
          hiddenForEveryone: true,
          ...extra,
        },
        isNote ? window.doc.root!.id : surface().id
      );
      if (isNote) window.doc.addBlock('affine:paragraph', {}, id);
      const sibling = shape('[0,0,50,50]', 'a5');
      const connector = surface().addElement({
        type: 'connector',
        source: { id, position: [1, 0.5] },
        target: { id: shape('[4000,0,50,50]', 'a6') },
      });
      if (where === 'in a frame') frame(id, sibling);
      if (where === 'in a group inside a frame') frame(group(id, sibling));
      if (where === 'alone in a group') group(id);
      await settle();
      window.doc.resetHistory();
      return { id, connector };
    };

    /** Everything a conversion hands over, containers read from their side. */
    const stateOf = (id: string, connector: string) => {
      const props = (model(id) as unknown as { props: Record<string, unknown> })
        .props;
      return {
        index: model(id).index,
        hidden: props.hiddenForEveryone,
        layer: ownLayerOf(model(id)),
        comments: { ...(props.comments as object) },
        connected:
          (surface().getElementById(connector) as ConnectorElementModel).source
            .id === id,
        containers: [...surface().elementModels, ...gfx().layer.blocks]
          .filter(isGfxGroupCompatibleModel)
          .filter(container => container.childIds.includes(id))
          .map(container => container.id),
      };
    };

    for (const conversion of CONVERSIONS) {
      describe(conversion.name, () => {
        test.each(PLACES)('%s', async where => {
          const { id, connector } = await place(conversion, where);
          const before = stateOf(id, connector);
          expect(before.containers).toHaveLength(where === 'free' ? 0 : 1);
          const ids = blockIds();

          if (conversion.action) {
            await selectAndRender(id);
            runSurfaceAction(
              conversion.row ?? conversion.flavour,
              conversion.action
            );
          } else {
            await conversion.run!(id);
          }
          for (let i = 0; i < 200 && window.doc.hasBlock(id); i++) {
            await wait(10);
          }

          // Read at once: the new block may fetch, then write, on its own.
          const created = [...blockIds()].filter(it => !ids.has(it));
          expect(created).toHaveLength(1);
          expect(stateOf(created[0], connector)).toEqual(before);
          const { w, h } = model(created[0]).elementBound;
          expect(Math.min(w, h)).toBeGreaterThan(0);

          window.doc.undo();
          expect(blockIds()).toEqual(ids);
          expect(stateOf(id, connector)).toEqual(before);
          expect(window.doc.canUndo).toBe(false);
        });
      });
    }

    test.each(PLACES)('a file replaced by a shape, %s', async where => {
      const { id, connector } = await place(
        {
          flavour: 'affine:attachment',
          props: { sourceId: 'f', name: 'a.pdf' },
        },
        where,
        {}
      );
      const before = stateOf(id, connector);
      const shapeId = replaceBlockWithShape(
        edgeless.std,
        model(id) as AttachmentBlockModel
      )!;
      await settle();

      const created = surface().getElementById(shapeId)!;
      expect(created.hiddenForEveryone).toBe(true);
      expect(created.index).toBe(before.index);
      expect(created.layer).toBe('top');
      expect(created.group?.id).toBe(before.containers[0]);
    });

    test('every canvas toolbar that converts is in the table', () => {
      const converting = [
        ...edgeless.std.get(ToolbarRegistryIdentifier).modules,
      ]
        .filter(
          ([variant, module]) =>
            variant.includes('affine:surface:') &&
            module.config.actions.some(
              action =>
                action.id.endsWith('.conversions') && 'actions' in action
            )
        )
        .map(([variant]) => variant);
      const tested = CONVERSIONS.filter(({ action }) => action).map(
        ({ row, flavour }) =>
          `affine:surface:${(row ?? flavour).split(':').pop()}`
      );
      expect(new Set(converting)).toEqual(new Set(tested));
    });
  });
});
