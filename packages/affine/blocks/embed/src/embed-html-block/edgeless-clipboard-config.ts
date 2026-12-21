import { EdgelessClipboardConfig } from '@labre/affine-block-surface';
import { copyMiniApp } from '@labre/affine-model';
import type { BlockSnapshot } from '@labre/store';

export class EdgelessClipboardMiniAppConfig extends EdgelessClipboardConfig {
  static override readonly key = 'affine:embed-html';

  override createBlock({ props }: BlockSnapshot) {
    const { miniApp, xywh, rotate, caption, layer, html, design } = props;
    // The retired block still cannot be created on the canvas.
    if (miniApp === undefined || this.std.store.readonly || !this.surface)
      return null;
    return this.crud.addBlock(
      EdgelessClipboardMiniAppConfig.key,
      {
        miniApp: copyMiniApp(miniApp),
        xywh,
        rotate,
        caption,
        layer,
        html,
        design,
      },
      this.surface.model.id
    );
  }
}
