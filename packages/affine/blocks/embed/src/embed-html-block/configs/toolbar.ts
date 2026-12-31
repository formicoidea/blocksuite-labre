import { copyMiniApp, EmbedHtmlModel } from '@labre/affine-model';
import {
  ActionPlacement,
  TOOLBAR_DELETE,
  TOOLBAR_CAPTION,
  TOOLBAR_COPY,
  TOOLBAR_DUPLICATE,
  type ToolbarContext,
  type ToolbarModuleConfig,
  ToolbarModuleExtension,
} from '@labre/affine-shared/services';
import {
  CaptionIcon,
  CopyIcon,
  DeleteIcon,
  DuplicateIcon,
} from '@blocksuite/icons/lit';
import { BlockFlavourIdentifier, runUserDeletion } from '@labre/std';
import { type ExtensionType, Slice } from '@labre/store';

import { EmbedHtmlBlockComponent } from '../embed-html-block.js';

// A retired block still only offers Delete. The canvas has its own clipboard.
const hasImport = (ctx: ToolbarContext) => {
  const model = ctx.getCurrentModelByType(EmbedHtmlModel);
  return (
    model?.props.miniApp !== undefined &&
    model.parent?.flavour !== 'affine:surface'
  );
};
const htmlToolbar = {
  actions: [
    {
      id: 'a.caption',
      when: hasImport,
      tooltipWording: TOOLBAR_CAPTION,
      icon: CaptionIcon(),
      run(ctx) {
        ctx
          .getCurrentBlockByType(EmbedHtmlBlockComponent)
          ?.captionEditor?.show();
      },
    },
    {
      placement: ActionPlacement.More,
      id: 'b.copy',
      when: hasImport,
      labelWording: TOOLBAR_COPY,
      icon: CopyIcon(),
      run(ctx) {
        const model = ctx.getCurrentModelByType(EmbedHtmlModel);
        if (model)
          ctx.clipboard
            .copySlice(Slice.fromModels(ctx.store, [model]))
            .catch(console.error);
      },
    },
    {
      placement: ActionPlacement.More,
      id: 'b.duplicate',
      when: hasImport,
      labelWording: TOOLBAR_DUPLICATE,
      icon: DuplicateIcon(),
      run(ctx) {
        const model = ctx.getCurrentModelByType(EmbedHtmlModel);
        if (
          !model?.parent ||
          model.parent.flavour === 'affine:surface' ||
          ctx.store.readonly ||
          model.props.miniApp === undefined
        )
          return;
        const { miniApp, caption, html, design, xywh } = model.props;
        ctx.store.captureSync();
        ctx.store.addBlock(
          'affine:embed-html',
          {
            miniApp: copyMiniApp(miniApp),
            caption,
            html,
            design,
            xywh,
          },
          model.parent,
          model.parent.children.indexOf(model) + 1
        );
      },
    },
    {
      placement: ActionPlacement.More,
      id: 'c.delete',
      labelWording: TOOLBAR_DELETE,
      icon: DeleteIcon(),
      variant: 'destructive',
      run(ctx) {
        const model = ctx.getCurrentModelByType(EmbedHtmlModel);
        if (!model || ctx.store.readonly) return;

        runUserDeletion(ctx.std, () => ctx.store.deleteBlock(model));

        ctx.select('note');
        ctx.reset();
      },
    },
  ],

  when: ctx => Boolean(ctx.getCurrentModelByType(EmbedHtmlModel)),
} as const satisfies ToolbarModuleConfig;

export const htmlToolbarExtension = (flavour: string): ExtensionType =>
  ToolbarModuleExtension({
    id: BlockFlavourIdentifier(flavour),
    config: htmlToolbar,
  });
