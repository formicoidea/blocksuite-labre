import { whenHover } from '@labre/affine-components/hover';
import { bindOpenDocGestures } from '@labre/affine-components/open-doc-dropdown-menu';
import { RefNodeSlotsProvider } from '@labre/affine-inline-reference';
import type { ReferenceInfo } from '@labre/affine-model';
import {
  asksOpenDocMode,
  type OpenDocMode,
  type OpenDocTarget,
  ParseDocUrlProvider,
  ToolbarRegistryIdentifier,
} from '@labre/affine-shared/services';
import { affineTextStyles } from '@labre/affine-shared/styles';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import { isSafeLinkUrl, normalizeUrl } from '@labre/affine-shared/utils';
import { type StyleInfo, styleMap, WithDisposable } from '@labre/global/lit';
import type { BlockComponent, BlockStdScope } from '@labre/std';
import { BLOCK_ID_ATTR, ShadowlessElement } from '@labre/std';
import {
  INLINE_ROOT_ATTR,
  type InlineRootElement,
  ZERO_WIDTH_FOR_EMPTY_LINE,
} from '@labre/std/inline';
import type { DeltaInsert } from '@labre/store';
import { css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';

export class AffineLink extends WithDisposable(ShadowlessElement) {
  static override styles = css`
    affine-link a:hover [data-v-text='true'] {
      text-decoration: underline;
    }
  `;

  // The link has been identified.
  private _identified: boolean = false;

  // see https://github.com/toeverything/AFFiNE/issues/1540
  private readonly _onMouseUp = () => {
    const anchorElement = this.querySelector('a');
    if (!anchorElement || !anchorElement.isContentEditable) return;
    anchorElement.contentEditable = 'false';
    setTimeout(() => {
      anchorElement.removeAttribute('contenteditable');
    }, 0);
  };

  private _referenceInfo: ReferenceInfo | null = null;

  /** The page of an internal link, `null` for a web address. */
  private _internalPage() {
    if (!this._identified) {
      this._identified = true;
      this._identify();
    }
    return this._referenceInfo;
  }

  /** The page this link leads to, `null` for a web address. */
  get openTarget(): OpenDocTarget | null {
    const page = this._internalPage();
    return (
      page && {
        pageId: page.pageId,
        open: (openMode, event) => this.openLink(event, openMode),
      }
    );
  }

  private readonly _onClick = (event: MouseEvent) => {
    // `auxclick` is also the right button's.
    if (event.button > 1) return;
    if (!asksOpenDocMode(this.std, event)) this.openLink(event);
  };

  openLink = (e?: MouseEvent, openMode?: OpenDocMode) => {
    const referenceInfo = this._internalPage();
    if (!referenceInfo) return;

    const refNodeSlotsProvider = this.std.getOptional(RefNodeSlotsProvider);
    if (!refNodeSlotsProvider) return;

    e?.preventDefault();

    refNodeSlotsProvider.docLinkClicked.next({
      ...referenceInfo,
      openMode: openMode ?? (e?.button === 1 ? 'open-in-new-tab' : undefined),
      host: this.std.host,
    });
  };

  _whenHover = whenHover(
    hovered => {
      const message$ = this.std.get(ToolbarRegistryIdentifier).message$;

      if (hovered) {
        message$.value = {
          flavour: 'affine:link',
          element: this,
          setFloating: this._whenHover.setFloating,
        };
        return;
      }

      // Clears previous bindings
      message$.value = null;
      this._whenHover.setFloating();
    },
    { enterDelay: 500 }
  );

  /**
   * Opens this link's toolbar without a hover, as a proposal (see
   * `proposeLinkViews`). The toolbar keeps the hover contract once the pointer
   * enters it; until then any key or press outside it closes it, so the
   * proposal never outlives the next gesture.
   */
  proposeViews() {
    const message$ = this.std.get(ToolbarRegistryIdentifier).message$;
    let floating: Element | undefined;
    const controller = new AbortController();
    const close = (event: Event) => {
      if (floating && event.composedPath().includes(floating)) return;
      controller.abort();
      if (message$.peek()?.element === this) message$.value = null;
    };
    const options = { capture: true, signal: controller.signal };
    document.addEventListener('keydown', close, options);
    document.addEventListener('pointerdown', close, options);
    this._disposables.add(() => controller.abort());

    message$.value = {
      flavour: 'affine:link',
      element: this,
      setFloating: element => {
        floating = element;
        this._whenHover.setFloating(element);
      },
    };
    // Subscribed after the write: `subscribe` calls back at once with the
    // current value, which must already be this proposal.
    const unsubscribe = message$.subscribe(message => {
      if (message?.element !== this) controller.abort();
    });
    controller.signal.addEventListener('abort', unsubscribe);
  }

  override connectedCallback() {
    super.connectedCallback();

    this._whenHover.setReference(this);

    bindOpenDocGestures(this, {
      std: this.std,
      disposables: this._disposables,
      target: () => this.openTarget,
      focused: () => {
        const selection = document.getSelection();
        return !!selection?.isCollapsed && this.contains(selection.anchorNode);
      },
    });

    const message$ = this.std.get(ToolbarRegistryIdentifier).message$;

    this._disposables.add(() => {
      if (message$?.value) {
        message$.value = null;
      }
      this._whenHover.dispose();
    });
  }

  // Workaround for links not working in contenteditable div
  // see also https://stackoverflow.com/questions/12059211/how-to-make-clickable-anchor-in-contenteditable-div
  //
  // Note: We cannot use JS to directly open a new page as this may be blocked by the browser.
  //
  // Please also note that when readonly mode active,
  // this workaround is not necessary and links work normally.
  get block() {
    if (!this.inlineEditor?.rootElement) return null;
    const block = this.inlineEditor.rootElement.closest<BlockComponent>(
      `[${BLOCK_ID_ATTR}]`
    );
    return block;
  }

  get inlineEditor() {
    const inlineRoot = this.closest<InlineRootElement<AffineTextAttributes>>(
      `[${INLINE_ROOT_ATTR}]`
    );
    return inlineRoot?.inlineEditor;
  }

  get link() {
    return normalizeUrl(this.delta.attributes?.link ?? '');
  }

  get selfInlineRange() {
    const selfInlineRange = this.inlineEditor?.getInlineRangeFromElement(this);
    return selfInlineRange;
  }

  // Identify if url is an internal link
  private _identify() {
    const link = this.link;
    if (!link) return;

    const result = this.std.getOptional(ParseDocUrlProvider)?.parseDocUrl(link);
    if (!result) return;

    const { docId: pageId, ...params } = result;

    this._referenceInfo = { pageId, params };
  }

  private _renderLink(style: StyleInfo) {
    const { link } = this;
    // A stored link may come from an imported or shared document: a refused
    // scheme keeps its text but gets no href, so a click navigates nowhere.
    return html`<a
      href=${isSafeLinkUrl(link) ? link : nothing}
      rel="noopener noreferrer"
      target="_blank"
      style=${styleMap(style)}
      @click=${this._onClick}
      @auxclick=${this._onClick}
      @mouseup=${this._onMouseUp}
      ><v-text .str=${this.delta.insert}></v-text
    ></a>`;
  }

  override render() {
    // No `text-decoration` here on purpose: this object is the OVERRIDE handed
    // to `affineTextStyles`, and it is spread last, so any decoration it names
    // would silently erase the one computed from `strike` / `underline`.
    // A plain link still shows none — `affineTextStyles` defaults to 'none'.
    const linkStyle = {
      color: 'var(--affine-link-color)',
      fill: 'var(--affine-link-color)',
      cursor: 'pointer',
    };

    if (this.delta.attributes && this.delta.attributes?.code) {
      const codeStyle = affineTextStyles(this.delta.attributes);
      return html`<code style=${styleMap(codeStyle)}>
        ${this._renderLink(linkStyle)}
      </code>`;
    }

    const style = this.delta.attributes
      ? affineTextStyles(this.delta.attributes, linkStyle)
      : {};

    return this._renderLink(style);
  }

  @property({ type: Object })
  accessor delta: DeltaInsert<AffineTextAttributes> = {
    insert: ZERO_WIDTH_FOR_EMPTY_LINE,
  };

  @property({ attribute: false })
  accessor std!: BlockStdScope;
}
