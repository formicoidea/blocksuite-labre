import { SurfaceBlockModel } from '@labre/affine-block-surface';
import { FileDropConfigExtension } from '@labre/affine-components/drop-indicator';
import { ImageBlockSchema, MAX_IMAGE_WIDTH } from '@labre/affine-model';
import { TelemetryProvider } from '@labre/affine-shared/services';
import {
  isInsideEdgelessEditor,
  matchModels,
} from '@labre/affine-shared/utils';
import { GfxControllerIdentifier } from '@labre/std/gfx';

import { addImages, addSiblingImageBlocks } from './utils.js';

export const ImageDropOption = FileDropConfigExtension({
  flavour: ImageBlockSchema.model.flavour,
  accept: file => file.type.startsWith('image/'),
  onDrop: ({ files, targetModel, placement, point, std }) => {
    if (targetModel && !matchModels(targetModel, [SurfaceBlockModel])) {
      return addSiblingImageBlocks(std, files, targetModel, placement);
    }

    if (isInsideEdgelessEditor(std.host)) {
      const gfx = std.get(GfxControllerIdentifier);
      point = gfx.viewport.toViewCoordFromClientCoord(point);
      return addImages(std, files, { point, maxWidth: MAX_IMAGE_WIDTH }).then(
        ids => {
          if (!ids.length) return ids;
          std.getOptional(TelemetryProvider)?.track('CanvasElementAdded', {
            control: 'canvas:drop',
            page: 'whiteboard editor',
            module: 'toolbar',
            segment: 'toolbar',
            type: 'image',
          });
          return ids;
        }
      );
    }

    return false;
  },
});
