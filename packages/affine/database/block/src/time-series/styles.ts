import { unsafeCSSVar, unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { css } from 'lit';

/**
 * The series panels in the editor's popup chrome (PO recette of the
 * settings: they must read as « View settings »): the panel, title, rows,
 * fields and dividers of `affine-menu` and its items (`menu-renderer.ts`,
 * `button.ts`, `input.ts`), the same tokens, never a native select. Text
 * sits 4px in, where a menu row puts its own; fields and rows run to the
 * panel's padding. Shadow DOM, like the rest of the toolbar chrome.
 */
export const seriesPanelStyles = css`
  :host {
    display: block;
    box-sizing: border-box;
    width: 320px;
    max-width: calc(100vw - 16px);
    padding: 8px;
    border-radius: 4px;
    border: 0.5px solid ${unsafeCSSVarV2('layer/insideBorder/border')};
    background: ${unsafeCSSVarV2('layer/background/overlayPanel')};
    box-shadow: ${unsafeCSSVar('overlayPanelShadow')};
    color: ${unsafeCSSVarV2('text/primary')};
    font-family: var(--affine-font-family);
    font-size: 14px;
    line-height: 22px;
    z-index: var(--affine-z-index-popover, 1000);
  }
  * {
    box-sizing: border-box;
  }
  form {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  /* A menu title (menu-renderer.ts): « back », the name, its (i). */
  .title {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 3px 4px 3px 2px;
  }
  h2 {
    margin: 0;
    min-width: 0;
    font-size: 14px;
    line-height: 22px;
    font-weight: 500;
  }
  hr {
    width: 100%;
    height: 1px;
    margin: 0;
    border: 0;
    background: var(--affine-border-color);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .label-row {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  label,
  .label {
    padding: 0 4px;
    font-size: 12px;
    line-height: 20px;
    color: var(--affine-text-secondary-color);
  }
  input {
    font: inherit;
    width: 100%;
    min-width: 0;
    height: 32px;
    padding: 4px 6px;
    border-radius: 4px;
    border: 1px solid var(--affine-border-color);
    background: transparent;
    color: inherit;
    outline: none;
  }
  input:focus,
  .picker:focus-visible,
  .picker[aria-expanded='true'] {
    border-color: ${unsafeCSSVarV2('layer/insideBorder/primaryBorder')};
    box-shadow: 0 0 0 2px
      color-mix(in srgb, var(--affine-focus-ring-color, var(--affine-primary-color)) 30%, transparent);
    outline: none;
  }
  input:disabled {
    color: var(--affine-text-disable-color);
  }
  input.narrow {
    flex: none;
    width: 72px;
  }
  .row {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  /* A select drawn as a menu field: its options open in the editor menu. */
  .picker {
    font: inherit;
    display: flex;
    flex: 1;
    align-items: center;
    gap: 4px;
    min-width: 0;
    height: 32px;
    padding: 4px 4px 4px 6px;
    border-radius: 4px;
    border: 1px solid var(--affine-border-color);
    background: transparent;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .picker:hover {
    background: var(--affine-hover-color);
  }
  .picker .text,
  .item .text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .picker svg,
  .item svg {
    flex: none;
    width: 20px;
    height: 20px;
    color: var(--affine-icon-color);
  }
  /* The menu title's « back » (dv-icon-20 dv-pd-2 dv-round-4) and an (i). */
  .icon-button {
    font: inherit;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    padding: 2px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--affine-icon-color);
    cursor: pointer;
  }
  .icon-button:hover {
    background: var(--affine-hover-color);
  }
  .icon-button svg {
    width: 20px;
    height: 20px;
  }
  .icon-button.info svg {
    width: 16px;
    height: 16px;
  }
  /* A menu row (affine-menu-button): 4px in, 8px gap, the hover wash. */
  .choices {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-height: 160px;
    overflow: auto;
  }
  .item {
    font: inherit;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 4px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .item:hover {
    background: var(--affine-hover-color);
  }
  .item[aria-checked='true'] svg {
    color: var(--affine-primary-color);
  }
  .item:focus-visible {
    outline: 1px solid
      var(
        --affine-focus-ring-color,
        ${unsafeCSSVarV2('layer/insideBorder/primaryBorder')}
      );
    outline-offset: -1px;
  }
  .hint {
    margin: 0;
    padding: 0 4px;
    font-size: 12px;
    line-height: 20px;
    color: var(--affine-text-secondary-color);
  }
  .error {
    margin: 0;
    padding: 0 4px;
    font-size: 12px;
    line-height: 20px;
    color: var(--affine-error-color);
  }
  .summary {
    margin: 0;
    padding: 8px;
    border-radius: 4px;
    background: var(--affine-hover-color);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .summary p {
    margin: 0;
  }
  .summary .hint,
  .summary .label {
    padding: 0;
  }
  /* A row that opens a sub-panel shows its current value, as a menu does. */
  .item .value {
    flex: none;
    color: var(--affine-text-secondary-color);
  }
  ul.chips {
    list-style: none;
    margin: 0;
    padding: 0 4px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .chip {
    padding: 0 6px;
    border-radius: 4px;
    border: 1px solid var(--affine-border-color);
    background: ${unsafeCSSVarV2('layer/background/primary')};
    font-size: 12px;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  .actions button {
    font: inherit;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 28px;
    padding: 0 12px;
    border-radius: 4px;
    border: 1px solid ${unsafeCSSVarV2('layer/insideBorder/border')};
    background: ${unsafeCSSVarV2('button/secondary')};
    color: inherit;
    cursor: pointer;
  }
  .actions button:not(.primary):hover:not(:disabled) {
    background: var(--affine-hover-color);
  }
  /* Outlined like the toolbar's « New » (data-view-component-button), in
     both themes: the panel shows through. */
  .actions button.outline {
    background: transparent;
    color: ${unsafeCSSVarV2('text/primary')};
  }
  .actions button.primary {
    border-color: transparent;
    background: ${unsafeCSSVarV2('button/primary')};
    color: ${unsafeCSSVarV2('button/pureWhiteText')};
  }
  .actions button:disabled {
    cursor: default;
    opacity: 0.5;
  }
  .actions button:focus-visible,
  .icon-button:focus-visible {
    outline: 2px solid
      var(--affine-focus-ring-color, var(--affine-primary-color));
    outline-offset: 1px;
  }
  /* A finger needs 44px: the host's touch-target floor (P7). */
  @media (pointer: coarse) {
    input,
    .picker,
    .item,
    .actions button {
      min-height: 44px;
    }
    .icon-button {
      min-width: 44px;
      min-height: 44px;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .actions button,
    .picker,
    .item,
    .icon-button {
      transition: background-color 150ms;
    }
  }
`;
