import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { html, nothing } from 'lit';

import {
  type DataViewWidgetProps,
  defineUniComponent,
} from '../../core/index.js';
import {
  createDefaultShowQuickSettingBar,
  ShowQuickSettingBarKey,
} from './context.js';
import { renderFilterBar } from './filter/index.js';
import { renderSortBar } from './sort/index.js';
import { wordingFrom } from '../../core/utils/wording.js';
import { focusAsBeforeOnPress, keepKeysInBar } from '../tools/keyboard.js';

export const widgetQuickSettingBar = defineUniComponent(
  (props: DataViewWidgetProps, _expose, host: HTMLElement) => {
    const view = props.dataViewLogic.view;
    const barList = [
      renderSortBar(props, wordingFrom(host)),
      renderFilterBar(props),
    ].filter(Boolean);
    // The same rule on a phone since its toolbar has the filter and sort
    // buttons (P7): up to 0.54 the bar stood there on every phone, empty but
    // for "+ Add filter", as the only way to filter.
    if (
      !view.serviceGetOrCreate(
        ShowQuickSettingBarKey,
        createDefaultShowQuickSettingBar
      ).value[view.id]
    ) {
      return html``;
    }
    if (!barList.length) {
      return html``;
    }
    // Its chips are in the tab order (#678's follow-up): the bar takes the
    // keys of its own model, and only in keyboard mode (`keyboard.ts`).
    return html` <div
      style="display: flex;margin-top: 8px;align-items: center;width: 100%;gap:8px"
      @keydown="${keepKeysInBar}"
      @pointerdown="${focusAsBeforeOnPress}"
    >
      ${barList.map((bar, index) => {
        return html`
          ${
            index !== 0
              ? html` <div
                style="width: 1px;height:27px;background-color: ${unsafeCSSVarV2(
                  'layer/insideBorder/border'
                )}"
              ></div>`
              : nothing
          }
          ${bar}
        `;
      })}
    </div>`;
  }
);
