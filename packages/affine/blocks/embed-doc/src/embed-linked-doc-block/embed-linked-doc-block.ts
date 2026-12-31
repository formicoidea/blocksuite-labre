import {
  EmbedBlockComponent,
  RENDER_CARD_THROTTLE_MS,
} from '@labre/affine-block-embed';
import { SurfaceBlockModel } from '@labre/affine-block-surface';
import { LoadingIcon } from '@labre/affine-components/icons';
import { bindOpenDocGestures } from '@labre/affine-components/open-doc-dropdown-menu';
import { isPeekable, Peekable } from '@labre/affine-components/peek';
import { RefNodeSlotsProvider } from '@labre/affine-inline-reference';
import type {
  DocMode,
  EmbedLinkedDocModel,
  EmbedLinkedDocStyles,
} from '@labre/affine-model';
import {
  EMBED_CARD_HEIGHT,
  EMBED_CARD_WIDTH,
  REFERENCE_NODE,
} from '@labre/affine-shared/consts';
import {
  CHROME_LOADING,
  CHROME_UNTITLED,
  CitationProvider,
  DocDisplayMetaProvider,
  DocModeProvider,
  LINKED_DOC_DELETED,
  LINKED_DOC_EMPTY_PREVIEW,
  LINKED_DOC_FAILED,
  OpenDocExtensionIdentifier,
  type OpenDocMode,
  asksOpenDocMode,
  openDocModeOf,
  type OpenDocTarget,
  ThemeProvider,
  TOOLBAR_RELOAD,
  translateKey,
  whenLinkedDocContentReady,
} from '@labre/affine-shared/services';
import {
  cloneReferenceInfo,
  cloneReferenceInfoWithoutAliases,
  matchModels,
  referenceToNode,
} from '@labre/affine-shared/utils';
import { Bound } from '@labre/global/gfx';
import { ResetIcon } from '@blocksuite/icons/lit';
import { BlockSelection } from '@labre/std';
import { type Doc, Text } from '@labre/store';
import { computed } from '@preact/signals-core';
import { html, nothing } from 'lit';
import { property, queryAsync, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from '@labre/global/lit';
import { when } from 'lit/directives/when.js';
import throttle from 'lodash-es/throttle';
import { filter } from 'rxjs/operators';
import * as Y from 'yjs';

import { cardIcon } from '../common/child-card.js';
import { docStateLabel, isDocTrashed } from '../common/doc-trashed.js';
import {
  type BlockUpdate,
  LinkedDocSource,
} from '../common/linked-doc-source.js';
import {
  releaseLinkedDocPreview,
  renderLinkedDocInCard,
} from '../common/render-linked-doc';
import { SyncedDocErrorIcon } from '../embed-synced-doc-block/styles.js';
import { EMBED_DOC_UPDATED_LABEL } from '../translations.js';
import { styles } from './styles.js';
import { getEmbedLinkedDocIcons } from './utils.js';

@Peekable({
  enableOn: ({ store }: EmbedLinkedDocBlockComponent) => !store.readonly,
})
export class EmbedLinkedDocBlockComponent extends EmbedBlockComponent<EmbedLinkedDocModel> {
  static override styles = styles;

  private readonly _load = async () => {
    // If this is a citation linked doc block, we don't need to load the linked doc and render linked doc content in card
    if (this.isCitation) {
      return;
    }
    // A refresh that fires after the card left (a throttled change, a store
    // opened meanwhile) would follow the document again for nobody.
    if (!this.isConnected) return;

    const {
      loading = true,
      isError = false,
      isBannerEmpty = true,
      isNoteContentEmpty = true,
    } = this.getInitialState();

    this._loading = loading;
    this.isError = isError;
    this.isBannerEmpty = isBannerEmpty;
    this.isNoteContentEmpty = isNoteContentEmpty;

    if (!this._loading) {
      return;
    }

    const source = this._sourceNow();
    if (!source) {
      this._loading = false;
      return;
    }
    const linkedDoc = source.contentStore();
    if (!linkedDoc) {
      // Closed by its host under the card: its title and a degraded body
      // until it is opened again (#746, ADR 0057).
      releaseLinkedDocPreview(this);
      this._loading = false;
      return;
    }

    if (!linkedDoc.loaded) {
      try {
        linkedDoc.load();
      } catch (e) {
        console.error(e);
        this.isError = true;
      }
    }

    if (!this.isError && !linkedDoc.root) {
      // Bounded wait: if the host hasn't preloaded the referenced doc, ask the
      // optional content resolver to hydrate it and wait at most `timeoutMs`.
      // On timeout we stop loading and fall through to a degraded card (title
      // only) instead of spinning forever.
      await whenLinkedDocContentReady(
        this.std,
        linkedDoc,
        this.model.props.pageId
      );
      // Closed, or opened anew, while the card waited: that load is stale.
      if (this.linkedDoc !== linkedDoc) return;
    }

    this._loading = false;

    // If it is a link to a block or element, the content will not be rendered.
    if (this._referenceToNode) {
      return;
    }

    if (!this.isError) {
      const cardStyle = this.model.props.style;
      if (cardStyle === 'horizontal' || cardStyle === 'vertical') {
        renderLinkedDocInCard(this);
      }
    }
  };

  private readonly _selectBlock = () => {
    const selectionManager = this.std.selection;
    const blockSelection = selectionManager.create(BlockSelection, {
      blockId: this.blockId,
    });
    selectionManager.setGroup('note', [blockSelection]);
  };

  private readonly _setDocUpdatedAt = () => {
    const meta = this.store.workspace.meta.getDocMeta(this.model.props.pageId);
    if (meta) {
      const date = meta.updatedDate || meta.createDate;
      this._docUpdatedAt = new Date(date);
    }
  };

  override _cardStyle: (typeof EmbedLinkedDocStyles)[number] = 'horizontal';

  convertToEmbed = () => {
    if (this._referenceToNode) return;

    const { caption, origin } = this.model.props;
    const { parent, store } = this.model;
    const index = parent?.children.indexOf(this.model);

    const blockId = store.addBlock(
      'affine:embed-synced-doc',
      {
        caption,
        origin,
        ...cloneReferenceInfoWithoutAliases(this.referenceInfo$.peek()),
      },
      parent,
      index
    );

    store.deleteBlock(this.model);

    this.std.selection.setGroup('note', [
      this.std.selection.create(BlockSelection, { blockId }),
    ]);
  };

  convertToInline = () => {
    const { store } = this.model;
    const parent = store.getParent(this.model);
    if (!parent) {
      return;
    }
    const index = parent.children.indexOf(this.model);

    const yText = new Y.Text();
    yText.insert(0, REFERENCE_NODE);
    yText.format(0, REFERENCE_NODE.length, {
      reference: {
        type: 'LinkedPage',
        ...this.referenceInfo$.peek(),
      },
    });
    const text = new Text(yText);

    store.addBlock(
      'affine:paragraph',
      {
        text,
      },
      parent,
      index
    );

    store.deleteBlock(this.model);
  };

  referenceInfo$ = computed(() => {
    const { pageId, params, title$, description$ } = this.model.props;
    return cloneReferenceInfo({
      pageId,
      params,
      title: title$.value,
      description: description$.value,
    });
  });

  icon$ = computed(() =>
    cardIcon(this.std, this.store.id, this.referenceInfo$.value)
  );

  open = ({
    openMode,
    event,
  }: {
    openMode?: OpenDocMode;
    event?: MouseEvent;
  } = {}) => {
    this.std.getOptional(RefNodeSlotsProvider)?.docLinkClicked.next({
      ...this.referenceInfo$.peek(),
      openMode,
      event,
      host: this.host,
    });
  };

  get openTarget(): OpenDocTarget {
    return {
      pageId: this.model.props.pageId,
      open: (openMode, event) => this.open({ openMode, event }),
    };
  }

  refreshData = () => {
    this._load().catch(e => {
      console.error(e);
      this.isError = true;
    });
  };

  title$ = computed(() => {
    const { pageId, params, title } = this.referenceInfo$.value;
    return (
      this.std
        .get(DocDisplayMetaProvider)
        .title(pageId, { params, title, referenced: true }) || title
    );
  });

  get docTitle() {
    return (
      this.model.props.title ||
      this._linkedDocument?.meta?.title ||
      translateKey(this.std, ...CHROME_UNTITLED)
    );
  }

  get editorMode() {
    return this._linkedDocMode;
  }

  /**
   * The store the card reads the linked document's content from, if one is
   * open or held by the card; builds none (#746, ADR 0057). Title, trash and
   * existence come from the document itself.
   */
  get linkedDoc() {
    return this._source?.store ?? undefined;
  }

  /** The document the card points at, if the workspace has it. */
  private get _linkedDocument(): Doc | null {
    return this.std.workspace.getDoc(this.model.props.pageId) ?? null;
  }

  private _source: LinkedDocSource | null = null;

  private _stopFollowing: (() => void) | null = null;

  /**
   * The source of the document the card points at now, made (and its
   * default store followed) the first time the document is there.
   */
  private _sourceNow(): LinkedDocSource | null {
    const doc = this._linkedDocument;
    if (this._source?.doc === doc) return this._source;
    this._dropSource();
    if (!doc) return null;
    const source = new LinkedDocSource(doc);
    this._source = source;
    // Should throttle the blockUpdated event to avoid too many re-renders
    // Because the blockUpdated event is triggered too frequently at some cases
    const onBlockUpdated = throttle((payload: BlockUpdate) => {
      if (
        payload.type === 'update' &&
        ['', 'caption', 'xywh'].includes(payload.props.key)
      ) {
        return;
      }

      if (payload.type === 'add' && payload.init) {
        return;
      }

      this.refreshData();
    }, RENDER_CARD_THROTTLE_MS);
    let following = false;
    // Whichever store the source reads (the card's own, or the default one
    // once the host opens the document), its changes refresh the card.
    const stop = source.follow(
      onBlockUpdated,
      (_store, reopened) => {
        // A store opened again, or opened while the card waited for content
        // (its load then went stale): read it, once the host's task, which
        // may still be loading it, is done.
        if (reopened || (following && this._loading)) {
          queueMicrotask(() => this.refreshData());
        }
      },
      // Closed by its host, a load waiting on that store included: fall back
      // to the title and the degraded body, never left loading.
      () => queueMicrotask(() => this.refreshData())
    );
    following = true;
    this._stopFollowing = () => {
      onBlockUpdated.cancel();
      stop();
    };
    return source;
  }

  private _dropSource() {
    this._stopFollowing?.();
    this._stopFollowing = null;
    this._source?.release();
    this._source = null;
  }

  get readonly() {
    return this.store.readonly;
  }

  get citationService() {
    return this.std.get(CitationProvider);
  }

  get isCitation() {
    return this.citationService.isCitationModel(this.model);
  }

  private readonly _handleDoubleClick = (event: MouseEvent) => {
    event.stopPropagation();
    // Its two clicks already opened it.
    if (asksOpenDocMode(this.std, event)) return;
    const openDocService = this.std.get(OpenDocExtensionIdentifier);
    const openMode =
      openDocService.isAllowed('open-in-center-peek') && isPeekable(this)
        ? 'open-in-center-peek'
        : // A host that listed its modes also has a default one.
          openDocService.declared
          ? undefined
          : 'open-in-active-view';
    this.open({ openMode, event });
  };

  private _isDocEmpty() {
    return (
      !!this._linkedDocument && this.isNoteContentEmpty && this.isBannerEmpty
    );
  }

  /** Ctrl/Cmd+click where `bindOpenDocGestures` does not answer it. */
  protected _openInMode(event: MouseEvent) {
    const openMode = openDocModeOf(event);
    if (openMode && !asksOpenDocMode(this.std, event)) {
      this.open({ openMode, event });
    }
  }

  protected _handleClick = (event: MouseEvent) => {
    this._openInMode(event);
    if (this.readonly) {
      return;
    }
    this._selectBlock();
  };

  private readonly _renderCitationView = () => {
    const { footnoteIdentifier } = this.model.props;
    return html`<div
      draggable="${this.blockDraggable ? 'true' : 'false'}"
      class=${classMap({
        'embed-block-container': true,
        ...this.selectedStyle$?.value,
      })}
      style=${styleMap({
        ...this.embedContainerStyle,
      })}
    >
      <affine-citation-card
        .icon=${this.icon$.value}
        .citationTitle=${this.title$.value}
        .citationIdentifier=${footnoteIdentifier}
        .citationState=${
          this._loading
            ? null
            : docStateLabel(this.std, this.model.props.pageId)
        }
        .active=${this.selected$.value}
        .onClickCallback=${this._handleClick}
        .onDoubleClickCallback=${this._handleDoubleClick}
      ></affine-citation-card>
    </div> `;
  };

  private readonly _renderEmbedView = () => {
    const linkedDoc = this._linkedDocument;
    const isDeleted = !linkedDoc || isDocTrashed(linkedDoc);
    const isLoading = this._loading;
    const isError = this.isError;
    const isEmpty = this._isDocEmpty() && this.isBannerEmpty;
    const inCanvas = matchModels(this.model.parent, [SurfaceBlockModel]);

    const cardClassMap = classMap({
      loading: isLoading,
      error: isError,
      deleted: isDeleted,
      empty: isEmpty,
      'banner-empty': this.isBannerEmpty,
      'note-empty': this.isNoteContentEmpty,
      'in-canvas': inCanvas,
      [this._cardStyle]: true,
      'comment-highlighted': this.isCommentHighlighted,
    });

    const theme = this.std.get(ThemeProvider).theme;
    const {
      LinkedDocDeletedBanner,
      LinkedDocEmptyBanner,
      SyncedDocErrorBanner,
    } = getEmbedLinkedDocIcons(theme, this._linkedDocMode, this._cardStyle);

    const icon = isError
      ? SyncedDocErrorIcon
      : isLoading
        ? LoadingIcon()
        : this.icon$.value;
    const title = isLoading
      ? translateKey(this.std, ...CHROME_LOADING)
      : this.title$;
    const state = isLoading
      ? null
      : docStateLabel(this.std, this.model.props.pageId);
    const description = this.model.props.description$;

    const showDefaultNoteContent = isError || isLoading || isDeleted || isEmpty;
    const defaultNoteContent = isError
      ? translateKey(this.std, ...LINKED_DOC_FAILED)
      : isLoading
        ? ''
        : !linkedDoc
          ? translateKey(this.std, ...LINKED_DOC_DELETED)
          : isEmpty && !isDeleted
            ? translateKey(this.std, ...LINKED_DOC_EMPTY_PREVIEW)
            : '';

    const dateText =
      this._cardStyle === 'cube'
        ? this._docUpdatedAt.toLocaleTimeString()
        : this._docUpdatedAt.toLocaleString();

    const showDefaultBanner = isError || isLoading || isDeleted || isEmpty;

    const defaultBanner = isError
      ? SyncedDocErrorBanner
      : isLoading
        ? LinkedDocEmptyBanner
        : isDeleted
          ? LinkedDocDeletedBanner
          : LinkedDocEmptyBanner;

    const hasDescriptionAlias = Boolean(description.value);

    return this.renderEmbed(
      () => html`
        <div
          class="affine-embed-linked-doc-block ${cardClassMap}"
          @click=${this._handleClick}
          @dblclick=${this._handleDoubleClick}
        >
          <div class="affine-embed-linked-doc-content">
            <div class="affine-embed-linked-doc-content-title">
              <div class="affine-embed-linked-doc-content-title-icon">
                ${icon}
              </div>

              <div class="affine-embed-linked-doc-content-title-text">
                ${title}
              </div>
              ${
                state
                  ? html`<span class="affine-embed-linked-doc-content-title-state"
                    >${state}</span
                  >`
                  : nothing
              }
            </div>

            ${when(
              hasDescriptionAlias,
              () =>
                html`<div class="affine-embed-linked-doc-content-note alias">
                  ${repeat(
                    (description.value ?? '').split('\n'),
                    text => html`<p>${text}</p>`
                  )}
                </div>`,
              () =>
                when(
                  showDefaultNoteContent,
                  () => html`
                    <div class="affine-embed-linked-doc-content-note default">
                      ${defaultNoteContent}
                    </div>
                  `,
                  () => html`
                    <div
                      class="affine-embed-linked-doc-content-note render"
                    ></div>
                  `
                )
            )}
            ${
              isError
                ? html`
                  <div class="affine-embed-linked-doc-card-content-reload">
                    <div
                      class="affine-embed-linked-doc-card-content-reload-button"
                      @click=${this.refreshData}
                    >
                      ${ResetIcon()}
                      <span>${translateKey(this.std, ...TOOLBAR_RELOAD)}</span>
                    </div>
                  </div>
                `
                : html`
                  <div class="affine-embed-linked-doc-content-date">
                    <span
                      >${translateKey(
                        this.std,
                        ...EMBED_DOC_UPDATED_LABEL
                      )}</span
                    >

                    <span>${dateText}</span>
                  </div>
                `
            }
          </div>

          ${
            showDefaultBanner
              ? html`
                <div class="affine-embed-linked-doc-banner default">
                  ${defaultBanner}
                </div>
              `
              : nothing
          }
        </div>
      `
    );
  };

  private readonly _trackCitationDeleteEvent = () => {
    // Check citation delete event
    this._disposables.add(
      this.std.store.slots.blockUpdated
        .pipe(
          filter(payload => {
            if (!payload.isLocal) return false;
            const { flavour, id, type } = payload;
            if (
              type !== 'delete' ||
              flavour !== this.model.flavour ||
              id !== this.model.id
            )
              return false;
            const { model } = payload;
            if (!this.citationService.isCitationModel(model)) return false;
            return true;
          })
        )
        .subscribe(() => {
          this.citationService.trackEvent('Delete');
        })
    );
  };

  override connectedCallback() {
    super.connectedCallback();
    this.disposables.add(() => releaseLinkedDocPreview(this));
    bindOpenDocGestures(this, {
      std: this.std,
      disposables: this.disposables,
      target: () => this.openTarget,
    });

    this._cardStyle = this.model.props.style;
    this._referenceToNode = referenceToNode(this.model.props);

    this._load().catch(e => {
      console.error(e);
      this.isError = true;
    });

    this.disposables.add(() => this._dropSource());
    // Followed, never kept (#746, ADR 0057): the linked document's default
    // store is its host's; the card attaches to it while it is open, lets it
    // go when the host releases it, and refreshes when it is opened again.
    if (this._sourceNow()) {
      this._setDocUpdatedAt();

      if (this._referenceToNode) {
        this._linkedDocMode = this.model.props.params?.mode ?? 'page';
      } else {
        const docMode = this.std.get(DocModeProvider);
        this._linkedDocMode = docMode.getPrimaryMode(this.model.props.pageId);
        this.disposables.add(
          docMode.onPrimaryModeChange(mode => {
            this._linkedDocMode = mode;
          }, this.model.props.pageId)
        );
      }
    }

    this.disposables.add(
      this.model.propsUpdated.subscribe(({ key }) => {
        if (key === 'style') {
          this._cardStyle = this.model.props.style;
        }
        if (key === 'pageId' || key === 'style') {
          this._load().catch(e => {
            console.error(e);
            this.isError = true;
          });
        }
      })
    );

    // Subscribed whether or not the doc exists right now: the doc list is also
    // what tells the card that its target was trashed, restored or recreated.
    this.disposables.add(
      this.store.workspace.slots.docListUpdated.subscribe(() => {
        this._setDocUpdatedAt();
        this.refreshData();
      })
    );

    this._trackCitationDeleteEvent();
  }

  getInitialState(): {
    loading?: boolean;
    isError?: boolean;
    isNoteContentEmpty?: boolean;
    isBannerEmpty?: boolean;
  } {
    return {};
  }

  override renderBlock() {
    return this.isCitation
      ? this._renderCitationView()
      : this._renderEmbedView();
  }

  override updated() {
    if (this.readonly) {
      return;
    }
    // update card style when linked doc deleted
    const linkedDoc = this._linkedDocument;
    const { xywh, style } = this.model.props;
    const bound = Bound.deserialize(xywh);
    if (linkedDoc && style === 'horizontalThin') {
      bound.w = EMBED_CARD_WIDTH.horizontal;
      bound.h = EMBED_CARD_HEIGHT.horizontal;
      this.store.withoutTransact(() => {
        this.store.updateBlock(this.model, {
          xywh: bound.serialize(),
          style: 'horizontal',
        });
      });
    } else if (!linkedDoc && style === 'horizontal') {
      bound.w = EMBED_CARD_WIDTH.horizontalThin;
      bound.h = EMBED_CARD_HEIGHT.horizontalThin;
      this.store.withoutTransact(() => {
        this.store.updateBlock(this.model, {
          xywh: bound.serialize(),
          style: 'horizontalThin',
        });
      });
    }
  }

  @state()
  private accessor _docUpdatedAt: Date = new Date();

  @state()
  private accessor _linkedDocMode: DocMode = 'page';

  @state()
  private accessor _loading = false;

  // reference to block/element
  @state()
  private accessor _referenceToNode = false;

  @property({ attribute: false })
  accessor isBannerEmpty = false;

  @property({ attribute: false })
  accessor isError = false;

  @property({ attribute: false })
  accessor isNoteContentEmpty = false;

  @queryAsync('.affine-embed-linked-doc-content-note.render')
  accessor noteContainer!: Promise<HTMLDivElement | null>;
}
