import type { MiniAppImport } from '@labre/affine-model';
import { createIdentifier } from '@labre/global/di';
import { type BlockStdScope, ConfigExtensionFactory } from '@labre/std';

import type { ChromeWording } from './translation-service/chrome.js';

export interface MiniAppConfig {
  /** Return an isolated preview, or null for the inert card. Never run scripts
   * unless scripts is true. Dispose the frame and bridge on disconnection.
   * Omit the extension on public surfaces (ADR 0048). */
  renderBody(request: {
    miniApp: MiniAppImport;
    docId: string;
    blockId: string;
    scripts: boolean;
  }): HTMLElement | null;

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
