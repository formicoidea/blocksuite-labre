import { EdgelessClipboardConfig } from '@labre/affine-block-surface';
import { ReferenceInfoSchema } from '@labre/affine-model';
import { type BlockSnapshot } from '@labre/store';

export class EdgelessClipboardEmbedLinkedDocConfig extends EdgelessClipboardConfig {
  static override readonly key = 'affine:embed-linked-doc';

  override createBlock(linkedDocEmbed: BlockSnapshot): string | null {
    if (!this.surface) return null;

    const { xywh, style, caption, pageId, params, title, description, origin } =
      linkedDocEmbed.props;
    const referenceInfo = ReferenceInfoSchema.parse({
      pageId,
      params,
      title,
      description,
    });

    return this.crud.addBlock(
      'affine:embed-linked-doc',
      {
        xywh,
        style,
        caption,
        // Anything but a boolean reads as « unknown ».
        origin: typeof origin === 'boolean' ? origin : undefined,
        ...referenceInfo,
      },
      this.surface.model.id
    );
  }
}
