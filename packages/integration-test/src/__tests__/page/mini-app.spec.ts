/**
 * ADR 0048. Real pointer input must reach the editor until the reader
 * starts the host's body, and a canvas drag must still move the card.
 */
import { insertMiniApp } from '@labre/affine/blocks/embed';
import type { EmbedHtmlModel, MiniAppImport } from '@labre/affine/model';
import {
  MiniAppConfigExtension,
  MiniAppTool,
} from '@labre/affine/shared/services';
import { expect, test, vi } from 'vitest';

import { dragModel } from '../utils/canvas-gesture.js';
import { wait } from '../utils/common.js';
import { addNote, getDocRootBlock } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

const app: MiniAppImport = {
  version: 1,
  title: 'Poll',
  importId: 'original',
  fingerprint: 'a'.repeat(64),
  html: '<p>Preview</p>',
  manifest: null,
  bindings: [],
};

async function press(selector: string) {
  await pointerMoveTo(selector, 0.5, 0.5);
  await pointerDown();
  await pointerUp();
  await wait(100);
}

test('Interact opens one body and an outside press closes it without reloading', async () => {
  const click = vi.fn();
  const renderBody = vi.fn(() => {
    const body = document.createElement('article');
    body.addEventListener('click', click);
    return body;
  });
  const clean = await setupEditor('page', [
    MiniAppConfigExtension({ renderBody }),
  ]);
  try {
    const note = addNote(window.doc);
    insertMiniApp(window.editor.std, app, { parentId: note });
    const body = '.affine-mini-app-body';
    await vi.waitUntil(() => document.querySelector(body));
    await press(body);
    expect(click).not.toHaveBeenCalled();
    // A native drag cancels the editor's pointer drag before its dragEnd.
    const nativeDrag = vi.fn();
    const card = document.querySelector('.affine-mini-app')!.parentElement!;
    card.addEventListener('dragstart', nativeDrag, { once: true });
    await pointerMoveTo('.affine-mini-app-header', 0.3, 0.5);
    await pointerDown();
    try {
      await pointerMoveTo('.affine-mini-app-header', 0.45, 0.5, 10);
    } finally {
      await pointerUp();
    }
    expect(nativeDrag).toHaveBeenCalledOnce();
    await press('.affine-mini-app-header button');
    await press(body);
    expect(click).toHaveBeenCalledOnce();
    document.body.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true })
    );
    await wait(50);
    await press(body);
    expect(click).toHaveBeenCalledOnce();
    expect(renderBody).toHaveBeenCalledTimes(2);
  } finally {
    clean();
  }
});

test('the canvas picker places a draggable import and Alt-drag copies its identity independently', async () => {
  const clean = await setupEditor('edgeless', [
    MiniAppConfigExtension({
      pick: async () => app,
      renderBody: () => {
        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', '');
        return frame;
      },
    }),
  ]);
  try {
    const root = getDocRootBlock(window.doc, window.editor, 'edgeless');
    root.std.event.active = true;
    const id = await root.std.get(MiniAppTool).insertOnCanvas(root.std);
    const model = window.doc.getModelById<EmbedHtmlModel>(id!)!;
    const before = model.xywh;
    await vi.waitUntil(() =>
      document.querySelector(
        'affine-embed-edgeless-html-block .affine-mini-app-body[inert]'
      )
    );
    // Drag left so the button at the right edge stays in the viewport.
    await dragModel(root, model, { dx: -0.15 });
    expect(model.xywh).not.toBe(before);
    await press('.affine-mini-app-header button');
    const body = document.querySelector('.affine-mini-app-body')!;
    expect(body.hasAttribute('inert')).toBe(false);
    const moved = model.xywh;
    await pointerMoveTo('.affine-mini-app-header', 0.4, 0.5);
    await pointerDown();
    try {
      await pointerMoveTo('.affine-mini-app-header', 0.45, 0.6, 8);
      await vi.waitFor(() => expect(body.hasAttribute('inert')).toBe(true));
      await pointerMoveTo('.affine-mini-app-body', 0.45, 0.65, 8);
    } finally {
      await pointerUp();
    }
    await vi.waitFor(() => expect(model.xywh).not.toBe(moved));
    document.body.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true })
    );
    await wait(50);
    await dragModel(root, model, { alt: true });
    const copies = window.doc.getModelsByFlavour(
      'affine:embed-html'
    ) as EmbedHtmlModel[];
    expect(copies).toHaveLength(2);
    const copy = copies.find(item => item.id !== id)!;
    expect(copy.props.miniApp!.importId).not.toBe(app.importId);
    expect(copy.props.miniApp!.html).toBe(app.html);
  } finally {
    clean();
  }
});
