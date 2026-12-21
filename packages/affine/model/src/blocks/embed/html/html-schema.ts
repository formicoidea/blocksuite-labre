import { BaseBlockTransformer, BlockSchemaExtension } from '@labre/store';

import {
  createEmbedBlockSchema,
  type EmbedProps,
} from '../../../utils/index.js';
import {
  type EmbedHtmlBlockProps,
  EmbedHtmlModel,
  EmbedHtmlStyles,
} from './html-model.js';
import { copyMiniApp } from './mini-app.js';

// Snapshots create blocks (including nested copies of a note or page).
// Reopening the original document uses Yjs and never takes this path.
class HtmlTransformer extends BaseBlockTransformer<
  EmbedProps<EmbedHtmlBlockProps>
> {
  protected override _propsFromSnapshot(json: Record<string, unknown>) {
    // The whole import is opaque JSON. A future field can have the same
    // name as an internal Text or Boxed marker.
    const { miniApp, ...rest } = json;
    const props = super._propsFromSnapshot(rest);
    if (miniApp !== undefined)
      props.miniApp = copyMiniApp(miniApp as EmbedHtmlBlockProps['miniApp']);
    return props;
  }
}

const defaultEmbedHtmlProps: EmbedHtmlBlockProps = {
  style: EmbedHtmlStyles[0],
  caption: null,
  html: undefined,
  design: undefined,
  miniApp: undefined,
};

export const EmbedHtmlBlockSchema = createEmbedBlockSchema({
  name: 'html',
  version: 1,
  transformer: () => new HtmlTransformer(new Map()),
  toModel: () => new EmbedHtmlModel(),
  props: (): EmbedHtmlBlockProps => defaultEmbedHtmlProps,
});

export const EmbedHtmlBlockSchemaExtension =
  BlockSchemaExtension(EmbedHtmlBlockSchema);
