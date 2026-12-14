import { DefaultTool } from '@labre/affine-block-surface';
import { EmptyTool } from '@labre/affine-gfx-pointer';
import { translateKey } from '@labre/affine-shared/services';
import {
  armedArtefact,
  EdgelessToolbarToolMixin,
} from '@labre/affine-widget-edgeless-toolbar';
import { SignalWatcher } from '@labre/global/lit';
import { css, html, LitElement } from 'lit';

import { cynefinToolbarIcon } from './icons';

/** Main toolbar button that opens the combined Cynefin / Estuarine sub-menu. */
export class EdgelessCynefinEstuarineSeniorButton extends EdgelessToolbarToolMixin(
  SignalWatcher(LitElement)
) {
  static override styles = css`
    :host,
    .ce-button {
      display: block;
      width: 100%;
      height: 100%;
    }
    .ce-root {
      width: 100%;
      height: 64px;
      position: relative;
      overflow: hidden;
      cursor: pointer;
      /* no double-tap-zoom / 300ms tap delay on touch screens */
      touch-action: manipulation;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }
    .ce-card {
      --y: -4px;
      --s: 1;
      position: absolute;
      bottom: 0;
      width: 54px;
      height: 54px;
      transform: translateY(var(--y)) scale(var(--s));
      transition: transform 0.3s ease;
    }
    .ce-card svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .ce-root:hover .ce-card,
    .ce-root:active .ce-card {
      --y: -10px;
      --s: 1.07;
    }
  `;

  override enableActiveBackground = true;

  override type = EmptyTool;

  private _toggleMenu() {
    if (this.popper) {
      this.popper.dispose();
      this.popper = null;
      return;
    }
    this.setEdgelessTool(DefaultTool);
    const menu = this.createPopper('edgeless-cynefin-estuarine-menu', this);
    menu.element.edgeless = this.edgeless;
  }

  /** Lit while one of THIS framework's artefacts is armed. See the Wardley one. */
  private get _armed() {
    return armedArtefact(this.gfx)?.owner === 'cynefin-estuarine';
  }

  override render() {
    return html`<edgeless-toolbar-button
      class="ce-button"
      .tooltip=${
        this.popper
          ? ''
          : translateKey(
              this.edgeless.std,
              'com.labre.framework.cynefin-estuarine',
              'Cynefin / Estuarine'
            )
      }
      .tooltipOffset=${4}
      .active=${!!this.popper || this._armed}
      @click=${this._toggleMenu}
    >
      <div class="ce-root">
        <div class="ce-card">${cynefinToolbarIcon}</div>
      </div>
    </edgeless-toolbar-button>`;
  }
}
