import { applyCreationLayer, sourceLayerOf } from '@labre/affine-block-surface';
import {
  BookmarkStyles,
  type EmbedIframeBlockModel,
} from '@labre/affine-model';
import {
  EMBED_CARD_HEIGHT,
  EMBED_CARD_WIDTH,
} from '@labre/affine-shared/consts';
import {
  EmbedIframeService,
  NotificationProvider,
  translateKey,
} from '@labre/affine-shared/services';
import { isValidUrl, stopPropagation } from '@labre/affine-shared/utils';
import { Bound } from '@labre/global/gfx';
import { WithDisposable } from '@labre/global/lit';
import { noop } from '@labre/global/utils';
import {
  BlockSelection,
  type BlockStdScope,
  SurfaceSelection,
} from '@labre/std';
import { LitElement } from 'lit';
import { property, query, state } from 'lit/decorators.js';

import {
  EMBED_IFRAME_CREATION_ERROR_FALLBACK,
  EMBED_IFRAME_CREATION_ERROR_TITLE,
  EMBED_IFRAME_INVALID_URL_MESSAGE,
  EMBED_IFRAME_INVALID_URL_TITLE,
} from '../../translations';

/** The input sits outside the host, so its focus turned the editor's keys off. */
function selectBlock(std: BlockStdScope, blockId: string, inSurface: boolean) {
  std.event.active = true;
  if (inSurface) {
    std.selection.setGroup('gfx', [
      std.selection.create(SurfaceSelection, blockId, [blockId], false),
    ]);
  } else {
    std.selection.setGroup('note', [
      std.selection.create(BlockSelection, { blockId }),
    ]);
  }
}

export class EmbedIframeLinkInputBase extends WithDisposable(LitElement) {
  // this method is used to track the event when the user inputs the link
  // it should be overridden by the subclass
  protected track(status: 'success' | 'failure') {
    noop(status);
  }

  protected isInputEmpty() {
    return this._linkInputValue.trim() === '';
  }

  protected tryToAddBookmark(url: string) {
    if (!isValidUrl(url)) {
      this.notificationService?.notify({
        title: translateKey(this.std, ...EMBED_IFRAME_INVALID_URL_TITLE),
        message: translateKey(this.std, ...EMBED_IFRAME_INVALID_URL_MESSAGE),
        accent: 'error',
        onClose: function (): void {},
      });
      return;
    }

    const { model } = this;
    const { parent } = model;
    const index = parent?.children.indexOf(model);
    const flavour = 'affine:bookmark';

    const props: Record<string, unknown> = { url };
    if (this.inSurface) {
      // The card takes the iframe's place on the canvas (#883): its position
      // at the card's size, its depth, its layer and its shared hide, as the
      // toolbar's "card view" does (ADR 0031 §6).
      const style = BookmarkStyles[1];
      const bound = Bound.deserialize(model.xywh);
      bound.w = EMBED_CARD_WIDTH[style];
      bound.h = EMBED_CARD_HEIGHT[style];
      props.style = style;
      props.xywh = bound.serialize();
      props.index = model.index;
      props.layer = sourceLayerOf(model);
      applyCreationLayer(this.std, props);
      if (model.props.hiddenForEveryone) props.hiddenForEveryone = true;
    }

    this.store.transact(() => {
      const blockId = this.store.addBlock(flavour, props, parent, index);
      this.store.deleteBlock(model);
      selectBlock(this.std, blockId, this.inSurface);
    });

    this.abortController?.abort();
  }

  protected async onConfirm() {
    if (this.isInputEmpty()) {
      return;
    }

    try {
      const embedIframeService = this.std.get(EmbedIframeService);
      if (!embedIframeService) {
        console.error('iframe EmbedIframeService not found');
        this.track('failure');
        return;
      }

      const url = this._linkInputValue;
      const canEmbed = embedIframeService.canEmbed(url);

      if (!canEmbed) {
        console.log('iframe can not be embedded, add as a bookmark', url);
        this.tryToAddBookmark(url);
        return;
      }

      this.store.updateBlock(this.model, {
        url: this._linkInputValue,
        iframeUrl: '',
        title: '',
        description: '',
      });
      selectBlock(this.std, this.model.id, this.inSurface);
      this.track('success');
    } catch (error) {
      this.track('failure');
      this.notificationService?.notify({
        title: translateKey(this.std, ...EMBED_IFRAME_CREATION_ERROR_TITLE),
        message:
          error instanceof Error
            ? error.message
            : translateKey(this.std, ...EMBED_IFRAME_CREATION_ERROR_FALLBACK),
        accent: 'error',
        onClose: function (): void {},
      });
    } finally {
      this.abortController?.abort();
    }
  }

  protected handleInput = (e: InputEvent) => {
    const target = e.target as HTMLInputElement;
    this._linkInputValue = target.value;
  };

  protected handleKeyDown = async (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      await this.onConfirm();
    }
    if (e.key === 'Escape') {
      this.abortController?.abort();
      selectBlock(this.std, this.model.id, this.inSurface);
    }
  };

  override connectedCallback() {
    super.connectedCallback();
    this.updateComplete
      .then(() => {
        requestAnimationFrame(() => {
          this.input.focus();
        });
      })
      .catch(console.error);
    this.disposables.addFromEvent(this, 'cut', stopPropagation);
    this.disposables.addFromEvent(this, 'copy', stopPropagation);
    this.disposables.addFromEvent(this, 'paste', stopPropagation);
    this.disposables.addFromEvent(this, 'pointerdown', stopPropagation);
  }

  get store() {
    return this.model.store;
  }

  get notificationService() {
    return this.std.getOptional(NotificationProvider);
  }

  @state()
  protected accessor _linkInputValue = '';

  @query('input')
  accessor input!: HTMLInputElement;

  @property({ attribute: false })
  accessor model!: EmbedIframeBlockModel;

  @property({ attribute: false })
  accessor std!: BlockStdScope;

  @property({ attribute: false })
  accessor abortController: AbortController | undefined = undefined;

  @property({ attribute: false })
  accessor inSurface = false;
}
