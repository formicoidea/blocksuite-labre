import { css } from 'lit';

export const EMBED_HTML_MIN_WIDTH = 370;
export const EMBED_HTML_MIN_HEIGHT = 80;
export const EMBED_HTML_CARD_HEIGHT = 72;

export const styles = css`
  .affine-mini-app {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    border: 1px solid var(--affine-border-color);
    border-radius: 8px;
    overflow: hidden;
    background: var(--affine-background-primary-color);
  }
  .affine-mini-app-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: var(--affine-background-secondary-color);
    color: var(--affine-text-primary-color);
    border-bottom: 1px solid var(--affine-border-color);
    font: 600 var(--affine-font-sm) var(--affine-font-family);
  }
  .affine-mini-app-header span,
  .affine-mini-app-fallback .affine-embed-html-retired-title {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .affine-mini-app-header button {
    position: relative;
    z-index: 2;
    padding: 5px 10px;
    font: 500 var(--affine-font-xs) var(--affine-font-family);
    background: var(--affine-background-overlay-panel-color);
    color: var(--affine-text-primary-color);
    border: 1px solid var(--affine-border-color);
    border-radius: 5px;
    cursor: pointer;
  }
  @media (pointer: coarse) {
    .affine-mini-app-header button {
      min-height: 44px;
    }
  }
  .affine-mini-app-header button:hover {
    background: var(--affine-hover-color-filled);
  }
  .affine-mini-app-header button[aria-pressed='true'] {
    color: var(--affine-primary-color);
  }
  .affine-mini-app-header button:focus-visible {
    outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
  }
  .affine-mini-app-header:has(.affine-mini-app-fullscreen) {
    padding-inline-end: 8px;
  }
  .affine-mini-app-header button.affine-mini-app-fullscreen {
    display: flex;
    flex: none;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--affine-icon-color);
  }
  .affine-mini-app-header button.affine-mini-app-fullscreen:hover:enabled {
    background: var(--affine-hover-color);
  }
  .affine-mini-app-header button.affine-mini-app-fullscreen:disabled {
    color: var(--affine-text-disable-color);
    cursor: not-allowed;
  }
  @media (pointer: coarse) {
    .affine-mini-app-header button.affine-mini-app-fullscreen {
      width: 44px;
      height: 44px;
    }
  }
  .affine-mini-app-body {
    flex: 1;
    min-height: 0;
    position: relative;
    z-index: 2;
  }
  .affine-mini-app-body[inert] {
    pointer-events: none;
    z-index: auto;
  }
  .affine-mini-app-body > * {
    display: block;
    width: 100%;
    height: 100%;
  }
  .affine-mini-app-fallback,
  .affine-embed-html-retired {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 12px;
    border-radius: 8px;
    border: 1px solid var(--affine-border-color);
    background: var(--affine-background-secondary-color);
    color: var(--affine-text-secondary-color);
    font-family: var(--affine-font-family);
    user-select: none;
    overflow: hidden;
  }

  .affine-embed-html-retired-icon {
    display: flex;
    flex-shrink: 0;
  }

  .affine-embed-html-retired-text {
    flex: 1;
    min-width: 0;
  }

  .affine-embed-html-retired-title {
    color: var(--affine-text-primary-color);
    font-size: var(--affine-font-sm);
    font-weight: 600;
    line-height: 22px;
  }

  .affine-embed-html-retired-description {
    font-size: var(--affine-font-xs);
    line-height: 20px;
  }
`;
