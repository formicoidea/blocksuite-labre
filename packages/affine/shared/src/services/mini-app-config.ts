import type { MiniAppImport } from '@labre/affine-model';
import { createIdentifier } from '@labre/global/di';
import { type BlockStdScope, ConfigExtensionFactory } from '@labre/std';
import { computed, signal, untracked } from '@preact/signals-core';

import type { ChromeWording } from './translation-service/chrome.js';

/** Stored source coordinates. An absent sourceId means the implicit source.
 * The host resolves these coordinates before accepting any bindings. */
export interface MiniAppViewContext {
  blockId: string;
  viewId: string;
  databaseId?: string;
  sourceId?: string;
}

/** A host can offer a personal action in a database view's menu. Dispatch
 * `labre:mini-app-withdraw-changed` on this element when availability changes.
 * The host owns the action and all reader feedback. */
export type MiniAppBody = HTMLElement & {
  withdraw?: () => void | Promise<void>;
};

export interface MiniAppConfig {
  /** Opt into database views only when the host understands their source. */
  views?: boolean;

  /** Return an isolated preview, or null for the inert card. Never run scripts
   * unless scripts is true. Dispose the frame and bridge on disconnection.
   * Omit the extension on public surfaces (ADR 0048).
   *
   * Isolation is the host's: the HTML is foreign. An iframe with
   * `sandbox="allow-scripts"` alone, never `allow-same-origin`, no popups, no
   * navigation of the parent, no delegated full screen. Check `event.source`
   * and the origin `'null'` of its messages, hand it one `MessagePort`, and
   * bound the size of the HTML: the library sets no limit.
   *
   * The first Interact click requests a new body with scripts enabled.
   * Only subsequent Interact clicks dispatch `labre:mini-app-interact` on
   * that same body before it becomes interactive again. Dragging and
   * resizing can also change inert, but never dispatch this event. */
  renderBody(request: {
    miniApp: MiniAppImport;
    docId: string;
    blockId: string;
    scripts: boolean;
    view?: MiniAppViewContext;
  }): MiniAppBody | null;

  /** Show the full screen button and handle its click synchronously.
   * The host owns entry, exit and focus restoration. Keep the frame isolated. */
  requestFullscreen?(body: HTMLElement, trigger: HTMLButtonElement): void;

  /** The host supplies a new identity and checks its limits before insertion. */
  pick?(request: {
    docId: string;
    view?: MiniAppViewContext;
  }): Promise<MiniAppImport | null | undefined>;
}

export const MiniAppConfigExtension =
  ConfigExtensionFactory<MiniAppConfig>('affine:mini-app');

/** One host element per preview or running session, shared by both surfaces.
 * A resume must reach the running element without rebuilding the frame. */
export function createMiniAppSession(
  config: MiniAppConfig,
  request: Omit<Parameters<MiniAppConfig['renderBody']>[0], 'scripts'>,
  blocked?: () => boolean
) {
  const started = signal(false);
  const interactive = signal(false);
  const body = computed(() => {
    const scripts = started.value;
    try {
      // Untracked: a signal the host reads here would ask for a new body when
      // it changes, and lose what the reader does in a running one.
      return untracked(() =>
        config.renderBody({ ...structuredClone(request), scripts })
      );
    } catch {
      return null;
    }
  });
  const inert = computed(() => !interactive.value || !!blocked?.());
  const toggle = () => {
    const active = interactive.peek();
    if (!active && started.peek()) {
      body.peek()?.dispatchEvent(new Event('labre:mini-app-interact'));
    }
    started.value = true;
    interactive.value = !active;
  };
  return { body, started, interactive, inert, config, toggle };
}

// The gated embed extension contributes this action to the note menu.
export const MiniAppTool = createIdentifier<{
  wording: ChromeWording;
  insertOnCanvas(std: BlockStdScope): Promise<string | undefined>;
}>('MiniAppTool');
