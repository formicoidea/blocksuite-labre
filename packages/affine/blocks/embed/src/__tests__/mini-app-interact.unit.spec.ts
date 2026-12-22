/**
 * After a refusal the host keeps the same body. It needs to distinguish
 * another Interact click from a drag or resize ending (both clear inert).
 * The host alone can take the active body full screen, within the click.
 */
import type { MiniAppImport } from '@labre/affine-model';
import {
  type MiniAppConfig,
  MiniAppConfigExtension,
  MiniAppTool,
  TranslationProvider,
} from '@labre/affine-shared/services';
import { signal } from '@preact/signals-core';
import { render, type TemplateResult } from 'lit';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { EmbedEdgelessHtmlBlockComponent } from '../embed-html-block/embed-edgeless-html-block.js';
import { EmbedHtmlBlockComponent } from '../embed-html-block/embed-html-block.js';

class PageBlock extends EmbedHtmlBlockComponent {}
class CanvasBlock extends EmbedEdgelessHtmlBlockComponent {
  override toZIndex() {
    return '0';
  }
}

beforeAll(() => {
  customElements.define('test-mini-app-page', PageBlock);
  customElements.define('test-mini-app-canvas', CanvasBlock);
});

describe.each([
  ['page', PageBlock],
  ['canvas', CanvasBlock],
] as const)('mini app controls on %s', (_, Block) => {
  function mount(config: MiniAppConfig, french = false) {
    const block = new Block();
    const miniApp$ = signal<MiniAppImport>({
      version: 1,
      importId: 'original',
      title: 'Poll',
      fingerprint: 'a'.repeat(64),
      html: '',
      manifest: null,
      bindings: [],
    });
    const xywh = '[0,0,500,300]';
    Object.defineProperty(block, 'model', {
      value: {
        store: { id: 'doc' },
        props: { miniApp$ },
        xywh,
        xywh$: signal(xywh),
      },
    });
    Object.defineProperty(block, 'std', {
      value: {
        selection: { value: [] },
        getOptional(key: unknown) {
          if (key === MiniAppTool) return {};
          if (key === MiniAppConfigExtension.identifier) return config;
          if (key === TranslationProvider && french) {
            return {
              t: (id: string) =>
                id === 'com.labre.attachment.html.fullscreen'
                  ? 'Plein écran'
                  : undefined,
            };
          }
          return null;
        },
      },
    });

    const card = document.createElement('div');
    const update = () => render(block.renderBlock() as TemplateResult, card);
    update();
    const toggle = () => {
      card.querySelector('button')!.click();
      update();
    };
    return { block, card, update, toggle, miniApp$ };
  }

  test('without a fullscreen callback only Interact is rendered and signals explicit resumes', () => {
    const resume = vi.fn<(event: Event) => void>();
    const renderBody = vi.fn(() => {
      const body = document.createElement('article');
      body.addEventListener('labre:mini-app-interact', resume);
      return body;
    });
    const { block, card, update, toggle } = mount({ renderBody });
    expect(card.querySelectorAll('button')).toHaveLength(1);
    toggle();
    expect(card.querySelectorAll('button')).toHaveLength(1);
    const body = card.querySelector('article')!;
    expect(resume).not.toHaveBeenCalled();
    for (const gesture of [block.isDraggingOnHost$, block.isResizing$]) {
      gesture.value = true;
      update();
      expect(body.parentElement!.inert).toBe(true);
      gesture.value = false;
      update();
      expect(body.parentElement!.inert).toBe(false);
    }
    toggle();
    expect(resume).not.toHaveBeenCalled();
    toggle();
    expect(resume).toHaveBeenCalledOnce();
    expect(resume.mock.calls[0][0].target).toBe(body);
    expect(renderBody).toHaveBeenCalledTimes(2);
  });

  test('only an interactive body can be handed to the host, without granting the frame full screen', () => {
    const requestFullscreen =
      vi.fn<NonNullable<MiniAppConfig['requestFullscreen']>>();
    const { block, card, update, toggle, miniApp$ } = mount({
      requestFullscreen,
      renderBody() {
        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', 'allow-scripts');
        return frame;
      },
    });
    const header = card.querySelector('.affine-mini-app-header')!;
    expect(
      header.querySelector(':scope > svg path')?.getAttribute('fill')
    ).toBe('currentColor');
    const button = header.querySelector('button + button') as HTMLButtonElement;
    expect(button.title).toBe('Full screen');
    expect(button.getAttribute('aria-label')).toBe(button.title);
    const icon = button.querySelector('svg')!;
    expect(icon.getAttribute('width')).toBe('16px');
    expect(icon.getAttribute('height')).toBe('16px');
    const expectDisabled = () => {
      expect(button.disabled).toBe(true);
      button.click();
      expect(requestFullscreen).not.toHaveBeenCalled();
    };
    const preview = card.querySelector('iframe')!;
    expectDisabled();
    toggle();
    const body = card.querySelector('iframe')!;
    expect(body).not.toBe(preview);
    for (const gesture of [block.isDraggingOnHost$, block.isResizing$]) {
      gesture.value = true;
      update();
      expectDisabled();
      gesture.value = false;
      update();
      expect(button.disabled).toBe(false);
    }
    toggle();
    expectDisabled();
    toggle();
    const bubbled = vi.fn();
    for (const type of ['pointerdown', 'mousedown', 'dblclick', 'click']) {
      header.addEventListener(type, bubbled);
      if (type !== 'click')
        button.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    }
    button
      .querySelector('svg')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(bubbled).not.toHaveBeenCalled();
    expect(requestFullscreen).toHaveBeenCalledOnce();
    expect(requestFullscreen.mock.calls[0][0]).toBe(body);
    expect(requestFullscreen.mock.calls[0][1]).toBe(button);
    for (const frame of [preview, body]) {
      expect(frame.getAttribute('sandbox')).toBe('allow-scripts');
      expect(frame.hasAttribute('allowfullscreen')).toBe(false);
      expect(frame.hasAttribute('allow')).toBe(false);
    }

    // A remote replacement can invalidate the session before Lit repaints.
    miniApp$.value = { ...miniApp$.peek(), importId: 'replacement' };
    button.click();
    expect(requestFullscreen).toHaveBeenCalledOnce();
  });

  test('the accessible name and tooltip use the host translation', () => {
    const { card } = mount(
      {
        renderBody: () => document.createElement('article'),
        requestFullscreen: vi.fn(),
      },
      true
    );
    const button = card.querySelector('button + button')!;
    expect(button.getAttribute('aria-label')).toBe('Plein écran');
    expect(button.getAttribute('title')).toBe('Plein écran');
  });
});
