import {
  addAttachments,
  addAttachmentsFromAssets,
} from '@labre/affine-block-attachment';
import { addImages, addImagesFromAssets } from '@labre/affine-block-image';
import {
  CanvasElementType,
  EdgelessCRUDIdentifier,
} from '@labre/affine-block-surface';
import {
  insertEdgelessTextCommand,
  mountTextElementEditor,
} from '@labre/affine-gfx-text';
import {
  MAX_IMAGE_WIDTH,
  type MindmapStyle,
  TextElementModel,
} from '@labre/affine-model';
import {
  AssetPickerProvider,
  type AssetRef,
  FeatureFlagService,
  TelemetryProvider,
  translateKey,
} from '@labre/affine-shared/services';
import { typeUntypedImages } from '@labre/affine-shared/untyped-images';
import { openSingleFileWith } from '@labre/affine-shared/utils';
import { Bound, type IVec } from '@labre/global/gfx';
import type { BlockComponent } from '@labre/std';
import type { TemplateResult } from 'lit';
import * as Y from 'yjs';

import { MINDMAP_SEED_CHILD, MINDMAP_SEED_ROOT } from '../translations';

export type ConfigProperty = 'x' | 'y' | 'r' | 's' | 'z' | 'o';
export type ConfigState = 'default' | 'active' | 'hover' | 'next';
export type ConfigStyle = Partial<Record<ConfigProperty, number | string>>;
export type ToolConfig = Record<ConfigState, ConfigStyle>;

export type DraggableTool = {
  name: 'text' | 'mindmap' | 'media';
  icon: TemplateResult;
  config: ToolConfig;
  standardWidth?: number;
  render: (bound: Bound, edgeless: BlockComponent) => Promise<string | null>;
};

const unitMap = { x: 'px', y: 'px', r: 'deg', s: '', z: '', o: '' };
export const textConfig: ToolConfig = {
  default: { x: -20, y: -8, r: 7.74, s: 0.92, z: 3 },
  active: { x: -22, y: -9, r: -8, s: 0.92 },
  hover: { x: -22, y: -9, r: -8, s: 1, z: 3 },
  next: { x: -22, y: 64, r: 0 },
};
export const mindmapConfig: ToolConfig = {
  default: { x: 4, y: -4, s: 1, r: -7, z: 2 },
  active: { x: 11, y: -14, r: 9, s: 1 },
  hover: { x: 11, y: -14, r: 9, s: 1.16, z: 3 },
  next: { y: 64, r: 0 },
};
export const mediaConfig: ToolConfig = {
  default: { x: -20, y: -15, r: 23, s: 1.2, z: 1 },
  active: { x: -25, y: -20, r: -9, s: 1.2 },
  hover: { x: -25, y: -20, r: -9, s: 1.5, z: 3 },
  next: { y: 64, r: 0 },
};

export const getMindmapRender =
  (mindmapStyle: MindmapStyle): DraggableTool['render'] =>
  async (bound, edgeless) => {
    const [x, y, _, h] = bound.toXYWH();

    const rootW = 145;
    const rootH = 50;

    const nodeW = 80;
    const nodeH = 35;

    const centerVertical = y + h / 2;
    const rootX = x;
    const rootY = centerVertical - rootH / 2;

    type MindMapNode = {
      children: MindMapNode[];
      text: string;
      xywh: string;
    };

    // Translated HERE and once: the captions are document content the moment
    // they land (ADR 0023), so the host's catalogue is asked at placement and
    // never again.
    const root: MindMapNode = {
      children: [],
      text: translateKey(edgeless.std, ...MINDMAP_SEED_ROOT),
      xywh: `[${rootX},${rootY},${rootW},${rootH}]`,
    };

    for (let i = 0; i < 3; i++) {
      const nodeX = x + rootW + 300;
      const nodeY = centerVertical - nodeH / 2 + (i - 1) * 50;
      root.children.push({
        children: [],
        text: translateKey(edgeless.std, ...MINDMAP_SEED_CHILD),
        xywh: `[${nodeX},${nodeY},${nodeW},${nodeH}]`,
      });
    }

    const crud = edgeless.std.get(EdgelessCRUDIdentifier);
    const mindmapId = crud.addElement('mindmap', {
      style: mindmapStyle,
      children: root,
    }) as string;

    edgeless.std.getOptional(TelemetryProvider)?.track('CanvasElementAdded', {
      control: 'toolbar:dnd', // for now we use toolbar:dnd for all mindmap creation here
      page: 'whiteboard editor',
      module: 'toolbar',
      segment: 'toolbar',
      type: 'mindmap',
    });

    return mindmapId;
  };

export const textRender: DraggableTool['render'] = async (bound, edgeless) => {
  const vCenter = bound.y + bound.h / 2;
  const w = 100;
  const h = 32;

  const flag = edgeless.store
    .get(FeatureFlagService)
    .getFlag('enable_edgeless_text');
  let id: string;
  if (flag) {
    const [_, { textId }] = edgeless.std.command.exec(
      insertEdgelessTextCommand,
      {
        x: bound.x,
        y: vCenter - h / 2,
      }
    );
    id = textId!;
  } else {
    const crud = edgeless.std.get(EdgelessCRUDIdentifier);
    id = crud.addElement(CanvasElementType.TEXT, {
      xywh: new Bound(bound.x, vCenter - h / 2, w, h).serialize(),
      text: new Y.Text(),
    }) as string;

    edgeless.store.captureSync();
    const textElement = crud.getElementById(id);
    if (!(textElement instanceof TextElementModel)) {
      console.error('Cannot mount text editor on a non-text element');
      return null;
    }
    mountTextElementEditor(textElement, edgeless);
  }

  edgeless.std.getOptional(TelemetryProvider)?.track('CanvasElementAdded', {
    control: 'toolbar:dnd',
    page: 'whiteboard editor',
    module: 'toolbar',
    segment: 'toolbar',
    type: 'text',
  });

  return id;
};

/**
 * The canvas's "Add file" (the promoted senior tool, and the media item of the
 * mind map basket): the host's asset dialog when there is one
 * (`AssetPickerProvider`, `kind: 'file'`, one ref), the system file chooser
 * otherwise. Either way an image lands as an image block and anything else as
 * an attachment card, at `bound`'s corner.
 *
 * It used to call the file chooser unconditionally, so with the seam present
 * the canvas's image and file buttons of the note menu opened the dialog
 * while this one, the most visible, still opened the system chooser (labre
 * recette of 2026-10-28).
 */
export const mediaRender: DraggableTool['render'] = async (bound, edgeless) => {
  const std = edgeless.std;
  const point: IVec = [bound.x, bound.y];
  const picker = std.getOptional(AssetPickerProvider);
  if (picker) {
    let asset: AssetRef | undefined;
    try {
      [asset] =
        (await picker.pick({
          kind: 'file',
          mode: 'insert',
          multiple: false,
          docId: std.store.id,
        })) ?? [];
    } catch (e) {
      console.error(e);
      return null;
    }
    if (!asset) return null;
    const [id] = asset.type.startsWith('image/')
      ? await addImagesFromAssets(std, [asset], {
          point,
          maxWidth: MAX_IMAGE_WIDTH,
          shouldTransformPoint: false,
        })
      : addAttachmentsFromAssets(std, [asset], point, false);
    return id ?? null;
  }

  let file: File | null = null;
  try {
    file = await openSingleFileWith();
  } catch (e) {
    console.error(e);
    return null;
  }
  if (!file) return null;

  // An untyped photo is still an image (#853).
  const files = await typeUntypedImages([file]);

  // image
  if (files[0].type.startsWith('image/')) {
    const [id] = await addImages(std, files, {
      point,
      maxWidth: MAX_IMAGE_WIDTH,
      shouldTransformPoint: false,
    });
    return id;
  }

  // attachment
  const [id] = await addAttachments(std, files, point, false);
  return id;
};

const toolStyle2StyleObj = (state: ConfigState, style: ConfigStyle = {}) => {
  const styleObj = {} as Record<string, string>;
  for (const [key, value] of Object.entries(style)) {
    styleObj[`--${state}-${key}`] = `${value}${unitMap[key as ConfigProperty]}`;
  }
  return styleObj;
};
export const toolConfig2StyleObj = (config: ToolConfig) => {
  const styleObj = {} as Record<string, string>;
  for (const [state, style] of Object.entries(config)) {
    Object.assign(
      styleObj,
      toolStyle2StyleObj(state as ConfigState, {
        ...config.default,
        ...style,
      })
    );
  }
  return styleObj;
};
