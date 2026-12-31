import { bindOpenDocGestures } from '@labre/affine-components/open-doc-dropdown-menu';
import { RefNodeSlotsProvider } from '@labre/affine-inline-reference';
import {
  type OpenDocMode,
  asksOpenDocMode,
  ParseDocUrlProvider,
  DOC_UNTITLED,
  translateKey,
} from '@labre/affine-shared/services';
import {
  isSafeLinkUrl,
  isValidUrl,
  normalizeUrl,
  stopPropagation,
} from '@labre/affine-shared/utils';
import {
  BaseCellRenderer,
  createFromBaseCellRenderer,
  createIcon,
} from '@labre/affine-database-engine';
import { EditIcon } from '@blocksuite/icons/lit';
import { computed } from '@preact/signals-core';
import { html, nothing, type PropertyValues } from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';

import { EditorHostKey } from '../../context/host-context.js';
import {
  inlineLinkNodeStyle,
  linkCellStyle,
  linkContainerStyle,
  linkedDocStyle,
  linkEditingStyle,
  linkIconContainerStyle,
  linkIconStyle,
  normalTextStyle,
  showLinkIconStyle,
} from './cell-renderer-css.js';
import { linkPropertyModelConfig } from './define.js';

export class LinkCell extends BaseCellRenderer<string, string> {
  protected override firstUpdated(_changedProperties: PropertyValues) {
    super.firstUpdated(_changedProperties);
    this.classList.add(linkCellStyle);
  }

  private readonly _onEdit = (e: Event) => {
    e.stopPropagation();
    this.selectCurrentCell(true);
    this.selectCurrentCell(true);
  };

  private readonly _focusEnd = () => {
    const ele = this._container.value;
    if (!ele) {
      return;
    }
    const end = ele?.value.length;
    ele?.focus();
    ele?.setSelectionRange(end, end);
  };

  private readonly _onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.isComposing) {
      this.selectCurrentCell(false);
    }
  };

  protected override editedValue() {
    const input = this._container.value;
    if (!input) return undefined;
    const text = input.value;
    // As stored: an address with no scheme is not rewritten.
    const stored = this.committedValue;
    if (text === (stored ?? '')) return { value: stored };
    if (isValidUrl(text)) return { value: normalizeUrl(text) };
    // Left on purpose, a text that is no address is kept as text; otherwise
    // it is half an address.
    return { value: text, unfinished: text !== '' };
  }

  override connectedCallback() {
    super.connectedCallback();
    const { std } = this;
    if (!std) return;
    bindOpenDocGestures(this, {
      std,
      disposables: this.disposables,
      target: ({ target }) => {
        const pageId = this.docId$.value;
        return pageId &&
          target instanceof Element &&
          target.closest(`.${linkedDocStyle}`)
          ? { pageId, open: (mode, event) => this.openDoc(event, mode) }
          : null;
      },
    });
  }

  openDoc = (e?: MouseEvent, openMode?: OpenDocMode) => {
    const { std } = this;
    // A click that names a mode is `bindOpenDocGestures`'s.
    if (!openMode && std && asksOpenDocMode(std, e)) return;
    e?.stopPropagation();
    if (!this.docId$.value) {
      return;
    }
    if (!std) {
      return;
    }

    std.getOptional(RefNodeSlotsProvider)?.docLinkClicked.next({
      pageId: this.docId$.value,
      ...(openMode && { openMode, event: e }),
      host: std.host,
    });
  };

  get std() {
    const host = this.view.serviceGet(EditorHostKey);
    return host?.std;
  }

  docId$ = computed(() => {
    if (!this.value || !isValidUrl(this.value)) {
      return;
    }
    return this.parseDocUrl(this.value)?.docId;
  });

  private readonly _container = createRef<HTMLInputElement>();

  override afterEnterEditingMode() {
    this._focusEnd();
  }

  parseDocUrl(url: string) {
    return this.std?.getOptional(ParseDocUrlProvider)?.parseDocUrl(url);
  }

  docName$ = computed(() => {
    const title =
      this.docId$.value &&
      this.std?.workspace.getDoc(this.docId$.value)?.meta?.title;
    if (title == null) {
      return;
    }
    return (
      title ||
      (this.std ? translateKey(this.std, ...DOC_UNTITLED) : DOC_UNTITLED[1])
    );
  });

  renderLink() {
    const linkText = this.value ?? '';
    const docName = this.docName$.value;
    const isDoc = !!docName;
    const isLink = !!linkText;
    const hasLink = isDoc || isLink;
    return html`
      <div>
        <div class="${linkContainerStyle}">
          ${
            isDoc
              ? html`<span class="${linkedDocStyle}" data-open-doc @click="${(e: MouseEvent) => this.openDoc(e)}"
                >${docName}</span
              >`
              : isValidUrl(linkText) && isSafeLinkUrl(linkText)
                ? html`<a
                  data-testid="property-link-a"
                  class="${inlineLinkNodeStyle}"
                  href="${linkText}"
                  rel="noopener noreferrer"
                  target="_blank"
                  >${linkText}</a
                >`
                : html`<span class="${normalTextStyle}">${linkText}</span>`
          }
        </div>
        ${
          hasLink
            ? html` <div class="${linkIconContainerStyle} ${showLinkIconStyle}">
              <div
                class="${linkIconStyle}"
                data-testid="edit-link-button"
                @click="${this._onEdit}"
              >
                ${EditIcon()}
              </div>
            </div>`
            : nothing
        }
      </div>
    `;
  }

  override render() {
    if (this.isEditing$.value) {
      return html`<input
        class="${linkEditingStyle} link"
        ${ref(this._container)}
        .value="${this.openedValue ?? ''}"
        @keydown="${this._onKeydown}"
        @pointerdown="${stopPropagation}"
      />`;
    } else {
      return this.renderLink();
    }
  }
}

export const linkColumnConfig = linkPropertyModelConfig.createPropertyMeta({
  icon: createIcon('LinkIcon'),
  cellRenderer: {
    view: createFromBaseCellRenderer(LinkCell),
  },
});
