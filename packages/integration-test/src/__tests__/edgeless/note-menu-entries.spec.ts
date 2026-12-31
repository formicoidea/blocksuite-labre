import {
  type NoteMenuEntry,
  NoteMenuEntryExtension,
} from '@labre/affine/gfx/note';
import { PanTool } from '@labre/affine/gfx/pointer';
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { TranslationExtension } from '@labre/affine/shared/services';
import { DefaultTool } from '@labre/affine-block-surface';

import { html } from 'lit';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { deepQueryAll } from '../utils/deep-query.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **The host's own entries in the canvas note menu.**
 *
 * The app lets a reader place an existing dashboard or mini app from there.
 * The choice is asynchronous: what this pins is that an editor without the seam
 * keeps its menu, that a placement is one undo step, and that a choice coming
 * back on a page locked in the meantime writes nothing.
 */

type Button = HTMLElement & { tooltip: unknown };

describe('note menu entries', () => {
  let edgeless!: EdgelessRootBlockComponent;
  let cleanup: (() => void) | undefined;

  async function openMenu(entries: Record<string, Partial<NoteMenuEntry>>) {
    cleanup = await setupEditor('edgeless', [
      TranslationExtension({
        t: key => (key === 'host.dashboard' ? 'Tableau de bord' : undefined),
        language: 'fr',
      }),
      ...Object.entries(entries).map(([id, entry]) =>
        NoteMenuEntryExtension(id, {
          wording: [`host.${id}`, id],
          icon: html`<svg></svg>`,
          action: async () => undefined,
          ...entry,
        })
      ),
    ]);
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    await wait(100);
    edgeless.gfx.viewport.setViewport(1, [300, 200]);
    doc.resetHistory();
    deepQueryAll(document.body, '.note-root')[0]!.click();
    await wait(50);
  }

  const buttons = () => {
    const menu = deepQueryAll(document.body, 'edgeless-note-menu')[0]!;
    return [
      ...menu.shadowRoot!.querySelectorAll<Button>('edgeless-tool-icon-button'),
    ];
  };
  const added = () => buttons().filter(button => button.dataset.entryId);
  const addShape = () =>
    edgeless.gfx.surface!.addElement({
      type: 'shape',
      xywh: '[0,0,100,100]',
    });
  const shapes = () => edgeless.gfx.surface!.elementModels.length;

  afterEach(() => {
    cleanup?.();
    vi.restoreAllMocks();
  });

  test('without a provider the menu is the library’s own', async () => {
    await openMenu({});
    expect(added()).toEqual([]);
    const count = buttons().length;
    cleanup?.();

    await openMenu({ dashboard: {} });
    expect(buttons().length).toBe(count + 1);
  });

  test('entries are translated, and shown when available', async () => {
    await openMenu({
      dashboard: {},
      hidden: { when: () => false },
      miniApp: { when: std => !std.store.readonly },
    });
    expect(
      added().map(button => [button.dataset.entryId, button.tooltip])
    ).toEqual([
      ['dashboard', 'Tableau de bord'],
      ['miniApp', 'miniApp'],
    ]);
  });

  test('a choice is placed in one undo step', async () => {
    const action = vi.fn<NoteMenuEntry['action']>(async () => () => {
      addShape();
      addShape();
    });
    await openMenu({ dashboard: { action } });
    // A gesture right before, within the capture window.
    addShape();
    added()[0]!.click();
    await vi.waitFor(() => expect(shapes()).toBe(3));

    const [{ std, gfx, point }] = action.mock.calls[0]!;
    expect(std).toBe(edgeless.std);
    expect(gfx).toBe(edgeless.gfx);
    expect(point).toEqual([300, 200]);
    expect(gfx.tool.currentTool$.peek()).toBeInstanceOf(DefaultTool);

    doc.undo();
    expect(shapes()).toBe(1);
  });

  test('giving up writes nothing', async () => {
    await openMenu({ dashboard: {} });
    added()[0]!.click();
    await wait(50);
    expect(doc.canUndo).toBe(false);
  });

  test.each<[string, () => unknown]>([
    ['locked', () => (doc.readonly = true)],
    [
      'locked then unlocked',
      () => {
        doc.readonly = true;
        doc.readonly = false;
      },
    ],
    ['whose editor was closed', () => window.editor.remove()],
  ])('a choice made on a page %s meanwhile is dropped', async (_, leave) => {
    const logged = vi.spyOn(console, 'error');
    const picked = Promise.withResolvers<() => void>();
    await openMenu({ dashboard: { action: () => picked.promise } });
    const { store } = edgeless;
    added()[0]!.click();
    const write = vi.fn();
    leave();
    picked.resolve(write);
    await wait(50);

    expect(write).not.toHaveBeenCalled();
    expect(store.canUndo).toBe(false);
    expect(logged).not.toHaveBeenCalled();
    store.readonly = false;
  });

  test('a second click while choosing asks nothing more', async () => {
    const picked = Promise.withResolvers<undefined>();
    const action = vi.fn(() => picked.promise);
    await openMenu({ dashboard: { action }, miniApp: { action } });
    const [dashboard, miniApp] = added();
    dashboard!.click();
    dashboard!.click();
    expect(action).toHaveBeenCalledTimes(1);
    // Another entry is another choice, and a menu opened again the same one.
    miniApp!.click();
    expect(action).toHaveBeenCalledTimes(2);

    picked.resolve(undefined);
    await wait(50);
    added()[0]!.click();
    expect(action, 'asked again once given up').toHaveBeenCalledTimes(3);
  });

  test('the tool chosen since, and what the host selects, stay', async () => {
    const picked = [
      Promise.withResolvers<() => void>(),
      Promise.withResolvers<() => void>(),
    ];
    const write = () => {
      edgeless.gfx.selection.set({ elements: [addShape()], editing: false });
    };
    let asked = 0;
    await openMenu({
      dashboard: { action: () => picked[asked++]!.promise },
    });
    const { selection, tool } = edgeless.gfx;
    const button = added()[0]!;

    button.click();
    picked[0]!.resolve(write);
    await vi.waitFor(() => expect(shapes()).toBe(1));
    expect(tool.currentToolName$.peek()).toBe('default');
    expect(selection.selectedIds).toHaveLength(1);

    button.click();
    tool.setTool(PanTool, { panning: false });
    picked[1]!.resolve(write);
    await vi.waitFor(() => expect(shapes()).toBe(2));
    expect(tool.currentToolName$.peek()).toBe('pan');
  });

  test('entries follow the media, before the text', async () => {
    await openMenu({ dashboard: {}, miniApp: {} });
    const groups = [
      ...deepQueryAll(
        document.body,
        'edgeless-note-menu'
      )[0]!.shadowRoot!.querySelector('.menu-content')!.children,
    ].map(group =>
      [...group.querySelectorAll<Button>('edgeless-tool-icon-button')].map(
        button => button.dataset.entryId ?? ''
      )
    );
    const [media, divider, text] = groups;
    // Image, link and file come first.
    expect(media).toEqual(['', '', '', 'dashboard', 'miniApp']);
    expect(divider).toEqual([]);
    expect(new Set(text)).toEqual(new Set(['']));
  });
});
