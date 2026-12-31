import { AttachmentBlockComponent } from '@labre/affine-block-attachment';
import { BookmarkBlockComponent } from '@labre/affine-block-bookmark';
import {
  isExternalEmbedBlockComponent,
  notifyDocCreated,
  promptDocTitle,
} from '@labre/affine-block-embed';
import { EdgelessFrameManagerIdentifier } from '@labre/affine-block-frame';
import { ImageBlockComponent } from '@labre/affine-block-image';
import {
  EdgelessCRUDIdentifier,
  getSurfaceComponent,
  replaceCanvasBlock,
} from '@labre/affine-block-surface';
import { createGroupFromSelectedCommand } from '@labre/affine-gfx-group';
import { RefNodeSlotsProvider } from '@labre/affine-inline-reference';
import {
  AttachmentBlockModel,
  BookmarkBlockModel,
  EmbedLinkedDocBlockSchema,
  EmbedLinkedDocModel,
  EmbedSyncedDocBlockSchema,
  EmbedSyncedDocModel,
  FrameBlockModel,
  ImageBlockModel,
  isExternalEmbedModel,
  MindmapElementModel,
  NoteBlockModel,
  ParagraphBlockModel,
} from '@labre/affine-model';
import type {
  ToolbarActions,
  ToolbarContext,
} from '@labre/affine-shared/services';
import {
  openDocActions,
  QuickSearchProvider,
  TOOLBAR_BRING_TO_FRONT,
  TOOLBAR_COPY,
  TOOLBAR_CREATE_LINKED_DOC,
  TOOLBAR_DELETE,
  TOOLBAR_DUPLICATE,
  TOOLBAR_LINK,
  TOOLBAR_SEND_TO_BACK,
} from '@labre/affine-shared/services';
import { matchModels, type ReorderingType } from '@labre/affine-shared/utils';
import { Bound, getCommonBoundWithRotation } from '@labre/global/gfx';
import {
  ArrowDownBigBottomIcon,
  ArrowDownBigIcon,
  ArrowUpBigIcon,
  ArrowUpBigTopIcon,
  CopyIcon,
  DeleteIcon,
  DuplicateIcon,
  FrameIcon,
  GroupIcon,
  LinkIcon,
  LinkedPageIcon,
  ResetIcon,
  UnlinkIcon,
} from '@blocksuite/icons/lit';
import { type BlockComponent, runUserDeletion } from '@labre/std';
import {
  GfxBlockElementModel,
  GfxPrimitiveElementModel,
  type GfxModel,
} from '@labre/std/gfx';

import { EdgelessClipboardController } from '../../clipboard/clipboard';
import { duplicate } from '../../utils/clipboard-utils';
import { getSortedCloneElements } from '../../utils/clone-utils';
import { deleteElements } from '../../utils/crud';
import {
  ROOT_TOOLBAR_BRING_FORWARD,
  ROOT_TOOLBAR_EDIT_LINK,
  ROOT_TOOLBAR_FRAME_SECTION,
  ROOT_TOOLBAR_GROUP_SECTION,
  ROOT_TOOLBAR_RELOAD,
  ROOT_TOOLBAR_REMOVE_LINK,
  ROOT_TOOLBAR_SEND_BACKWARD,
  ROOT_TOOLBAR_TURN_INTO_LINKED_DOC,
} from '../../../translations.js';
import {
  createLinkedDocFromEdgelessElements,
  createLinkedDocFromNote,
} from './render-linked-doc';
import { getEdgelessWith } from './utils';

export const moreActions = [
  // Selection Group: frame & group
  {
    id: 'Z.a.selection',
    actions: [
      {
        id: 'a.create-frame',
        label: 'Frame section',
        labelWording: ROOT_TOOLBAR_FRAME_SECTION,
        icon: FrameIcon(),
        run(ctx) {
          const frame = ctx.std
            .get(EdgelessFrameManagerIdentifier)
            .createFrameOnSelected();
          if (!frame) return;

          const surface = getSurfaceComponent(ctx.std);
          if (!surface) return;

          surface.fitToViewport(Bound.deserialize(frame.xywh));

          ctx.track('CanvasElementAdded', {
            control: 'context-menu',
            type: 'frame',
          });
        },
      },
      {
        id: 'b.create-group',
        label: 'Group section',
        labelWording: ROOT_TOOLBAR_GROUP_SECTION,
        icon: GroupIcon(),
        when(ctx) {
          const models = ctx.getSurfaceModels();
          if (models.length === 0) return false;
          return !models.some(model => ctx.matchModel(model, FrameBlockModel));
        },
        run(ctx) {
          ctx.command.exec(createGroupFromSelectedCommand);
        },
      },
    ],
  },

  // Reordering Group
  {
    id: 'Z.b.reordering',
    actions: [
      {
        id: 'a.bring-to-front',
        labelWording: TOOLBAR_BRING_TO_FRONT,
        icon: ArrowUpBigTopIcon(),
        run(ctx) {
          const models = ctx.getSurfaceModels();
          reorderElements(ctx, models, 'front');
        },
      },
      {
        id: 'b.bring-forward',
        label: 'Bring Forward',
        labelWording: ROOT_TOOLBAR_BRING_FORWARD,
        icon: ArrowUpBigIcon(),
        run(ctx) {
          const models = ctx.getSurfaceModels();
          reorderElements(ctx, models, 'forward');
        },
      },
      {
        id: 'c.send-backward',
        label: 'Send Backward',
        labelWording: ROOT_TOOLBAR_SEND_BACKWARD,
        icon: ArrowDownBigIcon(),
        run(ctx) {
          const models = ctx.getSurfaceModels();
          reorderElements(ctx, models, 'backward');
        },
      },
      {
        id: 'c.send-to-back',
        labelWording: TOOLBAR_SEND_TO_BACK,
        icon: ArrowDownBigBottomIcon(),
        run(ctx) {
          const models = ctx.getSurfaceModels();
          reorderElements(ctx, models, 'back');
        },
      },
    ],
  },

  // Clipboard Group
  // Uses the same `ID` for both page and edgeless modes.
  {
    id: 'a.clipboard',
    actions: [
      {
        id: 'copy',
        labelWording: TOOLBAR_COPY,
        icon: CopyIcon(),
        run(ctx) {
          const models = ctx.getSurfaceModels();
          if (!models.length) return;

          const edgelessClipboard = ctx.std.getOptional(
            EdgelessClipboardController
          );
          if (!edgelessClipboard) return;

          edgelessClipboard.copy();
        },
      },
      {
        id: 'duplicate',
        labelWording: TOOLBAR_DUPLICATE,
        icon: DuplicateIcon(),
        run(ctx) {
          const models = ctx.getSurfaceModels();
          if (!models.length) return;

          const edgeless = getEdgelessWith(ctx);
          if (!edgeless) return;

          duplicate(edgeless, models).catch(console.error);
        },
      },
      {
        id: 'reload',
        label: 'Reload',
        labelWording: ROOT_TOOLBAR_RELOAD,
        icon: ResetIcon(),
        when(ctx) {
          const models = ctx.getSurfaceModels();
          if (models.length === 0) return false;
          return models.every(isRefreshableModel);
        },
        run(ctx) {
          const blocks = ctx
            .getSurfaceModels()
            .map(model => ctx.view.getBlock(model.id))
            .filter(isRefreshableBlock);

          if (!blocks.length) return;

          for (const block of blocks) {
            block.refreshData();
          }
        },
      },
    ],
  },

  // Open Group: the page a drawing element links to
  {
    id: 'c.open-linked-doc',
    generate(ctx) {
      const pageId = getLinkableElement(ctx)?.linkedDocId;
      const actions = pageId
        ? openDocActions(ctx.std, {
            pageId,
            open: openMode =>
              ctx.std.getOptional(RefNodeSlotsProvider)?.docLinkClicked.next({
                pageId,
                openMode,
                host: ctx.host,
              }),
          })
        : [];
      return {
        when: actions.length > 0,
        // A group is drawn in the order of its ids.
        actions: actions.map(({ mode, ...action }, index) => ({
          id: `${index}.${mode}`,
          ...action,
        })),
      };
    },
  },

  // Conversions Group
  {
    id: 'd.conversions',
    actions: [
      {
        id: 'a.turn-into-linked-doc',
        label: 'Turn into linked page',
        labelWording: ROOT_TOOLBAR_TURN_INTO_LINKED_DOC,
        icon: LinkedPageIcon(),
        when(ctx) {
          const models = ctx.getSurfaceModels();
          if (models.length !== 1) return false;
          return ctx.matchModel(models[0], NoteBlockModel);
        },
        run(ctx) {
          const model = ctx.getCurrentModelByType(NoteBlockModel);
          if (!model) return;

          let placeholder = '';
          for (const child of model.children) {
            if (matchModels(child, [ParagraphBlockModel])) {
              if (child.props.text.length === 0) continue;
              placeholder = child.props.text.toString();
              break;
            }
            break;
          }

          const create = async () => {
            const title = await promptDocTitle(ctx.std, placeholder);
            // Cancelled, or the document was closed or locked meanwhile.
            if (title === null) return;

            const edgeless = getEdgelessWith(ctx);
            if (!edgeless) return;

            const surfaceId = edgeless.surfaceBlockModel.id;
            if (!surfaceId) return;

            const linkedDoc = createLinkedDocFromNote(ctx.store, model, title);
            if (!linkedDoc) return;

            // Inserts linked doc card
            const cardId = replaceCanvasBlock(
              ctx.std,
              model,
              EmbedSyncedDocBlockSchema.model.flavour,
              {
                xywh: model.xywh,
                style: 'syncedDoc',
                pageId: linkedDoc.id,
                origin: true,
              },
              { childrenCopiedToLinkedDoc: true }
            );
            if (!cardId) return;

            ctx.track('CanvasElementAdded', {
              control: 'context-menu',
              type: 'embed-synced-doc',
            });
            ctx.track('DocCreated', {
              control: 'turn into linked doc',
              type: 'embed-linked-doc',
            });
            ctx.track('LinkedDocCreated', {
              control: 'turn into linked doc',
              type: 'embed-linked-doc',
              other: 'new doc',
            });

            ctx.gfx.selection.set({
              elements: [cardId],
              editing: false,
            });
          };

          create().catch(console.error);
        },
      },
      {
        id: 'b.create-linked-doc',
        labelWording: TOOLBAR_CREATE_LINKED_DOC,
        icon: LinkedPageIcon(),
        when(ctx) {
          const models = ctx.getSurfaceModels();
          if (models.length === 0) return false;
          if (models.length === 1) {
            return ![
              NoteBlockModel,
              EmbedLinkedDocModel,
              EmbedSyncedDocModel,
            ].some(k => ctx.matchModel(models[0], k));
          }
          return true;
        },
        run(ctx) {
          const models = ctx.getSurfaceModels();
          if (!models.length) return;

          const create = async () => {
            const edgeless = getEdgelessWith(ctx);
            if (!edgeless) return;

            const surfaceId = edgeless.surfaceBlockModel.id;
            if (!surfaceId) return;

            const title = await promptDocTitle(ctx.std);
            if (title === null) return;

            const clonedModels = getSortedCloneElements(models);
            const linkedDoc = createLinkedDocFromEdgelessElements(
              ctx.host,
              clonedModels,
              title
            );

            ctx.store.transact(() => {
              deleteElements(edgeless, clonedModels);
            });

            // Inserts linked doc card
            const width = 364;
            const height = 390;
            const bound = getCommonBoundWithRotation(clonedModels);
            const cardId = ctx.std.get(EdgelessCRUDIdentifier).addBlock(
              EmbedLinkedDocBlockSchema.model.flavour,
              {
                xywh: `[${bound.center[0] - width / 2}, ${bound.center[1] - height / 2}, ${width}, ${height}]`,
                style: 'vertical',
                pageId: linkedDoc.id,
                origin: true,
              },
              surfaceId
            );

            ctx.gfx.selection.set({
              elements: [cardId],
              editing: false,
            });

            ctx.track('CanvasElementAdded', {
              control: 'context-menu',
              type: 'embed-linked-doc',
            });
            ctx.track('DocCreated', {
              control: 'create linked doc',
              type: 'embed-linked-doc',
            });
            ctx.track('LinkedDocCreated', {
              control: 'create linked doc',
              type: 'embed-linked-doc',
              other: 'new doc',
            });

            notifyDocCreated(ctx.std);
          };

          create().catch(console.error);
        },
      },
      {
        id: 'c.link-element',
        // Attach a link (existing doc or external URL) to a single drawing
        // element. A hover arrow (edgeless-element-link widget) opens it.
        labelWording: TOOLBAR_LINK,
        icon: LinkIcon(),
        when(ctx) {
          const el = getLinkableElement(ctx);
          return el !== null && !hasElementLink(el) && canPickLink(ctx);
        },
        run(ctx) {
          const el = getLinkableElement(ctx);
          if (el) linkElementViaQuickSearch(ctx, el);
        },
      },
      {
        id: 'c.edit-element-link',
        label: 'Edit link',
        labelWording: ROOT_TOOLBAR_EDIT_LINK,
        icon: LinkIcon(),
        when(ctx) {
          const el = getLinkableElement(ctx);
          return el !== null && hasElementLink(el) && canPickLink(ctx);
        },
        run(ctx) {
          const el = getLinkableElement(ctx);
          if (el) linkElementViaQuickSearch(ctx, el);
        },
      },
      {
        id: 'c.remove-element-link',
        label: 'Remove link',
        labelWording: ROOT_TOOLBAR_REMOVE_LINK,
        icon: UnlinkIcon(),
        when(ctx) {
          const el = getLinkableElement(ctx);
          return el !== null && hasElementLink(el);
        },
        run(ctx) {
          const el = getLinkableElement(ctx);
          if (!el) return;
          ctx.std.get(EdgelessCRUDIdentifier).updateElement(el.id, {
            linkedDocId: undefined,
            externalLink: undefined,
          });
        },
      },
    ],
  },

  // Deleting Group
  {
    id: 'e.delete',
    labelWording: TOOLBAR_DELETE,
    icon: DeleteIcon(),
    variant: 'destructive',
    run(ctx) {
      const models = ctx.getSurfaceModels();
      if (!models.length) return;

      const edgeless = getEdgelessWith(ctx);
      if (!edgeless) return;

      ctx.store.captureSync();

      runUserDeletion(ctx.std, () => deleteElements(edgeless, models));

      // Clears
      ctx.select('surface');
      ctx.reset();
    },
  },
] as const satisfies ToolbarActions;

/** The single selected drawing element a link can be attached to, or null. */
function getLinkableElement(
  ctx: ToolbarContext
): GfxPrimitiveElementModel | null {
  const models = ctx.getSurfaceModels();
  return models.length === 1 && models[0] instanceof GfxPrimitiveElementModel
    ? models[0]
    : null;
}

function hasElementLink(el: GfxPrimitiveElementModel): boolean {
  return Boolean(el.linkedDocId || el.externalLink);
}

/**
 * Picking a doc/URL needs the host-provided quick-search modal. Hide the
 * Link / Edit link items where it is absent (they would no-op); Remove link
 * stays available since clearing needs no picker.
 */
function canPickLink(ctx: ToolbarContext): boolean {
  return Boolean(ctx.std.getOptional(QuickSearchProvider));
}

/** Pick a doc or URL via the quick-search modal and store it on the element. */
function linkElementViaQuickSearch(
  ctx: ToolbarContext,
  el: GfxPrimitiveElementModel
) {
  const quickSearch = ctx.std.getOptional(QuickSearchProvider);
  if (!quickSearch) return;

  quickSearch
    .openQuickSearch()
    .then(result => {
      // The search is async: the document may be closed by now.
      if (!result || ctx.store.disposed) return;
      const crud = ctx.std.get(EdgelessCRUDIdentifier);
      if ('docId' in result) {
        crud.updateElement(el.id, {
          linkedDocId: result.docId,
          externalLink: undefined,
        });
        ctx.track('LinkedDocCreated', {
          control: 'link element',
          type: 'element-ref',
          other: 'existing doc',
        });
      } else if ('externalUrl' in result) {
        crud.updateElement(el.id, {
          externalLink: result.externalUrl,
          linkedDocId: undefined,
        });
        ctx.track('Link', {
          control: 'link element',
          type: 'external url',
        });
      }
    })
    .catch(console.error);
}

function reorderElements(
  ctx: ToolbarContext,
  models: GfxModel[],
  type: ReorderingType
) {
  if (!models.length) return;

  // A mindmap node has no index of its own: the whole mindmap moves as one, so
  // reorder the container instead — and only once, however many of its nodes
  // are in the selection.
  const normalizedModels = Array.from(
    new Map(
      models.map(model => {
        const reorderTarget =
          model.group instanceof MindmapElementModel ? model.group : model;
        return [reorderTarget.id, reorderTarget];
      })
    ).values()
  );

  for (const model of normalizedModels) {
    const index = ctx.gfx.layer.getReorderedIndex(model, type);

    // block should be updated in transaction
    if (model instanceof GfxBlockElementModel) {
      ctx.store.transact(() => {
        model.index = index;
      });
    } else {
      model.index = index;
    }
  }
}

function isRefreshableModel(model: GfxModel) {
  return (
    model instanceof AttachmentBlockModel ||
    model instanceof BookmarkBlockModel ||
    model instanceof ImageBlockModel ||
    isExternalEmbedModel(model)
  );
}

function isRefreshableBlock(block: BlockComponent | null) {
  return (
    !!block &&
    (block instanceof AttachmentBlockComponent ||
      block instanceof BookmarkBlockComponent ||
      block instanceof ImageBlockComponent ||
      isExternalEmbedBlockComponent(block))
  );
}
