/**
 * A stored family the host ships no file for falls back to `sans-serif` on
 * every surface that lays its text out in the DOM.
 *
 * The canvas painted that fallback (`getFontString`), while the
 * `affine:edgeless-text` block and the three in-place editors named the stored
 * family alone: the browser then took its default font, a serif one. This spec
 * would have caught the block painting in serif, and a text, a shape text and
 * a connector label changing font for as long as they were edited.
 *
 * Satoshi is the case in point: withdrawn from the default lists (#396), and
 * stored forever in the documents that used it.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { mountShapeTextEditor } from '@labre/affine/gfx/shape';
import { getFontString, mountTextElementEditor } from '@labre/affine/gfx/text';
import {
  type ConnectorElementModel,
  FontFamily,
  type ShapeElementModel,
  ShapeType,
  type TextElementModel,
} from '@labre/affine/model';
import { mountConnectorLabelEditor } from '@labre/affine-gfx-connector';
import { beforeEach, describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { getDocRootBlock, getSurface } from '../utils/edgeless.js';
import { addText, until } from '../utils/edgeless-text.js';
import { setupEditor } from '../utils/setup.js';

const fontFamily = FontFamily.Satoshi;
const FONT_SIZE = 16;
const START = [100, 100];
const END = [500, 100];
const LABEL_BOX = [280, 90, 40, 20];
const WITH_FALLBACK = `"${fontFamily}", sans-serif`;

describe('a stored font family the host does not load', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const add = <T>(props: Record<string, unknown> & { type: string }) => {
    const surface = getSurface(window.doc, window.editor).model;
    return surface.getElementById(surface.addElement(props)) as T;
  };

  const expectFallback = (selector: string) =>
    until(() => {
      const text = edgeless.querySelector(`${selector} [data-v-text]`);
      expect(text, `no text drawn in ${selector}`).toBeTruthy();
      expect(getComputedStyle(text!).fontFamily).toBe(WITH_FALLBACK);
    });

  test('no host file, no face: the premise of this spec', () => {
    expect(
      [...document.fonts].filter(face => face.family.includes(fontFamily))
    ).toEqual([]);
  });

  test('the canvas names the fallback once', () => {
    const font = getFontString({
      fontStyle: 'normal',
      fontWeight: '400',
      fontSize: FONT_SIZE,
      fontFamily,
    });
    expect(font.endsWith(`px ${WITH_FALLBACK}`)).toBe(true);
  });

  test('the edgeless text block', async () => {
    await addText({ fontFamily });
    await expectFallback('affine-edgeless-text');
  });

  test('the canvas text editor', async () => {
    const text = add<TextElementModel>({
      type: 'text',
      text: new Y.Text('Hello'),
      xywh: '[100,100,200,40]',
      fontFamily,
    });
    mountTextElementEditor(text, edgeless);
    await expectFallback('edgeless-text-editor');
  });

  test('the shape text editor', async () => {
    const shape = add<ShapeElementModel>({
      type: 'shape',
      shapeType: ShapeType.Rect,
      text: new Y.Text('Hello'),
      xywh: '[100,100,200,100]',
      fontFamily,
    });
    mountShapeTextEditor(shape, edgeless);
    await expectFallback('edgeless-shape-text-editor');
  });

  test('the connector label editor', async () => {
    const connector = add<ConnectorElementModel>({
      type: 'connector',
      source: { position: START },
      target: { position: END },
      text: new Y.Text('Hello'),
      labelXYWH: LABEL_BOX,
      labelStyle: {
        color: '#000000',
        fontFamily,
        fontSize: FONT_SIZE,
        fontStyle: 'normal',
        fontWeight: '400',
        textAlign: 'center',
      },
    });
    mountConnectorLabelEditor(connector, edgeless);
    await expectFallback('edgeless-connector-label-editor');
  });
});
