import { pickAndAddAttachments } from '@labre/affine-block-attachment';
import { insertLinkByQuickSearchCommand } from '@labre/affine-block-bookmark';
import { pickAndAddImages } from '@labre/affine-block-image';
import { DefaultTool } from '@labre/affine-block-surface';
import { MAX_IMAGE_WIDTH } from '@labre/affine-model';
import {
  MiniAppTool,
  MiniAppConfigExtension,
  TelemetryProvider,
  translateKey,
} from '@labre/affine-shared/services';
import type { NoteChildrenFlavour } from '@labre/affine-shared/types';
import { EdgelessToolbarToolMixin } from '@labre/affine-widget-edgeless-toolbar';
import {
  EmbedWebIcon,
  AttachmentIcon,
  ImageIcon,
  LinkIcon,
} from '@blocksuite/icons/lit';
import { type BlockStdScope, BlockViewIdentifier } from '@labre/std';
import type { ToolOptions } from '@labre/std/gfx';
import { effect } from '@preact/signals-core';
import { css, html, LitElement, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import { NoteTool, type NoteToolOption } from '../note-tool.js';
import { NOTE_MENU_ITEMS } from './note-menu-config.js';
import {
  type NoteMenuEntry,
  NoteMenuEntryIdentifier,
} from './note-menu-entry.js';
import {
  GFX_NOTE_MENU_FILE,
  GFX_NOTE_MENU_IMAGE,
  GFX_NOTE_MENU_LINK,
} from '../translations.js';

/** The host entries still choosing, by editor: the menu may close meanwhile. */
const runningEntries = new WeakMap<BlockStdScope, Set<NoteMenuEntry>>();

export class EdgelessNoteMenu extends EdgelessToolbarToolMixin(LitElement) {
  static override styles = css`
    :host {
      position: absolute;
      display: flex;
      z-index: -1;
    }
    .menu-content {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .button-group-container {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 14px;
      fill: var(--affine-icon-color);
    }
    .button-group-container svg {
      width: 20px;
      height: 20px;
    }
    .divider {
      width: 1px;
      height: 24px;
      background: var(--affine-border-color);
      transform: scaleX(0.5);
      margin: 0 14px;
    }
  `;

  override type = NoteTool;

  private async _addImages() {
    this._imageLoading = true;
    try {
      const ids = await pickAndAddImages(this.edgeless.std, {
        maxWidth: MAX_IMAGE_WIDTH,
      });
      this.gfx.tool.setTool(DefaultTool);
      this.gfx.selection.set({ elements: ids });
    } catch (error) {
      console.error(error);
    } finally {
      this._imageLoading = false;
    }
  }

  private async _runEntry(entry: NoteMenuEntry) {
    const { gfx, edgeless } = this;
    const { std } = edgeless;
    const { store } = std;
    const running = runningEntries.get(std) ?? new Set();
    runningEntries.set(std, running);
    if (store.readonly || running.has(entry)) return;

    const { x, y } = gfx.viewport.center;
    const tool = gfx.tool.currentToolOption$.peek();
    // Picking takes as long as the user likes: this menu may be gone by then,
    // the page may have been locked and unlocked, the editor closed.
    let locked = false;
    const unsubscribe = store.readonly$.subscribe(readonly => {
      locked ||= readonly;
    });
    running.add(entry);
    try {
      const write = await entry.action({ std, gfx, point: [x, y] });
      if (!write || locked || store.disposed || !edgeless.isConnected) return;
      // Before the writing: it clears the selection, which the host may set.
      if (gfx.tool.currentToolOption$.peek() === tool) {
        gfx.tool.setTool(DefaultTool);
      }
      store.captureOnce(write);
    } finally {
      unsubscribe();
      running.delete(entry);
    }
  }

  private _onHandleLinkButtonClick() {
    const [_, { insertedLinkType }] = this.edgeless.service.std.command.exec(
      insertLinkByQuickSearchCommand
    );

    insertedLinkType
      ?.then(type => {
        const flavour = type?.flavour;
        if (!flavour) return;

        this.edgeless.std
          .getOptional(TelemetryProvider)
          ?.track('CanvasElementAdded', {
            control: 'toolbar:general',
            page: 'whiteboard editor',
            module: 'toolbar',
            type: flavour.split(':')[1],
          });
      })
      .catch(console.error);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
  }

  override firstUpdated() {
    this.disposables.add(
      effect(() => {
        const tool = this.gfx.tool.currentToolOption$.value;

        if (tool?.toolType !== NoteTool) return;
        const options = tool.options as ToolOptions<NoteTool>;
        this.childFlavour = options.childFlavour;
        this.childType = options.childType;
        this.tip = options.tip;
      })
    );
  }

  override render() {
    const { childType } = this;
    const { std } = this.edgeless;
    const miniApp = std.getOptional(MiniAppTool);
    const canAddTable =
      !std.store.readonly &&
      std.getOptional(BlockViewIdentifier('affine:table'));

    return html`
      <edgeless-slide-menu>
        <div class="menu-content">
          <!-- add to edgeless -->
          <div class="button-group-container">
            <edgeless-tool-icon-button
              .activeMode=${'background'}
              .tooltip=${translateKey(
                this.edgeless.std,
                ...GFX_NOTE_MENU_IMAGE
              )}
              @click=${this._addImages}
              .disabled=${this._imageLoading}
            >
              ${ImageIcon()}
            </edgeless-tool-icon-button>

            <edgeless-tool-icon-button
              .activeMode=${'background'}
              .label=${translateKey(this.edgeless.std, ...GFX_NOTE_MENU_LINK)}
              .tooltip=${html`<affine-tooltip-content-with-shortcut
                data-tip="${translateKey(
                  this.edgeless.std,
                  ...GFX_NOTE_MENU_LINK
                )}"
                data-shortcut="${'@'}"
              ></affine-tooltip-content-with-shortcut>`}
              @click=${() => {
                this._onHandleLinkButtonClick();
              }}
            >
              ${LinkIcon()}
            </edgeless-tool-icon-button>

            <edgeless-tool-icon-button
              .activeMode=${'background'}
              .tooltip=${translateKey(this.edgeless.std, ...GFX_NOTE_MENU_FILE)}
              @click=${async () => {
                const ids = await pickAndAddAttachments(this.edgeless.std);
                if (!ids.length) return;
                this.gfx.tool.setTool(DefaultTool);
                this.edgeless.std
                  .getOptional(TelemetryProvider)
                  ?.track('CanvasElementAdded', {
                    control: 'toolbar:general',
                    page: 'whiteboard editor',
                    module: 'toolbar',
                    segment: 'toolbar',
                    type: 'attachment',
                  });
              }}
            >
              ${AttachmentIcon()}
            </edgeless-tool-icon-button>
            ${
              miniApp &&
              !std.store.readonly &&
              std.getOptional(MiniAppConfigExtension.identifier)?.pick
                ? html`<edgeless-tool-icon-button
                  .activeMode=${'background'}
                  .tooltip=${translateKey(std, ...miniApp.wording)}
                  @click=${() => {
                    miniApp.insertOnCanvas(std).catch(console.error);
                  }}>
                  ${EmbedWebIcon()}
                </edgeless-tool-icon-button>`
                : nothing
            }
            ${repeat(
              std.store.readonly
                ? []
                : std.provider.getAll(NoteMenuEntryIdentifier),
              ([id]) => id,
              ([id, entry]) =>
                entry.when?.(std) === false
                  ? nothing
                  : html`<edgeless-tool-icon-button
                    data-entry-id=${id}
                    .activeMode=${'background'}
                    .tooltip=${translateKey(std, ...entry.wording)}
                    @click=${() => {
                      this._runEntry(entry).catch(console.error);
                    }}>
                    ${entry.icon}
                  </edgeless-tool-icon-button>`
            )}
          </div>

          <div class="divider"></div>

          <!-- add to note -->
          <div class="button-group-container">
            ${repeat(
              NOTE_MENU_ITEMS.filter(
                item => item.childFlavour !== 'affine:table' || canAddTable
              ),
              item => item.childFlavour,
              item => {
                const tip = translateKey(
                  this.edgeless.std,
                  ...item.tooltipWording
                );
                return html`
                  <edgeless-tool-icon-button
                    .active=${childType === item.childType}
                    .pressed=${childType === item.childType}
                    .activeMode=${'background'}
                    .tooltip=${tip}
                    @click=${() =>
                      this.onChange({
                        childFlavour: item.childFlavour,
                        childType: item.childType,
                        tip,
                      })}
                  >
                    ${item.icon}
                  </edgeless-tool-icon-button>
                `;
              }
            )}
          </div>
        </div>
      </edgeless-slide-menu>
    `;
  }

  @state()
  private accessor _imageLoading = false;

  @property({ attribute: false })
  accessor childFlavour!: NoteChildrenFlavour;

  @property({ attribute: false })
  accessor childType!: string | null;

  @property({ attribute: false })
  accessor onChange!: (
    props: Partial<{
      childFlavour: NoteToolOption['childFlavour'];
      childType: string | null;
      tip: string;
    }>
  ) => void;

  @property({ attribute: false })
  accessor tip!: string;
}
