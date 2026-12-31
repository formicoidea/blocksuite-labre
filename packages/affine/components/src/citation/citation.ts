import { ImageProxyService } from '@labre/affine-shared/adapters';
import { translateKey } from '@labre/affine-shared/services';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import type { BlockStdScope } from '@labre/std';
import { stdContext } from '@labre/std';
import { baseTheme } from '@toeverything/theme';
import { consume } from '@lit/context';
import {
  css,
  html,
  LitElement,
  nothing,
  type TemplateResult,
  unsafeCSS,
} from 'lit';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import { FAVICON_ALT } from '../translations.js';

export class CitationCard extends SignalWatcher(WithDisposable(LitElement)) {
  @consume({ context: stdContext })
  accessor std!: BlockStdScope;

  static override styles = css`
    .citation-container {
      width: 100%;
      box-sizing: border-box;
      border-radius: 8px;
      display: flex;
      gap: 2px;
      flex-direction: column;
      align-items: flex-start;
      align-self: stretch;
      padding: 4px 8px;
      background-color: ${unsafeCSSVarV2('layer/background/primary')};
      border: 0.5px solid ${unsafeCSSVarV2('layer/insideBorder/border')};
      font-family: ${unsafeCSS(baseTheme.fontSansFamily)};
      cursor: pointer;
    }

    .citation-header {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      box-sizing: border-box;

      .citation-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 16px;
        width: 16px;
        color: ${unsafeCSSVarV2('icon/primary')};
        border-radius: 4px;

        svg,
        img {
          width: 16px;
          height: 16px;
          fill: ${unsafeCSSVarV2('icon/primary')};
        }
      }

      .citation-title {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        text-align: left;
        line-height: 22px;
        color: ${unsafeCSSVarV2('text/primary')};
        font-size: var(--affine-font-sm);
        font-weight: 500;
      }

      /* Says why the page cannot be read; the words carry it, not the colour. */
      .citation-state {
        flex: none;
        padding: 0 4px;
        border-radius: 4px;
        background: var(--affine-background-tertiary-color);
        color: ${unsafeCSSVarV2('text/primary')};
        font-size: var(--affine-font-xs);
        line-height: 20px;
        white-space: nowrap;
      }

      .citation-identifier {
        display: flex;
        width: 14px;
        height: 14px;
        justify-content: center;
        align-items: center;
        border-radius: 36px;
        background: ${unsafeCSSVarV2('block/footnote/numberBg')};
        color: ${unsafeCSSVarV2('text/primary')};
        text-align: center;
        font-size: 10px;
        font-style: normal;
        font-weight: 400;
        line-height: 22px; /* 220% */
        transition: background-color 0.3s ease-in-out;
      }
    }

    .citation-container:hover .citation-identifier,
    .citation-identifier.active {
      background: ${unsafeCSSVarV2('button/primary')};
      color: ${unsafeCSSVarV2('button/pureWhiteText')};
    }

    .citation-content {
      width: 100%;
      box-sizing: border-box;
      overflow: hidden;
      color: ${unsafeCSSVarV2('text/primary')};
      font-feature-settings:
        'liga' off,
        'clig' off;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: var(--affine-font-xs);
      font-style: normal;
      font-weight: 400;
      line-height: 20px; /* 166.667% */
    }
  `;

  private readonly _IconTemplate = (icon: TemplateResult | string) => {
    if (typeof icon === 'string') {
      const alt = this.std
        ? translateKey(this.std, ...FAVICON_ALT)
        : FAVICON_ALT[1];
      // A string icon may come through the image proxy (a bookmark's favicon):
      // only then is it loaded with `crossorigin` (#844).
      const crossOrigin = this.std
        ?.getOptional(ImageProxyService)
        ?.crossOriginOf(icon);
      return html`<img
        src="${icon}"
        alt="${alt}"
        crossorigin=${ifDefined(crossOrigin)}
      />`;
    }
    return icon;
  };

  override render() {
    const citationIdentifierClasses = classMap({
      'citation-identifier': true,
      active: this.active,
    });
    return html`
      <div
        class="citation-container"
        @click=${this.onClickCallback}
        @dblclick=${this.onDoubleClickCallback}
      >
        <div class="citation-header">
          ${
            this.icon
              ? html`<div class="citation-icon">
                ${this._IconTemplate(this.icon)}
              </div>`
              : nothing
          }
          <div class="citation-title">${this.citationTitle}</div>
          ${
            this.citationState
              ? html`<span class="citation-state">${this.citationState}</span>`
              : nothing
          }
          <div class=${citationIdentifierClasses}>
            ${this.citationIdentifier}
          </div>
        </div>
        ${
          this.citationContent
            ? html`<div class="citation-content">${this.citationContent}</div>`
            : nothing
        }
      </div>
    `;
  }

  @property({ attribute: false })
  accessor icon: TemplateResult | string | undefined = undefined;

  @property({ attribute: false })
  accessor citationTitle: string = '';

  @property({ attribute: false })
  accessor citationContent: string | undefined = undefined;

  /** What the source is when it cannot be read, already translated. */
  @property({ attribute: false })
  accessor citationState: string | null = null;

  @property({ attribute: false })
  accessor citationIdentifier: string = '';

  @property({ attribute: false })
  accessor onClickCallback: ((e: MouseEvent) => void) | undefined = undefined;

  @property({ attribute: false })
  accessor onDoubleClickCallback: ((e: MouseEvent) => void) | undefined =
    undefined;

  @property({ attribute: false })
  accessor active: boolean = false;
}
