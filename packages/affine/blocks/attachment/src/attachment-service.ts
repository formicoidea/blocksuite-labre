import { SurfaceBlockModel } from '@labre/affine-block-surface';
import { FileDropConfigExtension } from '@labre/affine-components/drop-indicator';
import { AttachmentBlockSchema } from '@labre/affine-model';
import { TelemetryProvider } from '@labre/affine-shared/services';
import {
  isInsideEdgelessEditor,
  matchModels,
} from '@labre/affine-shared/utils';
import { GfxControllerIdentifier } from '@labre/std/gfx';

import { addAttachments, addSiblingAttachmentBlocks } from './utils.js';

export const AttachmentDropOption = FileDropConfigExtension({
  flavour: AttachmentBlockSchema.model.flavour,
  // Every file but the images, which the image option takes.
  accept: file => !file.type.startsWith('image/'),
  onDrop: ({ files, targetModel, placement, point, std }) => {
    if (targetModel && !matchModels(targetModel, [SurfaceBlockModel])) {
      return addSiblingAttachmentBlocks(std, files, targetModel, placement);
    }

    if (isInsideEdgelessEditor(std.host)) {
      const gfx = std.get(GfxControllerIdentifier);
      point = gfx.viewport.toViewCoordFromClientCoord(point);
      const ids = addAttachments(std, files, point);

      std.getOptional(TelemetryProvider)?.track('CanvasElementAdded', {
        control: 'canvas:drop',
        page: 'whiteboard editor',
        module: 'toolbar',
        segment: 'toolbar',
        type: 'attachment',
      });

      return ids;
    }

    return false;
  },
});
