import type { EmbedHtmlModel, EmbedHtmlStyles } from '@labre/affine-model';
import { parseMiniAppImport, miniAppTitle } from '@labre/affine-model';
import { computed, signal } from '@preact/signals-core';
import {
  HTML_FULLSCREEN,
  HTML_INTERACT,
  HTML_STOP_INTERACTING,
  MiniAppTool,
  MiniAppConfigExtension,
  translateKey,
} from '@labre/affine-shared/services';
import { BlockSelection } from '@labre/std';
import { ExpandFullIcon, FileIconHtmlIcon } from '@blocksuite/icons/lit';
import { html, nothing } from 'lit';
import { classMap } from 'lit/directives/class-map.js';

import { EmbedBlockComponent } from '../common/embed-block-element.js';
import {
  EMBED_HTML_RETIRED_DESCRIPTION,
  EMBED_HTML_RETIRED_TITLE,
  MINI_APP_NAME,
  MINI_APP_UNAVAILABLE,
} from '../translations.js';
import { EMBED_HTML_CARD_HEIGHT, styles } from './styles.js';

const stopEvent = (event: Event) => event.stopPropagation();

/** Only a versioned import can reach a host. Never read legacy html (ADR 0048). */
export class EmbedHtmlBlockComponent extends EmbedBlockComponent<EmbedHtmlModel> {
  static override styles = styles;

  override _cardStyle: (typeof EmbedHtmlStyles)[number] = 'html';

  // A new value (including a remote binding change) needs its own gesture.
  // Cache the host element across selection, resize and outside presses.
  private readonly _session = computed(() => {
    const miniApp = this.model.props.miniApp$?.value;
    if (miniApp === undefined || !this.std.getOptional(MiniAppTool)) return;
    const config = this.std.getOptional(MiniAppConfigExtension.identifier);
    if (!config) return;
    const parsed = parseMiniAppImport(miniApp);
    if (!parsed) return;
    const started = signal(false);
    const interactive = signal(false);
    const body = computed(() => {
      try {
        return config.renderBody({
          miniApp: structuredClone(parsed),
          docId: this.model.store.id,
          blockId: this.blockId,
          scripts: started.value,
        });
      } catch {
        return null;
      }
    });
    const inert = computed(
      () =>
        !interactive.value ||
        this.isDraggingOnHost$.value ||
        this.isResizing$.value
    );
    return { body, started, interactive, inert, config };
  });

  override connectedCallback() {
    super.connectedCallback();
    this._disposables.addFromEvent(
      this.ownerDocument,
      'pointerdown',
      event => {
        const session = this._session.peek();
        if (
          session?.interactive.peek() &&
          !event.composedPath().includes(this)
        ) {
          session.interactive.value = false;
        }
      },
      { capture: true }
    );
    this._disposables.add(() => {
      const session = this._session.peek();
      if (session) {
        session.interactive.value = false;
        session.started.value = false;
      }
    });
  }

  private _renderMiniApp(title: string, body: HTMLElement) {
    const session = this._session.value!;
    const active = session.interactive.value;
    const inert = session.inert.value;
    const fullscreenLabel = session.config.requestFullscreen
      ? translateKey(this.std, ...HTML_FULLSCREEN)
      : undefined;
    return html`<div class="affine-mini-app" @click=${this._handleClick}>
      <div class="affine-mini-app-header">
        ${FileIconHtmlIcon({ width: '20px', height: '20px' })}
        <span title=${title}>${title}</span>
        <button type="button" aria-pressed=${active}
          @pointerdown=${stopEvent} @mousedown=${stopEvent} @dblclick=${stopEvent}
          @click=${(event: MouseEvent) => {
            event.stopPropagation();
            if (session !== this._session.peek()) return;
            if (!active && session.started.peek()) {
              session.body
                .peek()
                ?.dispatchEvent(new Event('labre:mini-app-interact'));
            }
            session.started.value = true;
            session.interactive.value = !active;
          }}>
          ${translateKey(this.std, ...(active ? HTML_STOP_INTERACTING : HTML_INTERACT))}
        </button>
        ${
          fullscreenLabel === undefined
            ? nothing
            : html`
          <button type="button" class="affine-mini-app-fullscreen"
            aria-label=${fullscreenLabel} title=${fullscreenLabel}
            ?disabled=${inert}
            @pointerdown=${stopEvent} @mousedown=${stopEvent} @dblclick=${stopEvent}
            @click=${(event: MouseEvent) => {
              event.stopPropagation();
              if (
                session !== this._session.peek() ||
                session.inert.peek() ||
                session.body.peek() !== body
              )
                return;
              session.config.requestFullscreen?.(
                body,
                event.currentTarget as HTMLButtonElement
              );
            }}>
            ${ExpandFullIcon({ width: '16px', height: '16px' })}
          </button>
        `
        }
      </div>
      <div class="affine-mini-app-body" ?inert=${inert}>${body}</div>
    </div>`;
  }

  // The page's flow: the box of the old preview would be 544 px of nothing.
  override get _cardHeight() {
    return this._session.value?.body.value
      ? super._cardHeight
      : EMBED_HTML_CARD_HEIGHT;
  }

  protected _handleClick(event: MouseEvent) {
    event.stopPropagation();
    const selection = this.host.selection;
    selection.setGroup('note', [
      selection.create(BlockSelection, { blockId: this.blockId }),
    ]);
  }

  override renderBlock(): unknown {
    const value = this.model.props.miniApp$?.value;
    const retired = value === undefined;
    const title = retired
      ? translateKey(this.std, ...EMBED_HTML_RETIRED_TITLE)
      : (miniAppTitle(value) ?? translateKey(this.std, ...MINI_APP_NAME));
    const body = this._session.value?.body.value;
    if (body) return this.renderEmbed(() => this._renderMiniApp(title, body));
    return this.renderEmbed(
      () => html`
        <div
          class=${classMap({
            'affine-embed-html-retired': retired,
            'affine-mini-app-fallback': !retired,
            selected: this.selected$.value,
          })}
          @click=${this._handleClick}
        >
          <div class="affine-embed-html-retired-icon">
            ${FileIconHtmlIcon({ width: '24px', height: '24px' })}
          </div>
          <div class="affine-embed-html-retired-text">
            <div class="affine-embed-html-retired-title">
              ${title}
            </div>
            <div class="affine-embed-html-retired-description">
              ${translateKey(this.std, ...(retired ? EMBED_HTML_RETIRED_DESCRIPTION : MINI_APP_UNAVAILABLE))}
            </div>
          </div>
        </div>
      `
    );
  }
}
