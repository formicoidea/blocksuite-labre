import { DefaultTool } from '@labre/affine-block-surface';
import { toast } from '@labre/affine-components/toast';
import { EmptyTool } from '@labre/affine-gfx-pointer';
import { MindmapStyle } from '@labre/affine-model';
import {
  type ChromeWording,
  EditPropsStore,
  FeatureFlagService,
  TelemetryProvider,
} from '@labre/affine-shared/services';
import {
  EdgelessDraggableElementController,
  EdgelessToolbarToolMixin,
} from '@labre/affine-widget-edgeless-toolbar';
import { ErrorCode } from '@labre/global/exceptions';
import type { Bound } from '@labre/global/gfx';
import { SignalWatcher } from '@labre/global/lit';
import type { BlockStdScope } from '@labre/std';
import { modelContext, stdContext } from '@labre/std';
import type { BlockModel } from '@labre/store';
import { consume } from '@lit/context';
import { computed } from '@preact/signals-core';
import { css, html, LitElement, nothing, type TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import { translateKey } from '@labre/affine-shared/services';

import { getMindMaps, type ToolbarMindmapItem } from './assets.js';
import { mediaRender, textRender } from './basket-elements.js';
import { importMindMapIcon, mindmapMenuMediaIcon, textIcon } from './icons.js';
import { MindMapPlaceholder } from './mindmap-importing-placeholder.js';
import {
  MINDMAP_ADD_MEDIA_TOOLTIP,
  MINDMAP_EDGELESS_TEXT_TOOLTIP,
  MINDMAP_IMPORT_FAILED_TOAST,
  MINDMAP_IMPORT_TOOLTIP,
  MINDMAP_TEMPLATE_NAME_STYLE_1,
  MINDMAP_TEMPLATE_NAME_STYLE_2,
  MINDMAP_TEMPLATE_NAME_STYLE_3,
  MINDMAP_TEMPLATE_NAME_STYLE_4,
  MINDMAP_TOOLTIP,
} from '../translations.js';

/**
 * Each style button's name: the style's own name, the one its starter template
 * already shows (« Mind Map — Style N »). One name for all four left them
 * indistinguishable to a screen reader (third review of #679).
 */
const STYLE_NAMES: Record<MindmapStyle, ChromeWording> = {
  [MindmapStyle.ONE]: MINDMAP_TEMPLATE_NAME_STYLE_1,
  [MindmapStyle.TWO]: MINDMAP_TEMPLATE_NAME_STYLE_2,
  [MindmapStyle.THREE]: MINDMAP_TEMPLATE_NAME_STYLE_3,
  [MindmapStyle.FOUR]: MINDMAP_TEMPLATE_NAME_STYLE_4,
};

type TextItem = {
  type: 'text';
  icon: TemplateResult;
  render: typeof textRender;
};

type MediaItem = {
  type: 'media';
  icon: TemplateResult;
  render: typeof mediaRender;
};

type ImportItem = {
  type: 'import';
  icon: TemplateResult;
};

const textItem: TextItem = { type: 'text', icon: textIcon, render: textRender };

const mediaItem: MediaItem = {
  type: 'media',
  icon: mindmapMenuMediaIcon,
  render: mediaRender,
};

export class EdgelessMindmapMenu extends EdgelessToolbarToolMixin(
  SignalWatcher(LitElement)
) {
  static override styles = css`
    :host {
      display: flex;
      z-index: -1;
      justify-content: center;
    }
    .text-and-mindmap {
      display: flex;
      gap: 10px;
      padding: 8px 0px;
      box-sizing: border-box;
    }
    .thin-divider {
      width: 1px;
      transform: scaleX(0.5);
      height: 48px;
      background: var(--affine-border-color);
    }
    .text-item,
    .media-item {
      width: 60px;
    }
    .mindmap-item {
      width: 64px;
    }

    .text-item,
    .media-item,
    .mindmap-item {
      border-radius: 4px;
      height: 48px;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .text-item > button,
    .media-item > button,
    .mindmap-item > button {
      position: absolute;
      border-radius: inherit;
      border: none;
      background: none;
      cursor: grab;
      padding: 0;
    }
    .text-item:hover,
    .media-item:hover,
    .mindmap-item[data-is-active='true'],
    .mindmap-item:hover {
      background: var(--affine-hover-color);
    }
    .text-item > button:focus-visible,
    .media-item > button:focus-visible,
    .mindmap-item > button:focus-visible {
      outline: 2px solid
        var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -2px;
    }
    .text-item > button.next,
    .media-item > button.next,
    .mindmap-item > button.next {
      transition: transform 0.3s ease-in-out;
    }
  `;

  private readonly _style$ = computed(() => {
    const { style } =
      this.edgeless.std.get(EditPropsStore).lastProps$.value.mindmap;
    return style;
  });

  draggableController!: EdgelessDraggableElementController<
    ToolbarMindmapItem | TextItem | ImportItem | MediaItem
  >;

  override type = EmptyTool;

  get mindMaps() {
    return getMindMaps(this.theme);
  }

  private _importMindMapEntry() {
    const { draggingElement } = this.draggableController?.states || {};
    const isBeingDragged = draggingElement?.data.type === 'import';

    return html`<div class="mindmap-item">
      <button
        style="opacity: ${isBeingDragged ? 0 : 1}"
        class="next"
        aria-label=${translateKey(this.std, ...MINDMAP_IMPORT_TOOLTIP)}
        @mousedown=${(e: MouseEvent) => {
          this.draggableController.onMouseDown(e, {
            preview: importMindMapIcon,
            data: {
              type: 'import',
              icon: importMindMapIcon,
            },
            standardWidth: 350,
          });
        }}
        @touchstart=${(e: TouchEvent) => {
          this.draggableController.onTouchStart(e, {
            preview: importMindMapIcon,
            data: {
              type: 'import',
              icon: importMindMapIcon,
            },
            standardWidth: 350,
          });
        }}
        @click=${() => {
          this.draggableController.cancel();
          const viewportBound = this.gfx.viewport.viewportBounds;

          viewportBound.x += viewportBound.w / 2;
          viewportBound.y += viewportBound.h / 2;

          this._onImportMindMap(viewportBound);
        }}
      >
        ${importMindMapIcon}
      </button>
      <affine-tooltip tip-position="top" .offset=${12}>
        <affine-tooltip-content-with-shortcut
          data-tip="${translateKey(this.std, ...MINDMAP_IMPORT_TOOLTIP)}"
        ></affine-tooltip-content-with-shortcut>
      </affine-tooltip>
    </div>`;
  }

  private _onImportMindMap(bound: Bound) {
    const placeholder = new MindMapPlaceholder();
    placeholder.std = this.std;

    placeholder.style.position = 'absolute';
    placeholder.style.left = `${bound.x}px`;
    placeholder.style.top = `${bound.y}px`;

    this.gfx.viewport.element?.append(placeholder);

    this.onImportMindMap?.(bound)
      .then(() => {
        this.std.getOptional(TelemetryProvider)?.track('CanvasElementAdded', {
          page: 'whiteboard editor',
          type: 'imported mind map',
          other: 'success',
          module: 'toolbar',
        });
      })
      .catch(e => {
        if (e.code === ErrorCode.UserAbortError) return;
        this.std.getOptional(TelemetryProvider)?.track('CanvasElementAdded', {
          page: 'whiteboard editor',
          type: 'imported mind map',
          other: 'failed',
          module: 'toolbar',
        });
        toast(
          this.edgeless.host,
          translateKey(this.std, ...MINDMAP_IMPORT_FAILED_TOAST)
        );
        console.error(e);
      })
      .finally(() => {
        placeholder.remove();
      });
  }

  initDragController() {
    if (this.draggableController || !this.edgeless) return;
    this.draggableController = new EdgelessDraggableElementController(this, {
      edgeless: this.edgeless,
      scopeElement: this,
      clickToDrag: true,
      onOverlayCreated: (_layer, element) => {
        if (element.data.type === 'mindmap') {
          this.onActiveStyleChange?.(element.data.style);
        }
        // a workaround to active mindmap, so that menu cannot be closed by `Escape`
        this.setEdgelessTool(EmptyTool);
      },
      onDrop: (element, bound) => {
        if ('render' in element.data) {
          element.data
            .render(bound, this.edgeless)
            .then(id => {
              if (!id) return;
              if (element.data.type === 'mindmap') {
                this.onActiveStyleChange?.(element.data.style);
                this.setEdgelessTool(DefaultTool);
                this.gfx.selection.set({
                  elements: [id],
                  editing: false,
                });
              } else if (
                element.data.type === 'text' ||
                element.data.type === 'media'
              ) {
                this.setEdgelessTool(DefaultTool);
              }
            })
            .catch(console.error);
        } else if (element.data.type === 'import') {
          this._onImportMindMap?.(bound);
        }
      },
    });

    this.edgeless.bindHotKey(
      {
        m: () => {
          const gfx = this.gfx;
          const locked = gfx.viewport.locked;
          if (locked) return;
          if (gfx.selection.editing) return;
          // toolbar mindmap button will capture the `m` key and create a new overlay
          this.draggableController.cancelWithoutAnimation();
        },
      },
      { global: true }
    );
  }

  override render() {
    const { cancelled, draggingElement, dragOut } =
      this.draggableController?.states || {};

    const isDraggingMedia = draggingElement?.data?.type === 'media';
    const isDraggingText = draggingElement?.data?.type === 'text';
    const showNextText = dragOut && !cancelled;

    // The menu is shared by two senior buttons: the "Others" button (media +
    // text) and the dedicated "Mind Map" button (mindmap styles + import).
    const otherSection =
      this.variant === 'other'
        ? html`
            <div class="media-item">
              ${
                isDraggingMedia
                  ? html`<button
                    class="next"
                    style="transform: translateY(${showNextText ? 0 : 64}px)"
                  >
                    ${mediaItem.icon}
                  </button>`
                  : nothing
              }
              <button
                style="opacity: ${isDraggingMedia ? 0 : 1}"
                aria-label=${translateKey(
                  this.std,
                  ...MINDMAP_ADD_MEDIA_TOOLTIP
                )}
                @mousedown=${(e: MouseEvent) =>
                  this.draggableController.onMouseDown(e, {
                    preview: mediaItem.icon,
                    data: mediaItem,
                  })}
                @touchstart=${(e: TouchEvent) =>
                  this.draggableController.onTouchStart(e, {
                    preview: mediaItem.icon,
                    data: mediaItem,
                  })}
              >
                ${mediaItem.icon}
              </button>
              <affine-tooltip tip-position="top" .offset=${12}>
                <affine-tooltip-content-with-shortcut
                  data-tip="${translateKey(
                    this.std,
                    ...MINDMAP_ADD_MEDIA_TOOLTIP
                  )}"
                ></affine-tooltip-content-with-shortcut>
              </affine-tooltip>
            </div>
            <div class="thin-divider"></div>
            <div class="text-item">
              ${
                isDraggingText
                  ? html`<button
                    class="next"
                    style="transform: translateY(${showNextText ? 0 : 64}px)"
                  >
                    ${textItem.icon}
                  </button>`
                  : nothing
              }
              <button
                style="opacity: ${isDraggingText ? 0 : 1}"
                aria-label=${translateKey(
                  this.std,
                  ...MINDMAP_EDGELESS_TEXT_TOOLTIP
                )}
                @mousedown=${(e: MouseEvent) =>
                  this.draggableController.onMouseDown(e, {
                    preview: textItem.icon,
                    data: textItem,
                  })}
                @touchstart=${(e: TouchEvent) =>
                  this.draggableController.onTouchStart(e, {
                    preview: textItem.icon,
                    data: textItem,
                  })}
              >
                ${textItem.icon}
              </button>
              <affine-tooltip tip-position="top" .offset=${12}>
                <affine-tooltip-content-with-shortcut
                  data-tip="${translateKey(
                    this.std,
                    ...MINDMAP_EDGELESS_TEXT_TOOLTIP
                  )}"
                  data-shortcup="${'T'}"
                ></affine-tooltip-content-with-shortcut>
              </affine-tooltip>
            </div>
          `
        : nothing;

    const mindmapSection =
      this.variant === 'mindmap'
        ? html`
            ${repeat(this.mindMaps, mindMap => {
              const isDraggingMindMap = draggingElement?.data?.type !== 'text';
              const draggingEle = draggingElement?.data as ToolbarMindmapItem;
              const isBeingDragged =
                isDraggingMindMap && draggingEle?.style === mindMap.style;
              const showNext = dragOut && !cancelled;
              const isActive = this._style$.value === mindMap.style;
              return html`
                <div class="mindmap-item" data-is-active=${isActive}>
                  ${
                    isBeingDragged
                      ? html`<button
                        style="transform: translateY(${showNext ? 0 : 64}px)"
                        class="next"
                      >
                        ${mindMap.icon}
                      </button>`
                      : nothing
                  }
                  <button
                    style="opacity: ${isBeingDragged ? 0 : 1}"
                    aria-label=${translateKey(
                      this.std,
                      ...STYLE_NAMES[mindMap.style]
                    )}
                    aria-pressed=${isActive ? 'true' : 'false'}
                    @mousedown=${(e: MouseEvent) => {
                      this.draggableController.onMouseDown(e, {
                        preview: mindMap.icon,
                        data: mindMap,
                        standardWidth: 350,
                      });
                    }}
                    @touchstart=${(e: TouchEvent) => {
                      this.draggableController.onTouchStart(e, {
                        preview: mindMap.icon,
                        data: mindMap,
                        standardWidth: 350,
                      });
                    }}
                    @click=${() => this.onActiveStyleChange?.(mindMap.style)}
                  >
                    ${mindMap.icon}
                  </button>
                  <affine-tooltip tip-position="top" .offset=${12}>
                    <affine-tooltip-content-with-shortcut
                      data-tip="${translateKey(this.std, ...MINDMAP_TOOLTIP)}"
                      data-shortcup="${'M'}"
                    ></affine-tooltip-content-with-shortcut>
                  </affine-tooltip>
                </div>
              `;
            })}
            ${
              this.std.store
                .get(FeatureFlagService)
                .getFlag('enable_mind_map_import')
                ? this._importMindMapEntry()
                : nothing
            }
          `
        : nothing;

    return html`<edgeless-slide-menu .height=${'64px'}>
      <div class="text-and-mindmap">${otherSection}${mindmapSection}</div>
    </edgeless-slide-menu>`;
  }

  override updated(changedProperties: Map<PropertyKey, unknown>) {
    if (!changedProperties.has('edgeless')) return;
    this.initDragController();
  }

  @consume({ context: modelContext })
  accessor model!: BlockModel;

  /** Which sections to render: the "Others" button shows media + text, the
   * dedicated "Mind Map" button shows the mindmap styles + import. */
  @property({ attribute: false })
  accessor variant: 'mindmap' | 'other' = 'mindmap';

  @property({ attribute: false })
  accessor onActiveStyleChange!: (style: MindmapStyle) => void;

  @property({ attribute: false })
  accessor onImportMindMap!: (bound: Bound) => Promise<void>;

  @consume({ context: stdContext })
  accessor std!: BlockStdScope;
}
