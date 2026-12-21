import { BlockModel } from '@labre/store';

import type { EmbedCardStyle } from '../../../utils/index.js';
import { defineEmbedModel } from '../../../utils/index.js';
import type { MiniAppImport } from './mini-app.js';

export const EmbedHtmlStyles = ['html'] as const satisfies EmbedCardStyle[];

export type EmbedHtmlBlockProps = {
  style: (typeof EmbedHtmlStyles)[number];
  caption: string | null;
  html?: string;
  design?: string;
  miniApp?: MiniAppImport;
};

export class EmbedHtmlModel extends defineEmbedModel<EmbedHtmlBlockProps>(
  BlockModel
) {}
