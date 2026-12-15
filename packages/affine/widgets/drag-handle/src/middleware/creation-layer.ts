import { applyCreationLayer } from '@labre/affine-block-surface';
import type { BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import type { TransformerMiddleware } from '@labre/store';

/**
 * A block a drag drops onto the canvas — as a child of the surface, or of the
 * root for a note — follows the clipboard's block path (ADR 0031 §6, #883):
 * a layer of this surface is kept, anything else lands in the viewer's active
 * layer. Blocks dropped into a note are not canvas models and are left alone.
 *
 * The stamp is on the snapshot, so it reaches a block the drop INSERTS. A
 * drop within the same document MOVES the existing block instead and ignores
 * the snapshot's props; the drop handler writes the stamped `layer` back with
 * the block's new `xywh`.
 */
export const creationLayer =
  (std: BlockStdScope): TransformerMiddleware =>
  ({ slots }) => {
    const subscription = slots.beforeImport.subscribe(payload => {
      if (payload.type !== 'block' || !payload.parent) return;
      const { props } = payload.snapshot;
      if (typeof props.xywh !== 'string') return;
      const surface = std.get(GfxControllerIdentifier).surface;
      if (
        payload.parent !== surface?.id &&
        payload.parent !== std.store.root?.id
      )
        return;
      applyCreationLayer(std, props);
    });
    return () => subscription.unsubscribe();
  };
