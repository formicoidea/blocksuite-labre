import {
  createEmbedEdgelessBlockInteraction,
  toEdgelessEmbedBlock,
} from '@labre/affine-block-embed';
import { replaceCanvasBlock } from '@labre/affine-block-surface';
import { EmbedLinkedDocBlockSchema } from '@labre/affine-model';
import {
  EMBED_CARD_HEIGHT,
  EMBED_CARD_WIDTH,
} from '@labre/affine-shared/consts';
import { cloneReferenceInfoWithoutAliases } from '@labre/affine-shared/utils';
import { Bound } from '@labre/global/gfx';

import { EmbedLinkedDocBlockComponent } from './embed-linked-doc-block.js';

export class EmbedEdgelessLinkedDocBlockComponent extends toEdgelessEmbedBlock(
  EmbedLinkedDocBlockComponent
) {
  override convertToEmbed = () => {
    const { caption, origin, xywh } = this.model.props;

    const style = 'syncedDoc';
    const bound = Bound.deserialize(xywh);
    bound.w = EMBED_CARD_WIDTH[style];
    bound.h = EMBED_CARD_HEIGHT[style];

    const newId = replaceCanvasBlock(
      this.std,
      this.model,
      'affine:embed-synced-doc',
      {
        xywh: bound.serialize(),
        caption,
        origin,
        ...cloneReferenceInfoWithoutAliases(this.referenceInfo$.peek()),
      }
    );
    if (!newId) return;

    this.gfx.selection.set({
      editing: false,
      elements: [newId],
    });
  };

  // The canvas selects.
  protected override _handleClick = (event: MouseEvent): void =>
    this._openInMode(event);
}

export const EmbedLinkedDocInteraction = createEmbedEdgelessBlockInteraction(
  EmbedLinkedDocBlockSchema.model.flavour
);
