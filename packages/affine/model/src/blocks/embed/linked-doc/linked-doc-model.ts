import { BlockModel } from '@labre/store';

import type { ReferenceInfo } from '../../../consts/doc.js';
import type { EmbedCardStyle } from '../../../utils/index.js';
import { defineEmbedModel } from '../../../utils/index.js';

export const EmbedLinkedDocStyles = [
  'vertical',
  'horizontal',
  'list',
  'cube',
  'horizontalThin',
  'citation',
] as const satisfies EmbedCardStyle[];

export type EmbedLinkedDocBlockProps = {
  style: (typeof EmbedLinkedDocStyles)[number];
  caption: string | null;
  footnoteIdentifier: string | null;
  /**
   * Where the card comes from (ADR 0071): `true`, written with the page it
   * shows; `false`, a link made to a page that already existed; absent, a
   * card older than the field. At most one `true` per page in a document.
   */
  origin?: boolean;
} & ReferenceInfo;

export class EmbedLinkedDocModel extends defineEmbedModel<EmbedLinkedDocBlockProps>(
  BlockModel
) {}
