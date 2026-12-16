import { css } from 'lit';

/**
 * The series chrome's panels and controls, in the upstream tokens only
 * (DESIGN.md: menu panel, input, Overlay shadow, the focus ring's own
 * variable). Shadow DOM, like the rest of the toolbar chrome.
 */
export const seriesPanelStyles = css`
  :host {
    display: block;
    box-sizing: border-box;
    width: 320px;
    max-width: calc(100vw - 16px);
    padding: 12px;
    border-radius: 12px;
    border: 1px solid var(--affine-border-color);
    background: var(--affine-background-overlay-panel-color);
    box-shadow: var(--affine-overlay-shadow);
    color: var(--affine-text-primary-color);
    font-family: var(--affine-font-family);
    font-size: 14px;
    line-height: 22px;
    z-index: var(--affine-z-index-popover, 1000);
  }
  * {
    box-sizing: border-box;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 600;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 12px;
  }
  label,
  .label {
    font-size: 12px;
    color: var(--affine-text-secondary-color);
  }
  input,
  select {
    font: inherit;
    width: 100%;
    min-height: 32px;
    padding: 4px 6px;
    border-radius: 4px;
    border: 1px solid var(--affine-border-color);
    background: var(--affine-white);
    color: inherit;
  }
  input:focus,
  select:focus {
    outline: none;
    border-color: var(--affine-primary-color);
    box-shadow: 0 0 0 2px var(--affine-focus-ring-color, rgba(30, 150, 235, 0.3));
  }
  input[type='checkbox'],
  input[type='radio'] {
    width: auto;
    min-height: 0;
  }
  .hint {
    margin: 0;
    font-size: 12px;
    line-height: 18px;
    color: var(--affine-text-secondary-color);
  }
  .error {
    margin: 0 0 8px;
    font-size: 12px;
    color: var(--affine-error-color);
  }
  .summary {
    margin: 0 0 12px;
    padding: 8px;
    border-radius: 8px;
    background: var(--affine-hover-color);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .summary p {
    margin: 0;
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
    background: var(--affine-background-primary-color);
    font-size: 12px;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  button {
    font: inherit;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 32px;
    padding: 0 12px;
    border-radius: 4px;
    border: 1px solid var(--affine-border-color);
    background: var(--affine-white);
    color: inherit;
    cursor: pointer;
  }
  button.primary {
    border-color: transparent;
    background: var(--affine-primary-color);
    color: var(--affine-white);
  }
  button:disabled {
    cursor: default;
    opacity: 0.5;
  }
  button:focus-visible {
    outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
    outline-offset: 1px;
  }
  fieldset {
    border: 0;
    padding: 0;
    margin: 0 0 12px;
  }
  input.narrow {
    width: 88px;
  }
  .scope {
    margin-bottom: 12px;
  }
  .row {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: 160px;
    overflow: auto;
  }
  .choices label {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 14px;
    color: inherit;
  }
  @media (prefers-reduced-motion: no-preference) {
    button {
      transition: background-color 150ms;
    }
  }
`;
