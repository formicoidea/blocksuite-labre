import { FrameBlockComponent } from '@labre/affine-block-frame';
import {
  EdgelessCRUDIdentifier,
  getSurfaceBlock,
} from '@labre/affine-block-surface';
import type { BlockCaptionEditor } from '@labre/affine-components/caption';
import { whenHover } from '@labre/affine-components/hover';
import { bindOpenDocGestures } from '@labre/affine-components/open-doc-dropdown-menu';
import { Peekable } from '@labre/affine-components/peek';
import { ViewExtensionManagerIdentifier } from '@labre/affine-ext-loader';
import { RefNodeSlotsProvider } from '@labre/affine-inline-reference';
import {
  FrameBlockModel,
  type SurfaceRefBlockModel,
} from '@labre/affine-model';
import {
  BlockCommentManager,
  DocModeProvider,
  documentShowsGrid,
  EditPropsStore,
  type OpenDocMode,
  asksOpenDocMode,
  type OpenDocTarget,
  ThemeProvider,
  ToolbarRegistryIdentifier,
  translateKey,
  ViewportElementExtension,
} from '@labre/affine-shared/services';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { requestConnectedFrame } from '@labre/affine-shared/utils';
import { DisposableGroup } from '@labre/global/disposable';
import { BlockSuiteError, ErrorCode } from '@labre/global/exceptions';
import { Bound, type SerializedXYWH } from '@labre/global/gfx';
import {
  BlockComponent,
  BlockSelection,
  BlockStdScope,
  type EditorHost,
  LifeCycleWatcher,
  TextSelection,
} from '@labre/std';
import {
  GfxBlockElementModel,
  GfxControllerIdentifier,
  type GfxModel,
  GfxPrimitiveElementModel,
} from '@labre/std/gfx';
import type { BaseSelection, ExtensionType, Store } from '@labre/store';
import { effect, signal } from '@preact/signals-core';
import { css, html, nothing } from 'lit';
import { query } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { guard } from 'lit/directives/guard.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from '@labre/global/lit';

import { linkTargets, type SurfaceRefLinkTarget } from './link-targets.js';
import {
  SURFACE_REF_OPEN_LINKED_PAGE,
  SURFACE_REF_OPEN_LINKED_PAGE_NAMED,
} from './translations.js';
import { holdsReference } from './utils.js';

@Peekable({
  enableOn: (block: SurfaceRefBlockComponent) => !!block.referenceModel,
})
export class SurfaceRefBlockComponent extends BlockComponent<SurfaceRefBlockModel> {
  static override styles = css`
    affine-surface-ref {
      position: relative;
    }

    affine-surface-ref:not(:hover)
      affine-surface-ref-toolbar:not([data-open-menu-display='show']) {
      display: none;
    }

    .affine-surface-ref {
      position: relative;
      user-select: none;
      margin: 10px 0;
      break-inside: avoid;
      border-radius: 8px;
      border: 1px solid ${unsafeCSSVarV2('edgeless/frame/border/default')};
      background-color: ${unsafeCSSVarV2('layer/background/primary')};
      overflow: hidden;
    }

    .affine-surface-ref.focused {
      border-color: ${unsafeCSSVarV2('edgeless/frame/border/active')};
    }

    .affine-surface-ref.comment-highlighted {
      outline: 2px solid ${unsafeCSSVarV2('block/comment/highlightUnderline')};
    }

    @media print {
      .affine-surface-ref {
        outline: none !important;
      }
    }

    .ref-content {
      position: relative;
      background-color: var(--affine-background-primary-color);
      background: radial-gradient(
        var(--affine-edgeless-grid-color) 1px,
        var(--affine-background-primary-color) 1px
      );
    }

    /* ADR 0031 §11: a reference follows the document's showGrid alone. */
    .ref-content.grid-hidden {
      background: var(--affine-background-primary-color);
    }

    .ref-viewport {
      max-width: 100%;
      margin: 0 auto;
      position: relative;
      overflow: hidden;
      user-select: none;
    }

    .ref-viewport-event-mask {
      position: absolute;
      inset: 0;
    }

    .ref-link-target {
      position: absolute;
      margin: 0;
      padding: 0;
      border: none;
      border-radius: 4px;
      background: transparent;
      cursor: pointer;
    }

    .ref-link-target:hover {
      outline: 1px solid ${unsafeCSSVarV2('edgeless/frame/border/active')};
    }

    .ref-link-target:focus-visible {
      outline: 2px solid var(--affine-focus-ring-color, ${unsafeCSSVarV2('edgeless/frame/border/active')});
      outline-offset: 2px;
    }
  `;

  private _previewDoc: Store | null = null;

  private _runtimePreviewExt: ExtensionType[] = [];

  private get _viewExtensionManager() {
    return this.std.get(ViewExtensionManagerIdentifier);
  }

  private get _previewSpec() {
    return [
      ...this._viewExtensionManager.get('preview-edgeless'),
      ViewportElementExtension('.ref-viewport'),
    ];
  }

  private _referencedModel: GfxModel | null = null;

  // since the xywh of edgeless element is not a signal, we need to use a signal to store the xywh
  private readonly _referenceXYWH$ = signal<SerializedXYWH | null>(null);

  // The page links drawn in the preview, in its CSS px (`link-targets.ts`).
  private readonly _linkTargets$ = signal<SurfaceRefLinkTarget[]>([]);

  private get _shouldRender() {
    return (
      this.isConnected &&
      // prevent surface-ref from render itself in loop
      !this.parentComponent?.closest('affine-surface-ref')
    );
  }

  get referenceModel() {
    return this._referencedModel;
  }

  get isCommentHighlighted() {
    return (
      this.std
        .getOptional(BlockCommentManager)
        ?.isBlockCommentHighlighted(this.model) ?? false
    );
  }

  private readonly _handleClick = () => {
    this.selection.update(() => {
      return [this.selection.create(BlockSelection, { blockId: this.blockId })];
    });
  };

  private _initHotkey() {
    const selection = this.host.selection;
    const addParagraph = () => {
      if (!this.store.getParent(this.model)) return;

      const [paragraphId] = this.store.addSiblingBlocks(this.model, [
        {
          flavour: 'affine:paragraph',
        },
      ]);
      const model = this.store.getModelById(paragraphId);
      if (!model) return;

      requestConnectedFrame(() => {
        selection.update(selList => {
          return selList
            .filter<BaseSelection>(sel => !sel.is(BlockSelection))
            .concat(
              selection.create(TextSelection, {
                from: {
                  blockId: model.id,
                  index: 0,
                  length: 0,
                },
                to: null,
              })
            );
        });
      }, this);
    };

    this.bindHotKey({
      Enter: () => {
        if (!this.selected$.value) return;
        addParagraph();
        return true;
      },
    });
  }

  private _initReferencedModel() {
    const findReferencedModel = (): [GfxModel | null, string] => {
      if (!this.model.props.reference) return [null, this.store.id];
      const referenceId = this.model.props.reference;

      const find = (doc: Store): [GfxModel | null, string] => {
        const block = doc.getBlock(referenceId)?.model;
        if (block instanceof GfxBlockElementModel) {
          return [block, doc.id];
        }
        const surfaceBlock = getSurfaceBlock(doc);
        if (!surfaceBlock) return [null, doc.id];

        const element = surfaceBlock.getElementById(referenceId);
        if (element) return [element, doc.id];

        return [null, doc.id];
      };

      // find current doc first
      let result = find(this.store);
      if (result[0]) return result;

      // Another document's element is read from its readonly store, the
      // one the preview renders (`_previewDoc`), never from its default
      // store: a host closing that document releases the default store, and
      // a model kept from it would be dead and keep it alive. The document is
      // found from Yjs first, so that readonly store is built for it alone,
      // not for every document scanned (#746, ADR 0057).
      for (const doc of this.std.workspace.docs.values()) {
        if (doc.id === this.store.id || !holdsReference(doc, referenceId)) {
          continue;
        }
        result = find(doc.getStore({ readonly: true }));
        if (result[0]) return result;
      }

      return [null, this.store.id];
    };

    const init = () => {
      const [referencedModel, docId] = findReferencedModel();

      this._referencedModel =
        referencedModel && referencedModel.xywh ? referencedModel : null;
      // TODO(@L-Sun): clear query cache
      const doc = this.store.workspace.getDoc(docId);
      this._previewDoc = doc?.getStore({ readonly: true }) ?? null;
    };

    init();

    this._disposables.add(
      this.model.propsUpdated.subscribe(payload => {
        if (
          payload.key === 'reference' &&
          this.model.props.reference !== this._referencedModel?.id
        ) {
          init();
        }
      })
    );

    if (this._referencedModel instanceof GfxPrimitiveElementModel) {
      this._disposables.add(
        this._referencedModel.surface.elementRemoved.subscribe(({ id }) => {
          if (this.model.props.reference === id) {
            init();
          }
        })
      );
    }

    if (this._referencedModel instanceof GfxBlockElementModel) {
      this._disposables.add(
        this.store.slots.blockUpdated.subscribe(({ type, id }) => {
          if (type === 'delete' && id === this.model.props.reference) {
            init();
          }
        })
      );
    }
  }

  private _initViewport() {
    this._referenceXYWH$.value = this.referenceModel?.xywh ?? null;

    const refreshViewport = () => {
      if (!this._referenceXYWH$.value) return;
      const previewEditorHost = this.previewEditor;
      if (!previewEditorHost) return;
      const gfx = previewEditorHost.std.get(GfxControllerIdentifier);
      const viewport = gfx.viewport;

      viewport.setViewportByBound(
        Bound.deserialize(this._referenceXYWH$.value),
        this.referenceModel instanceof FrameBlockModel
          ? undefined
          : [20, 20, 20, 20]
      );
    };
    this.disposables.add(effect(refreshViewport));

    const referenceId = this.model.props.reference;
    const referenceXYWH$ = this._referenceXYWH$;
    const linkTargets$ = this._linkTargets$;
    class SurfaceRefViewportWatcher extends LifeCycleWatcher {
      static override readonly key = 'surface-ref-viewport-watcher';

      private readonly _disposable = new DisposableGroup();

      override mounted() {
        const crud = this.std.get(EdgelessCRUDIdentifier);
        const gfx = this.std.get(GfxControllerIdentifier);
        const { surface, viewport } = gfx;
        if (!surface) return;

        const referenceElement = crud.getElementById(referenceId);
        if (!referenceElement) {
          throw new BlockSuiteError(
            ErrorCode.MissingViewModelError,
            `can not find element(id:${referenceElement})`
          );
        }
        referenceXYWH$.value = referenceElement.xywh;

        const { _disposable } = this;
        refreshViewport();
        _disposable.add(viewport.sizeUpdated.subscribe(refreshViewport));

        // The page links over the preview follow the framing, the elements
        // and their visibility; the framing never follows them (I2: the
        // preview keeps its frame, a click opens a page, nothing moves).
        const refreshLinkTargets = () => {
          const xywh = referenceXYWH$.peek();
          if (!xywh) return;
          const linked = gfx
            .getElementsByBound(Bound.deserialize(xywh), { type: 'canvas' })
            .filter(el => el.linkedDocId && !gfx.localVisibility.isHidden(el));
          linkTargets$.value = linkTargets(linked, viewport);
        };
        refreshLinkTargets();
        _disposable.add(viewport.viewportUpdated.subscribe(refreshLinkTargets));
        _disposable.add(surface.elementAdded.subscribe(refreshLinkTargets));
        _disposable.add(surface.elementUpdated.subscribe(refreshLinkTargets));
        _disposable.add(surface.elementRemoved.subscribe(refreshLinkTargets));
        _disposable.add(() => {
          linkTargets$.value = [];
        });

        if (referenceElement instanceof GfxBlockElementModel) {
          _disposable.add(
            referenceElement.xywh$.subscribe(xywh => {
              referenceXYWH$.value = xywh;
            })
          );
        } else if (referenceElement instanceof GfxPrimitiveElementModel) {
          _disposable.add(
            surface.elementUpdated.subscribe(({ id, oldValues }) => {
              if (
                id === referenceId &&
                oldValues.xywh !== referenceElement.xywh
              ) {
                referenceXYWH$.value = referenceElement.xywh;
              }
            })
          );
        }

        const subscription = this.std.view.viewUpdated.subscribe(
          ({ id, type, method, view }) => {
            if (
              id === referenceElement.id &&
              type === 'block' &&
              method === 'add' &&
              view instanceof FrameBlockComponent
            ) {
              view.showBorder = false;
              subscription.unsubscribe();
            }
          }
        );
        _disposable.add(subscription);
      }

      override unmounted() {
        this._disposable.dispose();
      }
    }

    this._runtimePreviewExt = [SurfaceRefViewportWatcher];
  }

  private _initHover() {
    const { setReference, setFloating, dispose } = whenHover(
      hovered => {
        const message$ = this.std.get(ToolbarRegistryIdentifier).message$;
        if (hovered) {
          message$.value = {
            flavour: this.model.flavour,
            element: this,
            setFloating,
          };
          return;
        }

        // Clears previous bindings
        message$.value = null;
        setFloating();
      },
      { enterDelay: 500 }
    );
    setReference(this.hoverableContainer);
    this._disposables.add(dispose);
  }

  private _renderRefContent() {
    if (!this._referenceXYWH$.value) return nothing;
    const { w, h } = Bound.deserialize(this._referenceXYWH$.value);
    const aspectRatio = h !== 0 ? w / h : 1;
    const _previewSpec = this._previewSpec.concat(this._runtimePreviewExt);
    const edgelessTheme = this.std.get(ThemeProvider).edgeless$.value;
    // A reference is a picture of the referenced document: its saved grid,
    // never this viewer's override.
    const showGrid = documentShowsGrid(
      this._previewDoc ? getSurfaceBlock(this._previewDoc) : null
    );

    return html`<div
      class=${classMap({ 'ref-content': true, 'grid-hidden': !showGrid })}
    >
      <div
        class="ref-viewport"
        style=${styleMap({
          aspectRatio: `${aspectRatio}`,
        })}
        data-theme=${edgelessTheme}
      >
        ${guard(this._previewDoc, () => {
          return this._previewDoc
            ? new BlockStdScope({
                store: this._previewDoc,
                extensions: _previewSpec,
              }).render()
            : nothing;
        })}
        <div class="ref-viewport-event-mask"></div>
        ${this._renderLinkTargets()}
      </div>
    </div>`;
  }

  /**
   * A drawing element linked to a page is a button over the preview: it opens
   * the page through the host's `docLinkClicked` (a side panel in Labre),
   * without selecting this block, the element or anything on the canvas, and
   * without moving the framing. Whether the reader may read the page is the
   * host's to resolve when it opens it; the button names the element, never
   * the page. Without `RefNodeSlotsProvider` there is nowhere to open it, so
   * no button.
   */
  private _renderLinkTargets() {
    const targets = this._linkTargets$.value;
    if (!targets.length) return nothing;
    const slots = this.std.getOptional(RefNodeSlotsProvider);
    if (!slots) return nothing;
    // Keep presses and editing keys out of the editor. The link keeps
    // focus when the host opens a preview, so Escape must reach the host.
    const keep = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key === 'Escape') return;
      event.stopPropagation();
    };
    return repeat(
      targets,
      target => target.id,
      target => {
        const label = target.name
          ? translateKey(this.std, ...SURFACE_REF_OPEN_LINKED_PAGE_NAMED, {
              name: target.name,
            })
          : translateKey(this.std, ...SURFACE_REF_OPEN_LINKED_PAGE);
        return html`<button
          type="button"
          class="ref-link-target"
          data-element-id=${target.id}
          data-page-id=${target.pageId}
          aria-label=${label}
          title=${label}
          style=${styleMap({
            left: `${target.left}px`,
            top: `${target.top}px`,
            width: `${target.width}px`,
            height: `${target.height}px`,
          })}
          @pointerdown=${keep}
          @keydown=${keep}
          @click=${(event: MouseEvent) => {
            // A click that names a mode is `bindOpenDocGestures`'s.
            if (asksOpenDocMode(this.std, event)) return;
            event.stopPropagation();
            slots.docLinkClicked.next({
              pageId: target.pageId,
              host: this.host,
            });
          }}
        ></button>`;
      }
    );
  }

  readonly open = ({
    openMode,
    event,
  }: {
    openMode?: OpenDocMode;
    event?: MouseEvent;
  } = {}) => {
    const pageId = this.referenceModel?.surface?.store.id;
    if (!pageId) return;

    this.std.getOptional(RefNodeSlotsProvider)?.docLinkClicked.next({
      pageId: pageId,
      params: {
        mode: 'edgeless',
        elementIds: [this.model.props.reference],
      },
      openMode,
      event,
      host: this.host,
    });
  };

  /** The page of the drawing this block shows, `null` while it has none. */
  get openTarget(): OpenDocTarget | null {
    const pageId = this.referenceModel?.surface?.store.id;
    return pageId
      ? {
          pageId,
          open: (openMode, event) => this.open({ openMode, event }),
        }
      : null;
  }

  /** The linked shape under the event, or else the drawing itself. */
  private _openTargetAt({ target }: MouseEvent): OpenDocTarget | null {
    const pageId =
      target instanceof Element
        ? target.closest<HTMLElement>('.ref-link-target')?.dataset.pageId
        : undefined;
    if (!pageId) return this.openTarget;
    return {
      pageId,
      open: (openMode, event) =>
        this.std.getOptional(RefNodeSlotsProvider)?.docLinkClicked.next({
          pageId,
          openMode,
          event,
          host: this.host,
        }),
    };
  }

  override connectedCallback() {
    super.connectedCallback();

    this.contentEditable = 'false';

    if (!this._shouldRender) return;

    bindOpenDocGestures(this, {
      std: this.std,
      disposables: this.disposables,
      target: event => this._openTargetAt(event),
    });

    this._initReferencedModel();
    this._initHotkey();
    this._initViewport();
  }

  override firstUpdated() {
    if (!this._shouldRender) return;

    this._initHover();
  }

  override render() {
    if (!this._shouldRender) return nothing;

    const { _referencedModel, model } = this;
    const isEmpty = !_referencedModel || !_referencedModel.xywh;
    const theme = this.std.get(ThemeProvider).theme$.value;
    const content = isEmpty
      ? html`<surface-ref-placeholder
          .referenceModel=${_referencedModel}
          .refFlavour=${model.props.refFlavour$.value}
          .theme=${theme}
          .std=${this.std}
        ></surface-ref-placeholder>`
      : this._renderRefContent();

    return html`
      <div
        class=${classMap({
          'affine-surface-ref': true,
          focused: this.selected$.value,
          'comment-highlighted': this.isCommentHighlighted,
        })}
        @click=${this._handleClick}
      >
        ${content}
      </div>

      <block-caption-editor></block-caption-editor>

      ${Object.values(this.widgets)}
    `;
  }

  viewInEdgeless() {
    if (!this._referenceXYWH$.value) return;

    const viewport = {
      xywh: this._referenceXYWH$.value,
      padding: [20, 20, 20, 20] as [number, number, number, number],
    };

    this.std.get(EditPropsStore).setStorage('viewport', viewport);
    this.std.get(DocModeProvider).setEditorMode('edgeless');
  }

  @query('.affine-surface-ref')
  accessor hoverableContainer!: HTMLDivElement;

  @query('affine-surface-ref > block-caption-editor')
  accessor captionElement!: BlockCaptionEditor;

  @query('editor-host')
  accessor previewEditor!: EditorHost | null;
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-surface-ref': SurfaceRefBlockComponent;
  }
}
