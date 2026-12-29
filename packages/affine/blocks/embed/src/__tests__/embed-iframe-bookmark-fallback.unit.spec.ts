/**
 * A link the iframe cannot embed becomes a bookmark card IN THE IFRAME'S
 * PLACE on the canvas (#883).
 *
 * The link input's fallback (`tryToAddBookmark`) wrote
 * `addBlock('affine:bookmark', { url })` and nothing else. On the canvas the
 * card took the schema's `xywh` (`[0,0,0,0]`: invisible, at the origin) and
 * index (`a0`: under everything), left its layer to the default one and
 * dropped the iframe's "Hide for everyone". What this pins, on a real store:
 *
 * - on the canvas the card keeps the iframe's position, at the bookmark
 *   card's own size, and its index, its layer (the default one included,
 *   whatever layer the viewer has active) and its shared hide;
 * - in a note it stays a plain card: no geometry is written.
 */
import {
  CanvasActiveLayer,
  SurfaceBlockSchemaExtension,
} from '@labre/affine-block-surface';
import {
  BookmarkBlockSchemaExtension,
  BookmarkStyles,
  EmbedIframeBlockSchemaExtension,
  NoteBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  EMBED_CARD_HEIGHT,
  EMBED_CARD_WIDTH,
} from '@labre/affine-shared/consts';
import type { BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import type { BlockModel } from '@labre/store';
import { Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { describe, expect, test } from 'vitest';

import { EmbedIframeLinkInputBase } from '../embed-iframe-block/components/embed-iframe-link-input-base.js';

let seq = 0;

function openDoc(iframeProps: Record<string, unknown>, inSurface: boolean) {
  const workspace = new TestWorkspace({ id: `iframe-fallback-${seq++}` });
  workspace.storeExtensions = [
    RootBlockSchemaExtension,
    SurfaceBlockSchemaExtension,
    NoteBlockSchemaExtension,
    BookmarkBlockSchemaExtension,
    EmbedIframeBlockSchemaExtension,
  ];
  workspace.meta.initialize();
  const store = workspace.createDoc('doc').getStore();
  let iframeId = '';
  let surfaceId = '';
  store.load(() => {
    const rootId = store.addBlock('affine:page', { title: new Text('p') });
    surfaceId = store.addBlock('affine:surface', {}, rootId);
    const noteId = store.addBlock('affine:note', {}, rootId);
    iframeId = store.addBlock(
      'affine:embed-iframe',
      iframeProps,
      inSurface ? surfaceId : noteId
    );
  });
  const surface = store.getModelById(surfaceId) as unknown as {
    props: { layers?: Record<string, { name: string; index: string }> };
  };
  surface.props.layers = {
    '@default': { name: 'Layer 1', index: 'a0' },
    back: { name: 'Back', index: 'Zz' },
    front: { name: 'Front', index: 'a5' },
  };

  const std = {
    store,
    get: (id: unknown) => {
      if (id !== GfxControllerIdentifier) throw new Error('unexpected get');
      return { surface };
    },
    getOptional: (id: unknown) =>
      id === CanvasActiveLayer ? { resolve: () => 'front' } : null,
    event: { active: false },
    selection: { setGroup() {}, create() {} },
  } as unknown as BlockStdScope;

  const input = {
    model: store.getModelById(iframeId),
    std,
    store,
    inSurface,
    notificationService: null,
    abortController: undefined,
  };
  (
    EmbedIframeLinkInputBase.prototype as unknown as {
      tryToAddBookmark(this: typeof input, url: string): void;
    }
  ).tryToAddBookmark.call(input, 'https://example.com/not-embeddable');

  const [card] = store.getModelsByFlavour('affine:bookmark') as (BlockModel & {
    props: Record<string, unknown>;
  })[];
  return { store, card, iframeId };
}

const style = BookmarkStyles[1];

describe('an iframe link that cannot embed becomes a card in its place', () => {
  test('on the canvas: position, card size, index, layer, shared hide', () => {
    const { store, card, iframeId } = openDoc(
      {
        xywh: '[100,200,752,406]',
        index: 'a9',
        layer: 'back',
        hiddenForEveryone: true,
      },
      true
    );
    expect(store.getModelById(iframeId)).toBeNull();
    expect(card.props.xywh).toBe(
      `[100,200,${EMBED_CARD_WIDTH[style]},${EMBED_CARD_HEIGHT[style]}]`
    );
    expect(card.props.index).toBe('a9');
    expect(card.props.layer).toBe('back');
    expect(card.props.hiddenForEveryone).toBe(true);
  });

  test('an iframe in the default layer stays there, whatever is active', () => {
    const { card } = openDoc({ xywh: '[0,0,752,406]', index: 'a3' }, true);
    expect(card.props.layer).toBeUndefined();
    expect(card.props.hiddenForEveryone).toBeUndefined();
  });

  test('in a note, the card writes no geometry', () => {
    const { card } = openDoc({}, false);
    expect(card.props.xywh).toBe('[0,0,0,0]');
    expect(card.props.layer).toBeUndefined();
  });
});
