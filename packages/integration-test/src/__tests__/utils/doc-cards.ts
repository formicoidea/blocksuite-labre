import { AFFINE_TOOLBAR_WIDGET } from '@labre/affine/widgets/toolbar';
import { IS_MAC } from '@labre/global/env';
import type { BlockComponent } from '@labre/std';
import { BlockSelection } from '@labre/std';
import type { Store } from '@labre/store';
import { Text } from '@labre/store';
import { commands, userEvent } from 'vitest/browser';

import { wait } from './common.js';
import { getDocRootBlock } from './edgeless.js';

/** The page the cards of these specs show. */
export const CHILD = 'doc:child';

const MOD = IS_MAC ? 'Meta' : 'Control';

export const rootBlock = () =>
  window.editor.host!.view.getBlock(window.doc.root!.id) as BlockComponent;

export const settle = async (ms = 100) => {
  await wait(ms);
  await rootBlock().updateComplete;
};

export const press = async (keys: string) => {
  await userEvent.keyboard(keys);
  await settle();
};

export const pressMod = (key: string) => press(`{${MOD}>}${key}{/${MOD}}`);

/** Runs `gesture` with the real clipboard, and hands the permission back. */
export const withClipboard = async (gesture: () => Promise<void>) => {
  await commands.systemClipboard(true);
  try {
    await gesture();
  } finally {
    await commands.systemClipboard(false);
  }
};

export function addChildPage(title = 'Child page'): Store {
  const child = window.collection.createDoc(CHILD).getStore();
  child.load(() => {
    const root = child.addBlock('affine:page', { title: new Text(title) });
    child.addBlock('affine:surface', {}, root);
    const note = child.addBlock('affine:note', {}, root);
    child.addBlock(
      'affine:paragraph',
      { text: new Text('What it says') },
      note
    );
  });
  window.collection.meta.setDocMeta(CHILD, { title });
  return child;
}

/** Leaves the document for a new one, and answers the line it holds. */
export async function openAnotherPage(): Promise<string> {
  const other = window.collection.createDoc('doc:other').getStore();
  let line = '';
  other.load(() => {
    const root = other.addBlock('affine:page', { title: new Text('Other') });
    other.addBlock('affine:surface', {}, root);
    const note = other.addBlock('affine:note', {}, root);
    line = other.addBlock('affine:paragraph', { text: new Text('line') }, note);
  });
  other.resetHistory();
  window.editor.doc = other;
  window.doc = other;
  await settle(500);
  rootBlock().std.event.active = true;
  return line;
}

/** `[flavour, origin]` of every card of the child page, in document order. */
export const cards = (store: Store = window.doc) =>
  store
    .getModelsByFlavour(['affine:embed-linked-doc', 'affine:embed-synced-doc'])
    .map(({ flavour, props }) => [
      flavour.replace('affine:embed-', ''),
      (props as { origin?: boolean }).origin,
    ]);

export const selectBlocks = async (...ids: string[]) => {
  window.editor.host!.focus();
  const { selection } = window.editor.std;
  selection.set(
    ids.map(blockId => selection.create(BlockSelection, { blockId }))
  );
  await settle(200);
};

export const selectOnCanvas = async (...elements: string[]) => {
  const { gfx } = getDocRootBlock(window.doc, window.editor, 'edgeless');
  gfx.selection.set({ elements, editing: false });
  await settle(200);
};

/** Clicks an entry of the open toolbar, in its « More » menu or not. */
export const clickToolbar = async (id: string) => {
  const { toolbar } = rootBlock().widgetComponents[
    AFFINE_TOOLBAR_WIDGET
  ] as unknown as { toolbar?: HTMLElement };
  const entry = toolbar?.querySelector<HTMLElement>(
    `editor-menu-action[data-toolbar-action-id="${id}"]`
  );
  if (!entry) {
    const ids = Array.from(
      toolbar?.querySelectorAll('[data-toolbar-action-id]') ?? [],
      el => el.getAttribute('data-toolbar-action-id')
    );
    throw new Error(`no ${id} in the toolbar, which has ${ids.join(', ')}`);
  }
  entry
    .closest<HTMLElement & { show(force?: boolean): void }>(
      'editor-menu-button'
    )
    ?.show(true);
  await settle();
  entry.click();
  await settle(200);
};
