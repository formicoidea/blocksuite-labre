/**
 * Enter in a text of the canvas goes to the line right below.
 *
 * What it would have caught: the empty line Enter opens was five lines high in
 * the canvas text editor (every framework names its elements with one) and in
 * the connector label editor, with the caret on the middle one, and the box
 * stored for the text was as tall. The empty line itself is held by
 * `framework/std` `empty-line-height.unit.spec.ts`; this holds the editors, on
 * a real key press, and the box they store.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { getLineHeight, mountTextElementEditor } from '@labre/affine/gfx/text';
import {
  type ConnectorElementModel,
  FontFamily,
  GroupElementModel,
  TextElementModel,
} from '@labre/affine/model';
import type { RichText } from '@labre/affine/rich-text';
import { getRegisteredCommands, runCommand } from '@labre/affine/std';
import { mountConnectorLabelEditor } from '@labre/affine-gfx-connector';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import * as Y from 'yjs';

import { wait } from '../utils/common.js';
import { getDocRootBlock, getSurface } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

const SETTLE_MS = 100;

describe('Enter in a text of the canvas', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const surface = () => getSurface(window.doc, window.editor).model;

  const breakLine = async (selector: string, keys: string) => {
    await wait(SETTLE_MS);
    const richText = document.querySelector<RichText>(`${selector} rich-text`);
    if (!richText?.inlineEditor) throw new Error(`no ${selector} is open`);
    richText.inlineEditor.focusEnd();
    await wait(SETTLE_MS);
    await userEvent.keyboard(keys);
    await wait(SETTLE_MS);
    return Array.from(richText.querySelectorAll('v-line'));
  };

  test('the name of a grouped Wardley component', async () => {
    const command = getRegisteredCommands(edgeless.std).find(
      ({ id }) => id === 'wardley.addComponent'
    );
    if (!command) throw new Error('wardley.addComponent is not registered');
    runCommand(edgeless.std, command, {
      surface: 'senior-menu',
      source: 'toolbar:general',
    });
    await wait(SETTLE_MS);
    const label = surface().elementModels.find(
      element => element instanceof TextElementModel
    );
    if (!label) throw new Error('the component has no label');
    expect(label.group).toBeInstanceOf(GroupElementModel);
    const lineHeight = getLineHeight(
      label.fontFamily,
      label.fontSize,
      label.fontWeight
    );

    mountTextElementEditor(label, edgeless);
    const lines = await breakLine('edgeless-text-editor', '{Enter}');

    expect(lines).toHaveLength(2);
    const [first, second] = lines;
    expect(Math.abs(second.offsetHeight - lineHeight)).toBeLessThanOrEqual(1);
    expect(second.offsetHeight).toBe(first.offsetHeight);
    // `scrollHeight` is a whole number of pixels.
    expect(Math.abs(label.h - 2 * lineHeight)).toBeLessThanOrEqual(1);
  });

  const addConnector = () => {
    const id = surface().addElement({
      type: 'connector',
      source: { position: [0, 0] },
      target: { position: [400, 0] },
      text: new Y.Text('uses'),
      labelXYWH: [180, -10, 40, 20],
      labelStyle: { fontFamily: FontFamily.Inter, fontSize: 16 },
    });
    return surface().getElementById(id) as ConnectorElementModel;
  };

  const LABEL_EDITOR = 'edgeless-connector-label-editor';

  test.each(['{Enter}', '{Shift>}{Enter}{/Shift}'])(
    'the label of a connector: %s',
    async keys => {
      const connector = addConnector();
      mountConnectorLabelEditor(connector, edgeless);
      const lines = await breakLine(LABEL_EDITOR, keys);

      expect(connector.text?.toString()).toBe('uses\n');
      expect(lines).toHaveLength(2);
      const [first, second] = lines;
      expect(second.offsetHeight).toBe(first.offsetHeight);
    }
  );

  // Enter is also the canvas' key to open the label of the selected connector:
  // pressed in the label, it opened a second editor over the first, and the
  // next letter went before the text.
  test('the label of a connector takes the letter typed after Enter, and Escape keeps both', async () => {
    const connector = addConnector();
    edgeless.std.event.active = true;
    edgeless.gfx.selection.set({ elements: [connector.id], editing: false });
    await wait(SETTLE_MS);
    await userEvent.keyboard('{Enter}');
    await wait(SETTLE_MS);
    expect(document.querySelectorAll(LABEL_EDITOR)).toHaveLength(1);

    await breakLine(LABEL_EDITOR, '{Enter}');
    expect(document.querySelectorAll(LABEL_EDITOR)).toHaveLength(1);
    await userEvent.keyboard('b');
    await wait(SETTLE_MS);
    await userEvent.keyboard('{Escape}');
    await wait(SETTLE_MS);

    expect(document.querySelector(LABEL_EDITOR)).toBeNull();
    expect(connector.text?.toString()).toBe('uses\nb');
  });

  // The same key opens the selected text block. The browser then ran it in the
  // text that had just taken the focus, and added a line to it.
  test('a selected text block opens on Enter as it was left', async () => {
    const id = window.doc.addBlock(
      'affine:edgeless-text',
      { xywh: '[0,0,200,60]' },
      surface()
    );
    const lineId = window.doc.addBlock(
      'affine:paragraph',
      { text: new Text('Alpha') },
      id
    );
    const lines = () =>
      window.doc.getBlock(id)!.model.children.map(c => c.text?.toString());
    await wait(SETTLE_MS);
    edgeless.std.event.active = true;
    edgeless.gfx.selection.set({ elements: [id], editing: false });
    await wait(SETTLE_MS);

    await userEvent.keyboard('{Enter}');
    await wait(SETTLE_MS);
    expect(edgeless.gfx.selection.editing).toBe(true);
    expect(lines()).toEqual(['Alpha']);

    await breakLine(`[data-block-id="${lineId}"]`, '{Enter}');
    await userEvent.keyboard('b');
    await wait(SETTLE_MS);
    expect(lines()).toEqual(['Alpha', 'b']);
  });
});
