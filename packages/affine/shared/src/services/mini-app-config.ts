import type { MiniAppImport } from '@labre/affine-model';
import { createIdentifier } from '@labre/global/di';
import { type BlockStdScope, ConfigExtensionFactory } from '@labre/std';

import type { ChromeWording } from './translation-service/chrome.js';

export interface MiniAppConfig {
  /** Return an isolated preview, or null for the inert card. Never run scripts
   * unless scripts is true. Dispose the frame and bridge on disconnection.
   * Omit the extension on public surfaces (ADR 0048).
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
  }): HTMLElement | null;

  /** Show the full screen button and handle its click synchronously.
   * The host owns entry, exit and focus restoration. Keep the frame isolated. */
  requestFullscreen?(body: HTMLElement, trigger: HTMLButtonElement): void;

  /** The host supplies a new identity and checks its limits before insertion. */
  pick?(request: { docId: string }): Promise<MiniAppImport | null | undefined>;
}

export const MiniAppConfigExtension =
  ConfigExtensionFactory<MiniAppConfig>('affine:mini-app');

// The gated embed extension contributes this action to the note menu.
export const MiniAppTool = createIdentifier<{
  wording: ChromeWording;
  insertOnCanvas(std: BlockStdScope): Promise<string | undefined>;
}>('MiniAppTool');
