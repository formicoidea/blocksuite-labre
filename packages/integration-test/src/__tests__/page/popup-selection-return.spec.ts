/**
 * A popup that takes the focus gives it back when the keyboard closes it
 * (issue #922, same fault as `equation-editor-selection.spec.ts`).
 *
 * Its input leaves the page with the focus in it, so the focus fell on
 * `<body>` and the next keystroke was lost:
 * - Escape in the link popup and in the code language list, and there Enter on
 *   the language the block already has;
 * - an iframe URL confirmed, and Escape there, which closed nothing;
 * - an embed card modal confirmed or closed with Escape.
 * The two inputs that sit outside the host also left the editor's keys off,
 * so selecting the block again was not enough by itself.
 *
 * The selection given back is the one held before the popup opened: a link
 * edited from its hover toolbar was not selected, so Escape must not select it,
 * or the next key replaces the whole link.
 *
 * Real mouse and keyboard: the focus moves are the browser's own.
 */
import { toggleEmbedCardCreateModal } from '@labre/affine/components/embed-card-modal';
import { toggleLink } from '@labre/affine/inlines/link';
import { EmbedIframeService } from '@labre/affine/shared/services';
import { BlockSelection, TextSelection } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import { Text } from '@labre/store';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, onTestFinished, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

const SETTLE_MS = 250;
const VIEW_X = 400;
const VIEW_Y = 200;
const URL = 'https://example.com/';

type Mode = 'edgeless' | 'page';

const press = async (keys: string) => {
  await userEvent.keyboard(keys);
  await wait(SETTLE_MS);
};

/** The focused element, through the shadow root a portal mounts in. */
const focused = (root: Document | ShadowRoot = document): Element | null => {
  const inner = root.activeElement?.shadowRoot;
  return inner?.activeElement ? focused(inner) : root.activeElement;
};

/** The popup's input, once it holds the focus. */
const popupInput = () =>
  vi.waitFor(() => {
    const input = focused();
    expect(input?.tagName).toBe('INPUT');
    return input!;
  });

/** Escape as an input method sends it to drop its own candidate. */
async function expectOpenAfterComposedEscape(input: Element) {
  input.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      isComposing: true,
      bubbles: true,
      composed: true,
    })
  );
  await wait(SETTLE_MS);
  expect(input.isConnected).toBe(true);
}

const closed = (input: Element) =>
  vi.waitFor(() => expect(input.isConnected).toBe(false));

const richText = (id: string) =>
  document.querySelector(`[data-block-id="${id}"] rich-text`)!;

const textOf = (id: string) => doc.getBlock(id)?.model.text?.toString();

const flavours = (noteId: string) =>
  doc.getBlock(noteId)!.model.children.map(({ flavour }) => flavour);

const selectedFlavours = () =>
  editor
    .host!.selection.filter(BlockSelection)
    .map(({ blockId }) => doc.getBlock(blockId)?.model.flavour);

/** A note being edited, with one block of `flavour` between two paragraphs. */
async function mount(mode: Mode, flavour: string, props: object) {
  onTestFinished(await setupEditor(mode));
  const noteId = doc.addBlock(
    'affine:note',
    { xywh: '[0,0,800,400]' },
    doc.root
  );
  const paragraph = (text: string) =>
    doc.addBlock('affine:paragraph', { text: new Text(text) }, noteId);
  const aboveId = paragraph('above');
  const id = doc.addBlock(flavour as never, props, noteId);
  paragraph('below');
  await wait(SETTLE_MS);
  if (mode === 'edgeless') {
    const gfx = editor.host!.std.get(GfxControllerIdentifier);
    gfx.viewport.setViewport(1, [VIEW_X, VIEW_Y]);
    gfx.selection.set({ elements: [noteId], editing: true });
    await wait(SETTLE_MS);
  }
  return { noteId, id, aboveId };
}

/** Enter on a selected block opens a paragraph under it, and typing goes there. */
async function expectSelectedAndLive(noteId: string, flavour: string) {
  expect.soft(selectedFlavours()).toEqual([flavour]);
  await press('{Enter}');
  await press('next');
  const { children } = doc.getBlock(noteId)!.model;
  const at = children.findIndex(child => child.flavour === flavour);
  expect(children[at + 1]?.text?.toString()).toBe('next');
}

describe.each(['page', 'edgeless'] as const)('popup closed, %s', mode => {
  test('Escape in the link popup selects the text again', async () => {
    const { id } = await mount(mode, 'affine:paragraph', {
      text: new Text('target'),
    });
    // On the word itself: the line is wider, and its middle holds no text.
    await userEvent.dblClick(richText(id).querySelector('v-text')!);
    await wait(SETTLE_MS);
    editor.host!.std.command.exec(toggleLink);
    const input = await popupInput();
    await press('{Escape}');
    await closed(input);
    await press('Z');
    expect(textOf(id)).toBe('Z');
  });

  test('Escape in the popup of a hovered link gives the caret back where it was', async () => {
    const text = new Text('');
    const { id, aboveId } = await mount(mode, 'affine:paragraph', { text });
    text.insert('target', 0, { link: URL } as never);
    await wait(SETTLE_MS);
    await userEvent.click(richText(aboveId).querySelector('v-text')!);
    await press('{End}');
    await userEvent.hover(document.querySelector('affine-link')!);
    await page.getByLabelText('Edit', { exact: true }).click();
    const input = await popupInput();
    await press('{Escape}');
    await closed(input);
    await press('Z');
    expect.soft(textOf(id)).toBe('target');
    expect(textOf(aboveId)).toBe('aboveZ');
  });

  const openLanguages = async () => {
    const { id } = await mount(mode, 'affine:code', {
      text: new Text('code'),
      language: 'rust',
    });
    await userEvent.click(richText(id));
    await userEvent.hover(richText(id));
    await wait(SETTLE_MS);
    await page.getByTestId('lang-button').first().click();
    return { id, input: await popupInput() };
  };

  test.each([
    { how: 'Escape', keys: '{Escape}', language: 'rust' },
    { how: 'the language it has', keys: 'rust{Enter}', language: 'rust' },
    { how: 'another language', keys: 'python{Enter}', language: 'python' },
  ])(
    'the code language list closed with $how gives the caret back to the code',
    async ({ keys, language }) => {
      const { id, input } = await openLanguages();
      await press(keys);
      await closed(input);
      expect(doc.getBlock(id)?.model.props).toMatchObject({ language });
      await press('Z');
      expect(textOf(id)).toContain('Z');
    }
  );

  test('Escape during a composition leaves the code language list open', async () => {
    const { input } = await openLanguages();
    await expectOpenAfterComposedEscape(input);
  });

  const IFRAME = 'affine:embed-iframe';

  const openIframePopup = async () => {
    const { noteId, id } = await mount(mode, IFRAME, {});
    const block = editor.host!.view.getBlock(id) as unknown as {
      toggleLinkInputPopup: () => void;
    };
    block.toggleLinkInputPopup();
    return { noteId, input: await popupInput() };
  };

  test.each([
    { canEmbed: true, flavour: IFRAME },
    { canEmbed: false, flavour: 'affine:bookmark' },
  ])(
    'an iframe URL confirmed selects the $flavour block',
    async ({ canEmbed, flavour }) => {
      const { noteId, input } = await openIframePopup();
      const service = editor.host!.std.get(EmbedIframeService);
      vi.spyOn(service, 'canEmbed').mockReturnValue(canEmbed);
      vi.spyOn(service, 'getEmbedIframeData').mockResolvedValue(null);
      await press(URL);
      await press('{Enter}');
      await closed(input);
      await expectSelectedAndLive(noteId, flavour);
    }
  );

  test('Escape closes the iframe URL popup and selects its block', async () => {
    const { noteId, input } = await openIframePopup();
    await press('{Escape}');
    await closed(input);
    await expectSelectedAndLive(noteId, IFRAME);
  });

  test('Escape during a composition leaves the iframe URL popup open', async () => {
    const { input } = await openIframePopup();
    await expectOpenAfterComposedEscape(input);
  });

  const openModal = async () => {
    const { noteId, id } = await mount(mode, 'affine:paragraph', {
      text: new Text('target'),
    });
    await userEvent.click(richText(id));
    await wait(SETTLE_MS);
    void toggleEmbedCardCreateModal(
      editor.host!,
      'title',
      'description',
      { mode: 'page', parentModel: doc.getBlock(noteId)!.model },
      () => {}
    );
    return { noteId, id, input: await popupInput() };
  };

  test('an embed card confirmed is selected', async () => {
    const { noteId, input } = await openModal();
    await press(URL);
    await press('{Enter}');
    await closed(input);
    expect(flavours(noteId)).toContain('affine:bookmark');
    await expectSelectedAndLive(noteId, 'affine:bookmark');
  });

  test('Escape in the embed card modal gives the caret back', async () => {
    const { id, input } = await openModal();
    await press('{Escape}');
    await closed(input);
    await press('Z');
    expect(textOf(id)).toContain('Z');
  });

  test('Escape during a composition leaves the embed card modal open', async () => {
    const { input } = await openModal();
    await expectOpenAfterComposedEscape(input);
    input.closest('embed-card-create-modal')!.remove();
  });

  test('Escape in the embed card modal leaves a closed document alone', async () => {
    const { input } = await openModal();
    const { selection } = editor.host!;
    doc.dispose();
    await press('{Escape}');
    await closed(input);
    expect(selection.find(TextSelection)).toBeUndefined();
  });
});
