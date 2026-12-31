/**
 * The canvas note menu's image button answers again after a failed insertion
 * (#906).
 *
 * The button is disabled while the picture is picked and uploaded, and it was
 * enabled again only on success: a picture that could not be measured, or a
 * refused upload, left it disabled for as long as the menu stayed open.
 */
import { NoteViewExtension } from '@labre/affine-gfx-note/view';
import { pickAndAddImages } from '@labre/affine-block-image';
import type { BlockComponent } from '@labre/std';
import { signal } from '@preact/signals-core';
import type { LitElement } from 'lit';
import { afterEach, expect, test, vi } from 'vitest';

vi.mock('@labre/affine-block-image', async original => ({
  ...(await original<typeof import('@labre/affine-block-image')>()),
  pickAndAddImages: vi.fn(),
}));

new NoteViewExtension().effect();

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

type Button = HTMLElement & { disabled: boolean };

async function openMenu() {
  const gfx = {
    tool: { currentToolOption$: signal(null), setTool: vi.fn() },
    selection: { set: vi.fn() },
  };
  const menu = document.createElement(
    'edgeless-note-menu'
  ) as unknown as LitElement & { edgeless: BlockComponent };
  menu.edgeless = {
    std: {
      get: () => gfx,
      getOptional: () => null,
      provider: { getAll: () => new Map() },
      store: { readonly: false },
    },
  } as unknown as BlockComponent;
  document.body.append(menu);
  await menu.updateComplete;
  // The image button is the first one of the menu.
  const button = menu.shadowRoot!.querySelector<Button>(
    'edgeless-tool-icon-button'
  )!;
  return { menu, button, gfx };
}

test('an insertion that fails gives the image button back', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const failure = new Error('Failed to read image size');
  const picked = Promise.withResolvers<string[]>();
  vi.mocked(pickAndAddImages).mockReturnValue(picked.promise);
  const { menu, button, gfx } = await openMenu();

  button.click();
  await menu.updateComplete;
  expect(button.disabled).toBe(true);

  picked.reject(failure);
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  expect(logged).toHaveBeenCalledWith(failure);
  expect(gfx.selection.set).not.toHaveBeenCalled();
});

test('an insertion that succeeds selects the pictures', async () => {
  vi.mocked(pickAndAddImages).mockResolvedValue(['image']);
  const { button, gfx } = await openMenu();

  button.click();
  await vi.waitFor(() =>
    expect(gfx.selection.set).toHaveBeenCalledWith({ elements: ['image'] })
  );
  expect(button.disabled).toBe(false);
});
