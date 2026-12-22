import { miniAppTitle } from '@labre/affine-model';
import {
  HTML_FULLSCREEN,
  HTML_INTERACT,
  HTML_STOP_INTERACTING,
  MINI_APP_NAME,
  MINI_APP_UNAVAILABLE,
} from '@labre/affine-shared/services';
import { ExpandFullIcon, EmbedWebIcon } from '@blocksuite/icons/lit';
import { signal } from '@preact/signals-core';
import { css, html, nothing } from 'lit';

import { createUniComponentFromWebComponent } from '../../core/utils/uni-component/uni-component.js';
import {
  MINI_APP_VIEW_CHOOSE,
  MINI_APP_VIEW_EMPTY,
  MINI_APP_VIEW_REPLACE,
} from '../../translations.js';
import { FlatViewUI, FlatViewUILogic } from '../flat/flat-view-ui.js';
import type { MiniAppSingleView } from './define.js';

export class MiniAppViewUILogic extends FlatViewUILogic<MiniAppSingleView> {
  renderer = createUniComponentFromWebComponent(MiniAppViewUI);
  readonly unusedSettings = [
    'properties',
    'open-in',
    'group',
    'color-rules',
  ] as const;

  override focusFirstCell = () => {
    this.ui$
      .peek()
      ?.querySelector<HTMLButtonElement>('.dv-mini-app button:enabled')
      ?.focus();
  };
  override addRow = () => undefined;
}

export class MiniAppViewUI extends FlatViewUI<MiniAppViewUILogic> {
  static override styles = css`
    dv-mini-app-view-ui { display: block; min-width: 0; }
    .dv-mini-app {
      color: var(--affine-text-primary-color);
      font-size: var(--affine-font-sm);
      padding-block: 4px;
    }
    .dv-mini-app-state {
      min-height: 240px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      color: var(--affine-text-secondary-color);
      text-align: center;
      overflow-wrap: anywhere;
    }
    .dv-mini-app-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 4px;
      margin-bottom: 8px;
    }
    .dv-mini-app-actions > button, .dv-mini-app-state > button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 28px;
      min-width: 28px;
      padding: 4px 8px;
      background: transparent;
      color: var(--affine-text-secondary-color);
      border: none;
      border-radius: 4px;
      font: inherit;
      cursor: pointer;
    }
    .dv-mini-app-actions > button[aria-pressed], .dv-mini-app-state > button {
      color: var(--affine-primary-color);
      font-weight: 500;
    }
    .dv-mini-app-actions > button[aria-label] { padding: 0; }
    .dv-mini-app-actions > button:enabled:hover, .dv-mini-app-state > button:enabled:hover {
      background: var(--affine-hover-color);
    }
    .dv-mini-app-actions > button:disabled, .dv-mini-app-state > button:disabled {
      cursor: default;
      color: var(--affine-text-disable-color);
    }
    .dv-mini-app-actions > button:focus-visible, .dv-mini-app-state > button:focus-visible {
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -2px;
    }
    .dv-mini-app-body > * {
      display: block;
      width: 100%;
      min-height: 240px;
    }
    @media (pointer: coarse) {
      .dv-mini-app-actions > button, .dv-mini-app-state > button {
        min-width: 44px;
        min-height: 44px;
      }
    }
  `;

  private readonly pending = signal(false);
  private readonly failed = signal(false);
  private picker?: AbortController;

  protected override get view(): MiniAppSingleView {
    return this.logic.view;
  }

  override connectedCallback() {
    super.connectedCallback();
    const view = this.view;
    this.disposables.addFromEvent(this, 'keydown', this.escape);
    this.disposables.addFromEvent(
      this.ownerDocument,
      'pointerdown',
      event => {
        const session = view.binding.peek()?.session;
        if (
          session?.interactive.peek() &&
          !event.composedPath().includes(this)
        ) {
          session.interactive.value = false;
        }
      },
      { capture: true }
    );
    this.disposables.add(() => {
      this.picker?.abort();
      const session = view.binding.peek()?.session;
      if (session) {
        session.interactive.value = false;
        session.started.value = false;
      }
    });
  }

  private readonly choose = async () => {
    if (this.pending.peek()) return;
    this.picker = new AbortController();
    this.pending.value = true;
    this.failed.value = false;
    try {
      await this.view.pick(this.picker.signal, this.wording(MINI_APP_NAME));
    } catch {
      this.failed.value = true;
    } finally {
      this.pending.value = false;
    }
  };

  private readonly escape = (event: KeyboardEvent) => {
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      event.isComposing ||
      this.pending.peek()
    )
      return;
    // Let the host's dialog handle Escape, including while focus is moving
    // into it. Header widgets and nested menus also own their keyboard input.
    const section = this.querySelector('.dv-mini-app');
    const path = event.composedPath();
    if (
      !section ||
      !path.includes(section) ||
      path.some(
        target =>
          target instanceof Element &&
          target.matches(
            'dialog, [role="dialog"], [role="alertdialog"], [role="menu"]'
          )
      ) ||
      this.ownerDocument.querySelector(
        'dialog[open], [aria-modal="true"]:not([hidden]):not([aria-hidden="true"])'
      )
    )
      return;
    const session = this.view.binding.peek()?.session;
    if (!session?.interactive.peek()) return;
    event.stopPropagation();
    session.interactive.value = false;
    this.querySelector<HTMLButtonElement>(
      '.dv-mini-app-actions [aria-pressed]'
    )?.focus();
  };

  override render() {
    const view = this.view;
    const value = view.data$.value?.miniAppRef;
    const session = view.binding.value?.session;
    const body = session?.body.value;
    const active = session?.interactive.value;
    const pick =
      view.host?.config?.pick && !view.readonly$.value
        ? html`<button type="button" ?disabled=${this.pending.value} @click=${this.choose}>
        ${this.wording(value === undefined ? MINI_APP_VIEW_CHOOSE : MINI_APP_VIEW_REPLACE)}
      </button>`
        : nothing;
    const unavailable = this.wording(MINI_APP_UNAVAILABLE);
    const fullscreen = this.wording(HTML_FULLSCREEN);
    const title = miniAppTitle(view.miniApp$.value);
    return html`${this.renderHeaderWidget()}
      <section class="dv-mini-app" aria-busy=${this.pending.value}>
        ${
          session && body
            ? html`
          <div class="dv-mini-app-actions">
            ${pick}
            <button type="button" aria-pressed=${active}
              @click=${() => {
                if (session === view.binding.peek()?.session) session.toggle();
              }}>
              ${this.wording(active ? HTML_STOP_INTERACTING : HTML_INTERACT)}
            </button>
            ${
              session.config.requestFullscreen
                ? html`
              <button type="button" aria-label=${fullscreen} title=${fullscreen}
                ?disabled=${!active} @click=${(event: MouseEvent) => {
                  if (
                    session !== view.binding.peek()?.session ||
                    session.inert.peek() ||
                    body !== session.body.peek()
                  )
                    return;
                  session.config.requestFullscreen?.(
                    body,
                    event.currentTarget as HTMLButtonElement
                  );
                }}>
                ${ExpandFullIcon({ width: '16px', height: '16px' })}
              </button>`
                : nothing
            }
          </div>
          <div class="dv-mini-app-body" ?inert=${!active}>${body}</div>
        `
            : html`
          <div class="dv-mini-app-state">
            ${EmbedWebIcon({ width: '24px', height: '24px' })}
            ${title ? html`<strong>${title}</strong>` : nothing}
            <span role="status">${value === undefined ? this.wording(MINI_APP_VIEW_EMPTY) : unavailable}</span>
            ${pick}
          </div>
        `
        }
        ${this.failed.value ? html`<p role="alert">${unavailable}</p>` : nothing}
      </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'dv-mini-app-view-ui': MiniAppViewUI;
  }
}
