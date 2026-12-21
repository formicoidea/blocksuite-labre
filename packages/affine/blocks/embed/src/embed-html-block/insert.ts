import {
  DefaultTool,
  EdgelessCRUDIdentifier,
} from '@labre/affine-block-surface';
import {
  EmbedHtmlBlockSchema,
  type MiniAppImport,
  parseMiniAppImport,
} from '@labre/affine-model';
import {
  EMBED_CARD_HEIGHT,
  EMBED_CARD_WIDTH,
} from '@labre/affine-shared/consts';
import {
  MiniAppConfigExtension,
  MiniAppTool,
  TelemetryProvider,
} from '@labre/affine-shared/services';
import { SlashMenuConfigExtension } from '@labre/affine-widget-slash-menu';
import { FileIconHtmlIcon } from '@blocksuite/icons/lit';
import { Bound } from '@labre/global/gfx';
import type { BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import type { BlockModel, ExtensionType } from '@labre/store';

import { MINI_APP_NAME } from '../translations.js';

const flavour = EmbedHtmlBlockSchema.model.flavour;
export type MiniAppTarget = { parentId: string; index?: number } | 'canvas';

function acceptsImport(
  parent: BlockModel | null | undefined
): parent is BlockModel {
  return (
    !!parent &&
    parent.flavour !== 'affine:surface' &&
    parent.store.schema.safeValidate(flavour, parent.flavour)
  );
}

/** The host has already assigned the import its identity. A page may be empty. */
export function insertMiniApp(
  std: BlockStdScope,
  value: MiniAppImport,
  target: MiniAppTarget
): string | undefined {
  const { store } = std;
  if (store.disposed || store.readonly || !std.getOptional(MiniAppTool)) return;
  const miniApp = parseMiniAppImport(value);
  if (!miniApp) return;
  let id: string;
  if (target === 'canvas') {
    const gfx = std.get(GfxControllerIdentifier);
    if (!gfx.surface) return;
    const { x, y } = gfx.viewport.center;
    const xywh = Bound.fromCenter(
      [x, y],
      EMBED_CARD_WIDTH.html,
      EMBED_CARD_HEIGHT.html
    ).serialize();
    store.captureSync();
    id = std
      .get(EdgelessCRUDIdentifier)
      .addBlock(flavour, { miniApp, xywh }, gfx.surface);
    if (!store.hasBlock(id)) return;
    gfx.tool.setTool(DefaultTool);
    gfx.selection.set({ elements: [id], editing: false });
  } else {
    const parent = store.getModelById(target.parentId);
    if (!acceptsImport(parent)) return;
    store.captureSync();
    id = store.addBlock(flavour, { miniApp }, parent, target.index);
    if (!store.hasBlock(id)) return;
  }
  std
    .getOptional(TelemetryProvider)
    ?.track('BlockCreated', { blockType: flavour });
  return id;
}

async function pickAndInsert(std: BlockStdScope, after?: BlockModel) {
  const { store } = std;
  if (store.disposed || store.readonly) return;
  if (after && !acceptsImport(store.getParent(after))) return;
  const config = std.getOptional(MiniAppConfigExtension.identifier);
  const value = await config?.pick?.({ docId: store.id });
  if (!value || store.disposed || store.readonly) return;
  if (!after) return insertMiniApp(std, value, 'canvas');
  if (store.getModelById(after.id) !== after) return;
  const parent = store.getParent(after);
  if (!parent) return;
  const id = insertMiniApp(std, value, {
    parentId: parent.id,
    index: parent.children.indexOf(after) + 1,
  });
  if (id && after.text?.length === 0 && !after.children.length)
    store.deleteBlock(after);
  return id;
}

export const miniAppTools: ExtensionType[] = [
  {
    setup(di) {
      di.addImpl(MiniAppTool, {
        wording: MINI_APP_NAME,
        insertOnCanvas: pickAndInsert,
      });
    },
  },
  SlashMenuConfigExtension(flavour, {
    items: [
      {
        name: MINI_APP_NAME[1],
        nameWording: MINI_APP_NAME,
        icon: FileIconHtmlIcon(),
        searchAlias: ['miniapp'],
        group: '4_Content & Media@5',
        when: ({ std, model }) =>
          !std.store.readonly &&
          acceptsImport(std.store.getParent(model)) &&
          !!std.getOptional(MiniAppConfigExtension.identifier)?.pick,
        action: ({ std, model }) => {
          pickAndInsert(std, model).catch(console.error);
        },
      },
    ],
  }),
];
