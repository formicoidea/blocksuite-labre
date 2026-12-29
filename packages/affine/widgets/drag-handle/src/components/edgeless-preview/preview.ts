import {
  type ChromeWording,
  translateKey,
} from '@labre/affine-shared/services';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import {
  EmbedIcon,
  FrameIcon,
  ImageIcon,
  PageIcon,
  ShapeIcon,
} from '@blocksuite/icons/lit';
import type { BlockStdScope } from '@labre/std';
import { css, html, LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from '@labre/global/lit';

import {
  DRAG_PREVIEW_EMBED,
  DRAG_PREVIEW_FRAME,
  DRAG_PREVIEW_GENERIC,
  DRAG_PREVIEW_IMAGE,
  DRAG_PREVIEW_NOTE,
  DRAG_PREVIEW_SHAPE,
} from '../../translations.js';

const BLOCK_PREVIEW_ICON_MAP: Record<
  string,
  {
    icon: typeof ShapeIcon;
    wording: ChromeWording;
  }
> = {
  shape: {
    icon: ShapeIcon,
    wording: DRAG_PREVIEW_SHAPE,
  },
  'affine:image': {
    icon: ImageIcon,
    wording: DRAG_PREVIEW_IMAGE,
  },
  'affine:note': {
    icon: PageIcon,
    wording: DRAG_PREVIEW_NOTE,
  },
  'affine:frame': {
    icon: FrameIcon,
    wording: DRAG_PREVIEW_FRAME,
  },
  'affine:embed-': {
    icon: EmbedIcon,
    wording: DRAG_PREVIEW_EMBED,
  },
};

declare global {
  interface HTMLElementTagNameMap {
    'edgeless-dnd-preview-element': EdgelessDndPreviewElement;
  }
}

export const EDGELESS_DND_PREVIEW_ELEMENT = 'edgeless-dnd-preview-element';

export class EdgelessDndPreviewElement extends LitElement {
  static override styles = css`
    .edgeless-dnd-preview-container {
      position: relative;
      padding: 12px;
      width: 264px;
      height: 80px;
    }

    .edgeless-dnd-preview-block {
      display: flex;
      position: absolute;

      width: 234px;

      align-items: flex-start;
      box-sizing: border-box;

      border-radius: 8px;
      background-color: ${unsafeCSSVarV2(
        'layer/background/overlayPanel',
        '#FBFBFC'
      )};

      padding: 8px 20px;
      gap: 8px;

      transform-origin: center;

      font-family: var(--affine-font-family);
      box-shadow: 0px 0px 0px 0.5px var(--affine-border-color) inset;
    }

    .edgeless-dnd-preview-block > svg {
      color: ${unsafeCSSVarV2('icon/primary', '#77757D')};
    }

    .edgeless-dnd-preview-block > .text {
      color: ${unsafeCSSVarV2('text/primary', '#121212')};
      font-size: 14px;
      line-height: 24px;
    }
  `;

  @property({ type: Array })
  accessor elementTypes: {
    type: string;
  }[] = [];

  /** Set by the caller that has one (`preview-helper.ts`) — optional so this
   * element still renders (in English) when created with none. */
  @property({ attribute: false })
  accessor std: BlockStdScope | undefined = undefined;

  private _getPreviewIcon(type: string) {
    if (BLOCK_PREVIEW_ICON_MAP[type]) {
      return BLOCK_PREVIEW_ICON_MAP[type];
    }

    if (type.startsWith('affine:embed-')) {
      return BLOCK_PREVIEW_ICON_MAP['affine:embed-'];
    }

    return {
      icon: ShapeIcon,
      wording: DRAG_PREVIEW_GENERIC,
    };
  }

  override render() {
    const blocks = repeat(this.elementTypes.slice(0, 3), ({ type }, index) => {
      const { icon, wording } = this._getPreviewIcon(type);
      const name = this.std ? translateKey(this.std, ...wording) : wording[1];

      return html`<div
        class="edgeless-dnd-preview-block"
        style=${styleMap({
          transform: `rotate(${index * -2}deg)`,
          zIndex: 3 - index,
        })}
      >
        ${icon({ width: '24px', height: '24px' })}
        <span class="text">${name}</span>
      </div>`;
    });

    return html`<div class="edgeless-dnd-preview-container">${blocks}</div>`;
  }
}
