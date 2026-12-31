import {
  canConvertToDatabase,
  convertToDatabase,
  DATABASE_CONVERT_WHITE_LIST,
} from '@labre/affine-database-block';
import {
  convertSelectedBlocksToLinkedDoc,
  getTitleFromSelectedModels,
  notifyDocCreated,
  promptDocTitle,
} from '@labre/affine-block-embed';
import { updateBlockType } from '@labre/affine-block-note';
import type { HighlightType } from '@labre/affine-components/highlight-dropdown-menu';
import { toast } from '@labre/affine-components/toast';
import { EditorChevronDown } from '@labre/affine-components/toolbar';
import {
  deleteTextCommand,
  formatBlockCommand,
  formatNativeCommand,
  formatTextCommand,
  isFormatSupported,
  textFormatConfigs,
} from '@labre/affine-inline-preset';
import {
  EmbedLinkedDocBlockSchema,
  EmbedSyncedDocBlockSchema,
} from '@labre/affine-model';
import {
  textConversionConfigs,
  TextConversionEntryIdentifier,
} from '@labre/affine-rich-text';
import {
  copySelectedModelsCommand,
  deleteSelectedModelsCommand,
  draftSelectedModelsCommand,
  duplicateSelectedModelsCommand,
  getBlockSelectionsCommand,
  getImageSelectionsCommand,
  getSelectedBlocksCommand,
  getSelectedModelsCommand,
  getTextSelectionCommand,
} from '@labre/affine-shared/commands';
import type {
  ToolbarAction,
  ToolbarActionGenerator,
  ToolbarActionGroup,
  ToolbarModuleConfig,
} from '@labre/affine-shared/services';
import {
  ActionPlacement,
  blockCommentToolbarButton,
  TOAST_COPIED_TO_CLIPBOARD,
  TOOLBAR_COPY,
  TOOLBAR_DELETE,
  TOOLBAR_DUPLICATE,
  translateKey,
} from '@labre/affine-shared/services';
import { tableViewMeta } from '@labre/affine-database-engine/view-presets';
import {
  CopyIcon,
  DatabaseTableViewIcon,
  DeleteIcon,
  DuplicateIcon,
  LinkedPageIcon,
} from '@blocksuite/icons/lit';
import {
  type BlockComponent,
  BlockSelection,
  BlockViewIdentifier,
  runUserDeletion,
} from '@labre/std';
import { type BlockModel, toDraftModel } from '@labre/store';
import { html } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import {
  ROOT_TOOLBAR_CONVERSIONS_ARIA,
  ROOT_TOOLBAR_CREATE_LINKED_DOC,
  ROOT_TOOLBAR_CREATE_TABLE,
  ROOT_TOOLBAR_TURN_INTO,
} from '../translations.js';

const conversionsActionGroup = {
  id: 'a.conversions',
  when: ({ chain }) => isFormatSupported(chain).run()[0],
  generate({ chain, std }) {
    const [ok, { selectedModels = [] }] = chain
      .tryAll(chain => [
        chain.pipe(getTextSelectionCommand),
        chain.pipe(getBlockSelectionsCommand),
      ])
      .pipe(getSelectedModelsCommand, { types: ['text', 'block'] })
      .run();

    // only support model with text
    // TODO(@fundon): displays only in a single paragraph, `length === 1`.
    const allowed = ok && selectedModels.filter(model => model.text).length > 0;
    if (!allowed) return null;

    const model = selectedModels[0];
    const conversion =
      textConversionConfigs.find(
        ({ flavour, type }) =>
          flavour === model.flavour &&
          (type ? 'type' in model.props && type === model.props.type : true)
      ) ?? textConversionConfigs[0];
    const update = (flavour: string, type?: string) => {
      chain
        .pipe(updateBlockType, {
          flavour,
          ...(type && { props: { type } }),
        })
        .run();
    };
    // Conversions a gated block package registers from its own view extension
    // (#418): absent when its flag is off, so never listed statically here.
    const contributed = [
      ...std.provider.getAll(TextConversionEntryIdentifier).values(),
    ].filter(entry => entry.when(std, selectedModels));

    return {
      content: html`
        <editor-menu-button
          .contentPadding="${'8px'}"
          .button=${html`
            <editor-icon-button
              aria-label="${translateKey(
                std,
                ...ROOT_TOOLBAR_CONVERSIONS_ARIA
              )}"
              .tooltip="${translateKey(std, ...ROOT_TOOLBAR_TURN_INTO)}"
            >
              ${conversion.icon} ${EditorChevronDown}
            </editor-icon-button>
          `}
        >
          <div data-size="large" data-orientation="vertical">
            ${repeat(
              textConversionConfigs.filter(c => c.flavour !== 'affine:divider'),
              item => item.name,
              ({ flavour, type, name, icon }) => html`
                <editor-menu-action
                  aria-label=${name}
                  ?data-selected=${conversion.name === name}
                  @click=${() => update(flavour, type)}
                >
                  ${icon}<span class="label">${name}</span>
                </editor-menu-action>
              `
            )}
            ${repeat(
              contributed,
              entry => entry.flavour,
              entry => {
                const label = translateKey(std, ...entry.nameWording);
                return html`
                  <editor-menu-action
                    aria-label=${label}
                    @click=${() => entry.run(std, selectedModels)}
                  >
                    ${entry.icon}<span class="label">${label}</span>
                  </editor-menu-action>
                `;
              }
            )}
          </div>
        </editor-menu-button>
      `,
    };
  },
} as const satisfies ToolbarActionGenerator;

const inlineTextActionGroup = {
  id: 'b.inline-text',
  when: ({ chain }) => isFormatSupported(chain).run()[0],
  actions: textFormatConfigs.map(
    ({ id, name, action, activeWhen, icon }, score) => {
      return {
        id,
        icon,
        score,
        tooltip: name,
        run: ({ host }) => action(host),
        active: ({ host }) => activeWhen(host),
      };
    }
  ),
} as const satisfies ToolbarActionGroup;

const highlightActionGroup = {
  id: 'c.highlight',
  when: ({ chain }) => isFormatSupported(chain).run()[0],
  content({ chain }) {
    const updateHighlight = (styles: HighlightType) => {
      const payload = { styles };
      chain
        .try(chain => [
          chain.pipe(getTextSelectionCommand).pipe(formatTextCommand, payload),
          chain
            .pipe(getBlockSelectionsCommand)
            .pipe(formatBlockCommand, payload),
          chain.pipe(formatNativeCommand, payload),
        ])
        .run();
    };
    return html`
      <affine-highlight-dropdown-menu
        .updateHighlight=${updateHighlight}
      ></affine-highlight-dropdown-menu>
    `;
  },
} as const satisfies ToolbarAction;

const turnIntoDatabase = {
  id: 'e.convert-to-database',
  tooltip: 'Create Table',
  tooltipWording: ROOT_TOOLBAR_CREATE_TABLE,
  icon: DatabaseTableViewIcon(),
  when({ chain, std }) {
    if (!canConvertToDatabase(std)) return false;
    const middleware = (count = 0) => {
      return (ctx: { selectedBlocks: BlockComponent[] }, next: () => void) => {
        const { selectedBlocks } = ctx;
        if (!selectedBlocks || selectedBlocks.length === count) return;

        const allowed = selectedBlocks.every(block =>
          DATABASE_CONVERT_WHITE_LIST.includes(block.flavour)
        );
        if (!allowed) return;

        next();
      };
    };

    let [ok] = chain
      .pipe(getTextSelectionCommand)
      .pipe(getSelectedBlocksCommand, {
        types: ['text'],
      })
      .pipe(middleware(1))
      .run();

    if (ok) return true;

    [ok] = chain
      .tryAll(chain => [
        chain.pipe(getBlockSelectionsCommand),
        chain.pipe(getImageSelectionsCommand),
      ])
      .pipe(getSelectedBlocksCommand, {
        types: ['block', 'image'],
      })
      .pipe(middleware(0))
      .run();

    return ok;
  },
  run({ host }) {
    convertToDatabase(host, tableViewMeta.type);
  },
} as const satisfies ToolbarAction;

const turnIntoLinkedDoc = {
  id: 'f.convert-to-linked-doc',
  tooltip: 'Create Linked Page',
  tooltipWording: ROOT_TOOLBAR_CREATE_LINKED_DOC,
  icon: LinkedPageIcon(),
  when({ chain, std }) {
    const supportFlavours = [
      EmbedLinkedDocBlockSchema,
      EmbedSyncedDocBlockSchema,
    ].map(schema => schema.model.flavour);
    if (
      supportFlavours.some(
        flavour => !std.getOptional(BlockViewIdentifier(flavour))
      )
    )
      return false;

    const [ok, { selectedModels }] = chain
      .pipe(getSelectedModelsCommand, {
        types: ['block', 'text'],
        mode: 'flat',
      })
      .run();
    return ok && Boolean(selectedModels?.length);
  },
  run({ chain, store, selection, std, track }) {
    const [ok, { draftedModels, selectedModels }] = chain
      .pipe(getSelectedModelsCommand, {
        types: ['block', 'text'],
        mode: 'flat',
      })
      .pipe(draftSelectedModelsCommand)
      .run();
    if (!ok || !draftedModels || !selectedModels?.length) return;

    selection.clear();

    const autofill = getTitleFromSelectedModels(
      selectedModels.map(toDraftModel)
    );
    promptDocTitle(std, autofill)
      .then(async title => {
        if (title === null) return;
        const linkedDoc = await convertSelectedBlocksToLinkedDoc(
          std,
          store,
          draftedModels,
          title
        );
        if (!linkedDoc) return;
        notifyDocCreated(std);

        track('DocCreated', {
          segment: 'doc',
          page: 'doc editor',
          module: 'toolbar',
          control: 'create linked doc',
          type: 'embed-linked-doc',
        });

        track('LinkedDocCreated', {
          segment: 'doc',
          page: 'doc editor',
          module: 'toolbar',
          control: 'create linked doc',
          type: 'embed-linked-doc',
        });
      })
      .catch(console.error);
  },
} as const satisfies ToolbarAction;

export const builtinToolbarConfig = {
  actions: [
    conversionsActionGroup,
    inlineTextActionGroup,
    highlightActionGroup,
    turnIntoDatabase,
    turnIntoLinkedDoc,
    {
      id: 'g.comment',
      ...blockCommentToolbarButton,
    },
    {
      placement: ActionPlacement.More,
      id: 'a.clipboard',
      actions: [
        {
          id: 'copy',
          labelWording: TOOLBAR_COPY,
          icon: CopyIcon(),
          run({ chain, host, std }) {
            const [ok] = chain
              .pipe(getSelectedModelsCommand)
              .pipe(draftSelectedModelsCommand)
              .pipe(copySelectedModelsCommand)
              .run();

            if (!ok) return;

            toast(host, translateKey(std, ...TOAST_COPIED_TO_CLIPBOARD));
          },
        },
        {
          id: 'duplicate',
          labelWording: TOOLBAR_DUPLICATE,
          icon: DuplicateIcon(),
          run({ chain, store, selection }) {
            store.captureSync();

            const [ok, { selectedBlocks = [] }] = chain
              .pipe(getTextSelectionCommand)
              .pipe(getSelectedBlocksCommand, {
                types: ['text'],
                mode: 'highest',
              })
              .run();

            // If text selection exists, convert to block selection
            if (ok && selectedBlocks.length) {
              selection.setGroup(
                'note',
                selectedBlocks.map(block =>
                  selection.create(BlockSelection, {
                    blockId: block.model.id,
                  })
                )
              );
            }

            // The copy lands right after the last selected block that no other
            // selected block contains. Said explicitly: the command's default
            // anchors on the LAST selected model, which in `flat` mode below
            // is a descendant — and `highest` keeps a block-selected child of
            // a block-selected parent too, so with both selected the copy went
            // INSIDE the parent, after the child.
            const [, { selectedModels: highest = [] }] = chain
              .pipe(getSelectedModelsCommand, {
                types: ['block', 'image'],
                mode: 'highest',
              })
              .run();
            const selected = new Set(highest);
            const hasSelectedAncestor = (model: BlockModel) => {
              for (
                let at = store.getParent(model);
                at;
                at = store.getParent(at)
              )
                if (selected.has(at)) return true;
              return false;
            };
            const last = highest.findLast(model => !hasSelectedAncestor(model));
            const parentModel = last && store.getParent(last);
            if (!last || !parentModel) return;

            // `flat`, not `highest`: `draftSelectedModelsCommand` keeps a
            // drafted block's children only when they are selected too, so a
            // paragraph duplicated alone lost its nested children.
            chain
              .pipe(getSelectedModelsCommand, {
                types: ['block', 'image'],
                mode: 'flat',
              })
              .pipe(duplicateSelectedModelsCommand, {
                parentModel,
                index: parentModel.children.indexOf(last) + 1,
              })
              .run();
          },
        },
      ],
      when(ctx) {
        return !ctx.flags.isNative();
      },
    },
    {
      placement: ActionPlacement.More,
      id: 'c.delete',
      actions: [
        {
          id: 'delete',
          labelWording: TOOLBAR_DELETE,
          icon: DeleteIcon(),
          variant: 'destructive',
          run({ chain, std }) {
            runUserDeletion(std, () => {
              // removes text
              const [ok] = chain
                .pipe(getTextSelectionCommand)
                .pipe(deleteTextCommand)
                .run();

              if (ok) return;

              // removes blocks
              chain
                .tryAll(chain => [
                  chain.pipe(getBlockSelectionsCommand),
                  chain.pipe(getImageSelectionsCommand),
                ])
                .pipe(getSelectedModelsCommand)
                .pipe(deleteSelectedModelsCommand)
                .run();
            });
          },
        },
      ],
      when(ctx) {
        return !ctx.flags.isNative();
      },
    },
  ],
} as const satisfies ToolbarModuleConfig;
