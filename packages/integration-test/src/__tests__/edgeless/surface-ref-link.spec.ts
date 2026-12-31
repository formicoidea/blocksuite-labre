/**
 * A frame shown in a page opens the page a Wardley component links to,
 * without entering the canvas (Dashboard V3, P7, PRD I2).
 *
 * Before, the preview was a picture under an event mask: a component linked
 * to a page (`linkedDocId`, set on its group by « Link ») opened it only from
 * the canvas, through the hover arrow. Held here: the preview offers a button
 * over the linked component, named after its label; a click hands the page id
 * to the host's `docLinkClicked` and nothing else happens (no block selected,
 * the framing unchanged, the editor still in page mode); unlinking removes the
 * button; an element hidden for everyone offers none.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import type { SurfaceRefBlockComponent } from '@labre/affine/blocks/surface-ref';
import {
  type DocLinkClickedEvent,
  RefNodeSlotsProvider,
} from '@labre/affine/inlines/reference';
import { OpenDocExtension } from '@labre/affine/shared/services';
import type { SurfaceBlockModel } from '@labre/affine/blocks/surface';
import { BlockSelection } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { addNote, getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

const TARGET_PAGE = 'p7-target-page';

describe.each([
  ['a host that lists its modes', true],
  ['a host that lists none', false],
])(
  'for %s, a frame preview opens the page a component links to',
  (_name, declared) => {
    let surfaceRefId = '';
    let groupId = '';
    let surface: SurfaceBlockModel;

    beforeEach(async () => {
      const cleanup = await setupEditor(
        'edgeless',
        declared
          ? [OpenDocExtension({ items: [{ type: 'open-in-new-tab' }] })]
          : []
      );
      const edgelessRoot: EdgelessRootBlockComponent = getDocRootBlock(
        doc,
        editor,
        'edgeless'
      );
      const service = edgelessRoot.service;
      surface = service.surface;

      const noteId = addNote(doc, { index: service.generateIndex() });
      const node = surface.addElement({
        type: 'wardleyNode',
        kind: 'component',
        role: 'wardley:component',
        xywh: '[200,200,60,60]',
      });
      const label = surface.addElement({
        type: 'text',
        text: 'Payments',
        role: 'wardley:label',
        xywh: '[270,210,120,26]',
      });
      groupId = surface.addElement({
        type: 'group',
        children: { [node]: true, [label]: true },
      });
      surface.updateElement(groupId, { linkedDocId: TARGET_PAGE });
      surface.addElement({
        type: 'shape',
        shapeType: 'rect',
        xywh: '[500,200,60,60]',
        linkedDocId: 'p7-hidden-page',
        hiddenForEveryone: true,
      });
      surface.addElement({
        type: 'shape',
        shapeType: 'rect',
        xywh: '[600,200,60,60]',
      });
      await wait(0);
      const frameId = service.crud.addBlock(
        'affine:frame',
        { xywh: '[0,0,800,400]', index: service.generateIndex() },
        surface.id
      );
      surfaceRefId = doc.addBlock(
        'affine:surface-ref',
        { reference: frameId, refFlavour: 'affine:frame' },
        noteId
      );

      editor.mode = 'page';
      await wait();

      return cleanup;
    });

    const surfaceRef = () =>
      document.querySelector(
        `affine-surface-ref[data-block-id="${surfaceRefId}"]`
      ) as SurfaceRefBlockComponent;

    const linkButtons = () =>
      Array.from(
        surfaceRef().querySelectorAll<HTMLButtonElement>('.ref-link-target')
      );

    test('offers the linked component alone, named after its label', () => {
      const buttons = linkButtons();
      expect(buttons.map(b => b.dataset.elementId)).toEqual([groupId]);
      expect(buttons[0]?.getAttribute('aria-label')).toContain('Payments');
    });

    test('a click opens the page through the host, and nothing else moves', async () => {
      const opened: DocLinkClickedEvent[] = [];
      const sub = editor.std
        .get(RefNodeSlotsProvider)
        .docLinkClicked.subscribe(e => opened.push(e));
      const viewport = surfaceRef().previewEditor!.std.get(
        GfxControllerIdentifier
      ).viewport;
      const framing = viewport.viewportBounds.serialize();
      try {
        linkButtons()[0]?.click();
        await wait();

        expect(opened.map(e => e.pageId)).toEqual([TARGET_PAGE]);
        expect(
          editor.std.selection
            .filter(BlockSelection)
            .some(s => s.blockId === surfaceRefId)
        ).toBe(false);
        expect(viewport.viewportBounds.serialize()).toBe(framing);
        expect(editor.mode).toBe('page');
      } finally {
        sub.unsubscribe();
      }
    });

    test('a click that asks for a new tab names the page under it', async () => {
      const opened: DocLinkClickedEvent[] = [];
      const sub = editor.std
        .get(RefNodeSlotsProvider)
        .docLinkClicked.subscribe(e => opened.push(e));
      try {
        const init = { bubbles: true, cancelable: true, ctrlKey: true };
        linkButtons()[0]!.dispatchEvent(new MouseEvent('click', init));
        surfaceRef()
          .querySelector('.ref-viewport-event-mask')!
          .dispatchEvent(new MouseEvent('click', init));
        expect(opened.map(e => [e.pageId, e.openMode])).toEqual(
          declared
            ? [
                [TARGET_PAGE, 'open-in-new-tab'],
                [doc.id, 'open-in-new-tab'],
              ]
            : [[TARGET_PAGE, undefined]]
        );
      } finally {
        sub.unsubscribe();
      }
    });

    test('lets Escape close the host preview while keeping editing keys local', () => {
      const target = linkButtons()[0]!;
      const keys: string[] = [];
      const record = (event: KeyboardEvent) => {
        if (event.target === target) keys.push(event.key);
      };
      window.addEventListener('keydown', record);
      try {
        target.focus();
        for (const key of ['Enter', 'Backspace', 'Escape']) {
          target.dispatchEvent(
            new KeyboardEvent('keydown', { key, bubbles: true, composed: true })
          );
        }
        expect(keys).toEqual(['Escape']);
        expect(editor.mode).toBe('page');
      } finally {
        window.removeEventListener('keydown', record);
      }
    });

    test('unlinking the component takes its button away', async () => {
      surface.updateElement(groupId, { linkedDocId: undefined });
      await wait();
      expect(linkButtons()).toEqual([]);
    });
  }
);
