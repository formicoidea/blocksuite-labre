/**
 * A connector label keeps its width once a character is typed (#827).
 *
 * What it would have caught: while the label is empty, the editor takes its
 * `rich-text` out of flow (`isEmpty ? styleMap({ position: 'absolute', … }) :
 * nothing`) so the placeholder sizes the box. Since `styleMap` sets its values
 * through the CSSOM and returns `noChange` (0610ec1aa), switching that binding
 * to `nothing` cleared nothing: the `rich-text` stayed absolute in a box with no
 * in-flow content, shrank to min-content, wrapped one letter per line, and the
 * editor wrote that column into `labelXYWH`. `framework/global`
 * `style-map.unit.spec.ts` holds the directive; this holds the editor.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import {
  type ConnectorElementModel,
  ConnectorMode,
  ShapeType,
} from '@labre/affine/model';
import { mountConnectorLabelEditor } from '@labre/affine-gfx-connector';
import { beforeEach, describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { pointerdown, pointermove, pointerup, wait } from '../utils/common.js';
import { getDocRootBlock, getSurface } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

const WORDS = 'uses the api';
const SETTLE_MS = 200;
const GESTURE_MS = 100;
const MIDDLE = 0.5;
// What the bug stored for 12 characters of 16 px Inter (#827).
const COLLAPSED_W = 11;
const COLLAPSED_H = 229;
const PRESSES = ['first', 'second'] as const;

describe('the connector label editor', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const addConnector = async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const sourceId = surface.addElement({
      type: 'shape',
      shapeType: ShapeType.Rect,
      xywh: '[0,0,100,100]',
    });
    const targetId = surface.addElement({
      type: 'shape',
      shapeType: ShapeType.Rect,
      xywh: '[500,0,100,100]',
    });
    const connectorId = surface.addElement({
      type: 'connector',
      mode: ConnectorMode.Straight,
      source: { id: sourceId },
      target: { id: targetId },
    });
    await wait(SETTLE_MS);
    return surface.getElementById(connectorId) as ConnectorElementModel;
  };

  const openCaption = async (connector: ConnectorElementModel) => {
    const host = window.editor.host as HTMLElement;
    const [mx, my] = connector.getPointByOffsetDistance(MIDDLE);
    const [x, y] = edgeless.gfx.viewport.toViewCoord(mx, my);
    pointermove(host, { x, y });
    PRESSES.forEach(() => {
      pointerdown(host, { x, y });
      pointerup(host, { x, y });
    });
    await wait(GESTURE_MS);
    const editor = document.querySelector('edgeless-connector-label-editor');
    if (!editor) throw new Error('no label editor is open');
    return editor;
  };

  test('typed words stay on one line, in the editor and in labelXYWH', async () => {
    const connector = await addConnector();
    const editor = await openCaption(connector);
    const richText = editor.querySelector('rich-text') as HTMLElement;
    expect(richText.style.position).toBe('absolute');

    connector.text?.insert(0, WORDS);
    await wait(SETTLE_MS);

    expect(richText.style.position).toBe('');
    const [, , w, h] = connector.labelXYWH ?? [0, 0, 0, 0];
    expect(w).toBeGreaterThan(h);
  });

  // Not a #827 repro: this passes without the fix, since a label that is not
  // empty opens with its rich-text in flow. It guards the re-measure on reopen
  // that the changeset promises for labels the bug already stored narrow.
  test('a label saved collapsed is measured again when it is reopened', async () => {
    const connector = await addConnector();
    const [mx, my] = connector.getPointByOffsetDistance(MIDDLE);
    const surface = getSurface(window.doc, window.editor).model;
    surface.updateElement(connector.id, {
      text: new Y.Text(WORDS),
      labelXYWH: [mx, my, COLLAPSED_W, COLLAPSED_H],
    });
    await wait(SETTLE_MS);

    // What the toolbar and Enter do; a double-click on a label lands on the label.
    mountConnectorLabelEditor(connector, edgeless);
    await wait(SETTLE_MS);

    const [, , w, h] = connector.labelXYWH ?? [0, 0, 0, 0];
    expect(w).toBeGreaterThan(h);
  });
});
