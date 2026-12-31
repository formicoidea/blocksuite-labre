import { EdgelessClipboardConfig } from '@labre/affine-block-surface';
import { ReferenceInfoSchema } from '@labre/affine-model';
import { type BlockSnapshot } from '@labre/store';

export class EdgelessClipboardEmbedSyncedDocConfig extends EdgelessClipboardConfig {
  static override readonly key = 'affine:embed-synced-doc';

  override createBlock(syncedDocEmbed: BlockSnapshot): string | null {
    if (!this.surface) return null;

    const { xywh, style, caption, scale, pageId, params, origin } =
      syncedDocEmbed.props;
    const referenceInfo = ReferenceInfoSchema.parse({ pageId, params });

    return this.crud.addBlock(
      'affine:embed-synced-doc',
      {
        xywh,
        style,
        caption,
        scale,
        // Anything but a boolean reads as « unknown ».
        origin: typeof origin === 'boolean' ? origin : undefined,
        ...referenceInfo,
      },
      this.surface.model.id
    );
  }
}
