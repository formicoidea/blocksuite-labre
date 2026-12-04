import {
  type StoreExtensionContext,
  StoreExtensionProvider,
} from '@labre/affine-ext-loader';
import { ImageBlockSchemaExtension } from '@labre/affine-model';
import { ImageSelectionExtension } from '@labre/affine-shared/selection';

import { ImageBlockAdapterExtensions } from './adapters/extension';

// What « Replace » writes, with no editor behind it: the measurement is the
// caller's, so a host rewriting a stored page (Replace › Everywhere) writes the
// very props the toolbar does.
export { ratioCrop, type CropRect } from './crop/crop-math.js';
export {
  type Box,
  cropToBox,
  imageReplacementProps,
  pageImageProps,
  storedImageBox,
} from './replace/frame.js';

export class ImageStoreExtension extends StoreExtensionProvider {
  override name = 'affine-image-block';

  override setup(context: StoreExtensionContext) {
    super.setup(context);
    context.register([ImageBlockSchemaExtension, ImageSelectionExtension]);
    context.register(ImageBlockAdapterExtensions);
  }
}
