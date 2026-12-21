/**
 * After a refusal the host keeps the same body. It needs to distinguish
 * another Interact click from a drag or resize ending (both clear inert).
 */
import type { MiniAppImport } from '@labre/affine-model';
import {
  MiniAppConfigExtension,
  MiniAppTool,
} from '@labre/affine-shared/services';
import { signal } from '@preact/signals-core';
import { render, type TemplateResult } from 'lit';
import { beforeAll, expect, test, vi } from 'vitest';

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

test.each([
  ['page', PageBlock],
  ['canvas', CanvasBlock],
] as const)(
  '%s signals only explicit resumes on the mounted body',
  (_, Block) => {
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
    const resume = vi.fn<(event: Event) => void>();
    const renderBody = vi.fn(() => {
      const body = document.createElement('article');
      body.addEventListener('labre:mini-app-interact', resume);
      return body;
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
          if (key === MiniAppConfigExtension.identifier) return { renderBody };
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
    toggle();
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
  }
);
