import { isFrameBlock } from '@labre/affine-block-frame';
import {
  GroupElementModel,
  MindmapElementModel,
  ShapeElementModel,
} from '@labre/affine-model';
import {
  type ChromeWording,
  TOOLBAR_FRAME,
} from '@labre/affine-shared/services';
import {
  EdgelessIcon,
  FrameIcon,
  GroupIcon,
  MindmapIcon,
} from '@blocksuite/icons/lit';
import { type GfxModel } from '@labre/std/gfx';
import type { Doc } from '@labre/store';
import type { TemplateResult } from 'lit';

import {
  SURFACE_REF_TYPE_EDGELESS,
  SURFACE_REF_TYPE_GROUP,
  SURFACE_REF_TYPE_MINDMAP,
} from './translations';

/**
 * `wording`, not a plain `name`: the placeholder card (`components/placeholder.ts`)
 * resolves it through the seam at render, the same "static config a widget
 * resolves" pattern `labelWording` follows — the English identity lives in
 * the wording's own fallback (`translations.ts`) rather than restated here.
 */
export const TYPE_ICON_MAP: {
  [key: string]: {
    wording: ChromeWording;
    icon: TemplateResult;
  };
} = {
  'affine:frame': {
    wording: TOOLBAR_FRAME,
    icon: FrameIcon(),
  },
  group: {
    wording: SURFACE_REF_TYPE_GROUP,
    icon: GroupIcon(),
  },
  mindmap: {
    wording: SURFACE_REF_TYPE_MINDMAP,
    icon: MindmapIcon(),
  },
  edgeless: {
    wording: SURFACE_REF_TYPE_EDGELESS,
    icon: EdgelessIcon(),
  },
};

export const getReferenceModelTitle = (model: GfxModel) => {
  if (model instanceof GroupElementModel) {
    return model.title.toString();
  }
  if (isFrameBlock(model)) {
    return model.props.title.toString();
  }
  if (model instanceof MindmapElementModel) {
    const rootElement = model.tree.element;
    if (rootElement instanceof ShapeElementModel) {
      return rootElement.text?.toString() ?? '';
    }
  }
  return null;
};

/** The part of a `Y.Map` the scan below reads. */
type YMapReader = { get(key: string): unknown; has(key: string): boolean };

/**
 * Whether `doc` holds `id`, as a block or as an element of a surface, read
 * from its Yjs blocks: finding the document a reference lives in builds no
 * store (#746, ADR 0057). Scanning the workspace through stores built one
 * per document scanned (the default store on the base), none ever released.
 * A surface keeps its elements in a `Boxed` map: `prop:elements` -> `value`.
 */
export function holdsReference(doc: Doc, id: string): boolean {
  const blocks = doc.yBlocks;
  if (blocks.has(id)) return true;
  for (const block of blocks.values()) {
    if (block.get('sys:flavour') !== 'affine:surface') continue;
    const boxed = block.get('prop:elements') as YMapReader | undefined;
    const elements = boxed?.get('value') as YMapReader | undefined;
    if (elements?.has(id)) return true;
  }
  return false;
}
