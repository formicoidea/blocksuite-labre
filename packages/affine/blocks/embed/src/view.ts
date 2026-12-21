import {
  type ViewExtensionContext,
  ViewExtensionProvider,
} from '@labre/affine-ext-loader';

import { effects, htmlEffects } from './effects.js';
import { EdgelessClipboardMiniAppConfig } from './embed-html-block/edgeless-clipboard-config.js';
import { miniAppTools } from './embed-html-block/insert.js';
import {
  EdgelessClipboardEmbedFigmaConfig,
  EmbedFigmaViewExtensions,
} from './embed-figma-block';
import { EmbedFigmaBlockInteraction } from './embed-figma-block/embed-edgeless-figma-block';
import {
  EdgelessClipboardEmbedGithubConfig,
  EmbedGithubViewExtensions,
} from './embed-github-block';
import { EmbedGithubBlockInteraction } from './embed-github-block/embed-edgeless-github-block';
import { EmbedHtmlViewExtensions } from './embed-html-block';
import {
  EdgelessClipboardEmbedIframeConfig,
  EmbedIframeViewExtensions,
} from './embed-iframe-block';
import { EmbedIframeInteraction } from './embed-iframe-block/embed-edgeless-iframe-block';
import {
  EdgelessClipboardEmbedLoomConfig,
  EmbedLoomViewExtensions,
} from './embed-loom-block';
import { EmbedLoomBlockInteraction } from './embed-loom-block/embed-edgeless-loom-bock';
import {
  EdgelessClipboardEmbedYoutubeConfig,
  EmbedYoutubeViewExtensions,
} from './embed-youtube-block';
import { EmbedYoutubeBlockInteraction } from './embed-youtube-block/embed-edgeless-youtube-block';

export class EmbedViewExtension extends ViewExtensionProvider {
  override name = 'affine-embed-block';

  override effect(): void {
    super.effect();
    effects();
  }

  override setup(context: ViewExtensionContext) {
    super.setup(context);
    context.register(EmbedFigmaViewExtensions);
    context.register(EmbedGithubViewExtensions);
    context.register(EmbedLoomViewExtensions);
    context.register(EmbedYoutubeViewExtensions);
    // Hosts can also mount this provider directly, outside the assembly.
    new EmbedHtmlRenderViewExtension().setup(context);
    context.register(miniAppTools);
    context.register(EmbedIframeViewExtensions);
    const isEdgeless = this.isEdgeless(context.scope);
    if (isEdgeless) {
      context.register([
        EdgelessClipboardEmbedFigmaConfig,
        EdgelessClipboardEmbedGithubConfig,
        EdgelessClipboardEmbedLoomConfig,
        EdgelessClipboardEmbedYoutubeConfig,
        EdgelessClipboardEmbedIframeConfig,
        EmbedFigmaBlockInteraction,
        EmbedGithubBlockInteraction,
        EmbedLoomBlockInteraction,
        EmbedYoutubeBlockInteraction,
        EmbedIframeInteraction,
      ]);
    }
  }
}

/** A stored card and its copies survive even with the embed tool off. */
export class EmbedHtmlRenderViewExtension extends ViewExtensionProvider {
  override name = 'affine-embed-html-render';
  override effect() {
    super.effect();
    htmlEffects();
  }
  override setup(context: ViewExtensionContext) {
    super.setup(context);
    context.register(EmbedHtmlViewExtensions);
    if (this.isEdgeless(context.scope))
      context.register(EdgelessClipboardMiniAppConfig);
  }
}
