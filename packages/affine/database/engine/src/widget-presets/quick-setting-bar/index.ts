import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { UndoIcon } from '@blocksuite/icons/lit';
import {
  DATA_VIEW_CRITERIA_SAVE,
  DATA_VIEW_CRITERIA_RESET,
  DATA_VIEW_CRITERIA_CONFLICT,
} from '../../translations.js';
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

// Native buttons dispatch their own click. Keep Enter/Space away from a
// selected cell, including the key repeat, without simulating another click.
function keepActionKey(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.stopPropagation();
  if (event.repeat) event.preventDefault();
}

function restoreActionFocus(
  host: HTMLElement,
  dirty: boolean,
  allowed: boolean
) {
  const active = host.ownerDocument.activeElement;
  if (
    !active ||
    !host.contains(active) ||
    !active.closest('.dv-criteria-actions')
  )
    return;
  if (
    dirty &&
    (allowed || !active.classList.contains('labre-save-view-for-everyone'))
  )
    return;
  const root =
    host.closest('affine-data-view-renderer') ??
    host.closest('uni-lit')?.parentElement;
  requestAnimationFrame(() => {
    if (!root?.isConnected || active.isConnected) return;
    if (document.activeElement && document.activeElement !== document.body)
      return;
    const target =
      host.querySelector<HTMLElement>('.dv-criteria-actions button') ??
      root.querySelector<HTMLElement>(
        '[data-testid="dv-tools-filter"],[data-testid="dv-tools-sort"],[data-view-focus-fallback]'
      );
    target?.focus();
  });
}

export const widgetQuickSettingBar = defineUniComponent(
  (props: DataViewWidgetProps, _expose, host: HTMLElement) => {
    const view = props.dataViewLogic.view;
    const criteria = view.criteria;
    const state = criteria?.state$.value;
    restoreActionFocus(host, !!state?.dirty, !!state?.allowed);
    const wording = wordingFrom(host);
    const message = state?.conflict
      ? wording(DATA_VIEW_CRITERIA_CONFLICT)
      : state?.reason;
    const barList = [
      renderSortBar(props, wordingFrom(host)),
      renderFilterBar(props),
    ].filter(Boolean);
    // The same rule on a phone since its toolbar has the filter and sort
    // buttons (P7): up to 0.54 the bar stood there on every phone, empty but
    // for "+ Add filter", as the only way to filter.
    if (
      !state?.dirty &&
      !view.serviceGetOrCreate(
        ShowQuickSettingBarKey,
        createDefaultShowQuickSettingBar
      ).value[view.id]
    ) {
      return html``;
    }
    if (!barList.length && !state?.dirty) {
      return html``;
    }
    // Its chips are in the tab order (#678's follow-up): the bar takes the
    // keys of its own model, and only in keyboard mode (`keyboard.ts`).
    return html` <div
      style="display: flex;margin-top: 8px;align-items: center;width: 100%;gap:8px;min-width:0;flex-wrap:wrap"
      @keydown="${keepKeysInBar}"
      @pointerdown="${focusAsBeforeOnPress}"
    >
      <div style="display:flex;align-items:center;gap:8px;min-width:0;max-width:100%;flex:1 1 12rem">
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
      </div>
      ${
        criteria && state?.dirty
          ? html`
        <div class="dv-criteria-actions" @keydown="${keepActionKey}" style="display:flex;align-items:center;margin-inline-start:auto;gap:8px;max-width:100%;min-width:0">
          ${message ? html`<span role="status" style="font-size:var(--affine-font-xs);overflow-wrap:anywhere">${message}</span>` : nothing}
          <button type="button" class="dv-hover dv-criteria-reset" aria-label="${wording(DATA_VIEW_CRITERIA_RESET)}"
            title="${wording(DATA_VIEW_CRITERIA_RESET)}"
            style="display:flex;align-items:center;justify-content:center;padding:4px;color:var(--affine-icon-color);cursor:pointer;border-radius:4px"
            @click="${criteria.reset}">${UndoIcon()}</button>
          ${
            state.allowed
              ? html`<button type="button" class="labre-save-view-for-everyone dv-hover"
            style="border:1px solid var(--lab-warn-border,var(--affine-border-color));color:var(--lab-warn-ink,var(--affine-text-primary-color));border-radius:4px;padding:4px 8px;cursor:pointer;font-size:var(--affine-font-sm);overflow-wrap:anywhere"
            @click="${criteria.save}">${wording(DATA_VIEW_CRITERIA_SAVE)}</button>`
              : nothing
          }
        </div>
      `
          : nothing
      }
    </div>`;
  }
);
