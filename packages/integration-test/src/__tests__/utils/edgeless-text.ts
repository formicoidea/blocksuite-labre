import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import {
  type EdgelessTextBlockModel,
  FontFamily,
  FontStyle,
  FontWeight,
} from '@labre/affine/model';
import {
  CommunityCanvasTextFonts,
  FontLoaderService,
} from '@labre/affine/shared/services';
import { type Store, Text } from '@labre/store';
import { expect, vi } from 'vitest';
import type * as Y from 'yjs';

import interUrl from '../../../../../node_modules/katex/dist/fonts/KaTeX_Main-Regular.woff2?url';
import loraUrl from '../../../../../node_modules/katex/dist/fonts/KaTeX_Typewriter-Regular.woff2?url';
import type { TestAffineEditorContainer } from '../../index.js';
import { getDocRootBlock } from './edgeless.js';
import { setupEditor } from './setup.js';

/** Someone looking at the document: a store, and the editor that draws it. */
export type Client = { store: Store; editor: TestAffineEditorContainer };

export const me = (): Client => ({ store: window.doc, editor: window.editor });

/** Over 220px on one line, the least a text of free width takes. */
export const LONG =
  'The quick brown fox jumps over the lazy dog while the five boxing wizards jump quickly over it, again and again.';

/**
 * An edgeless editor whose canvas fonts are two local files: Inter, which the
 * loader asks for at once, and Lora, which it asks for five seconds later. The
 * box of a text depends on its font, so these specs do not depend on a CDN.
 */
export async function setupTextEditor({
  inter = interUrl,
  lora = loraUrl,
} = {}) {
  const fonts = [...CommunityCanvasTextFonts];
  const file = (font: FontFamily, url: string) => ({
    font,
    url,
    weight: FontWeight.Regular,
    style: FontStyle.Normal,
  });
  CommunityCanvasTextFonts.splice(
    0,
    fonts.length,
    file(FontFamily.Inter, inter),
    file(FontFamily.Lora, lora)
  );
  const cleanup = await setupEditor('edgeless');
  if (inter === interUrl) await fontIsIn(FontFamily.Inter);
  return () => {
    cleanup();
    CommunityCanvasTextFonts.splice(0, 2, ...fonts);
  };
}

export const until = <T>(check: () => T, timeout = 5000) =>
  vi.waitFor(check, { timeout, interval: 16 });

/**
 * The loader asks for Lora after five seconds, then waits up to two more for
 * the browser to be idle: a busy runner needs them.
 */
const FONT_TIMEOUT = 10_000;

export const fontIsIn = (family: FontFamily) =>
  until(
    () =>
      expect(
        fontLoader().fontFaces.find(face => face.family.includes(family))
          ?.status
      ).toBe('loaded'),
    FONT_TIMEOUT
  );

export const fontLoader = () => window.editor.std.get(FontLoaderService);

/** Whatever the last change had to render, lay out and measure is done. */
export async function drawn() {
  for (let frame = 0; frame < 5; frame++)
    await new Promise(requestAnimationFrame);
}

export const rootOf = ({ store, editor }: Client): EdgelessRootBlockComponent =>
  getDocRootBlock(store, editor, 'edgeless');

/** By default the text of `addText` is in the part of the canvas on screen. */
export const look = async (
  client: Client,
  zoom: number,
  center: [number, number] = [500, 500]
) => {
  rootOf(client).gfx.viewport.setViewport(zoom, center);
  await drawn();
};

export const select = (client: Client, elements: string[], editing = false) =>
  rootOf(client).gfx.selection.set({ elements, editing });

/** One line in a text at (400, 300): a box at (0, 0) is one that got lost. */
export const addText = async (
  props: Record<string, unknown> = {},
  text = 'Hello'
) => {
  const { store } = me();
  const surface = store.getModelsByFlavour('affine:surface')[0];
  const id = store.addBlock(
    'affine:edgeless-text',
    { xywh: '[400,300,220,26]', ...props },
    surface
  );
  const paragraph = store.addBlock(
    'affine:paragraph',
    { type: 'text', text: new Text(text) },
    id
  );
  await until(() =>
    expect(
      layoutOf(me(), id).h / modelOf(me(), id).props.scale
    ).toBeGreaterThan(20)
  );
  await drawn();
  return { id, paragraph };
};

export const type = ({ store }: Client, paragraph: string, line = 'one\n') =>
  store.getBlock(paragraph)!.model.text!.insert(line, 0);

export const modelOf = ({ store }: Client, id: string) =>
  store.getBlock(id)!.model as EdgelessTextBlockModel;

export const yBlock = (store: Store, id: string) =>
  store.doc.spaceDoc.getMap<Y.Map<unknown>>('blocks').get(id)!;

/** The box everyone gets, not what one client shows. */
export const storedBox = ({ store }: Client, id: string) =>
  yBlock(store, id).get('prop:xywh') as string | undefined;

/** The size on the canvas of what is drawn, before any zoom or rotation. */
export const layoutOf = ({ editor, store }: Client, id: string) => {
  const container = editor.host?.view
    .getBlock(id)
    ?.querySelector<HTMLElement>('.edgeless-text-block-container');
  const { scale } = modelOf({ editor, store }, id).props;
  return {
    w: (container?.offsetWidth ?? 0) * scale,
    h: (container?.offsetHeight ?? 0) * scale,
  };
};

/** The stored box is at this corner and holds what is drawn. */
export const expectBox = (
  client: Client,
  id: string,
  corner: [number, number] = [400, 300]
) => {
  const [x, y, w, h] = JSON.parse(storedBox(client, id) ?? '[]');
  const laidOut = layoutOf(client, id);
  expect([x, y]).toEqual(corner);
  // `offsetWidth` is rounded.
  expect(Math.abs(w - laidOut.w)).toBeLessThan(1);
  expect(Math.abs(h - laidOut.h)).toBeLessThan(1);
};
