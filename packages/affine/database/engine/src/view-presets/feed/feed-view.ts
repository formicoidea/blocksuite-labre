import { LoadingIcon } from '@labre/affine-components/icons';
import { hostLocale, THREAD_DISCUSS } from '@labre/affine-shared/services';
import { CommentIcon } from '@blocksuite/icons/lit';
import { type Signal, signal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, type PropertyValues, unsafeCSS } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { createUniComponentFromWebComponent } from '../../core/utils/uni-component/uni-component.js';
import { isNewTabClick } from '../../core/utils/new-tab-click.js';
import { clickFollowsLink } from '../../core/view/open-row-modes.js';
import {
  flatOpenButtonStyles,
  FlatViewUI,
  FlatViewUILogic,
} from '../flat/flat-view-ui.js';
import {
  type FeedBodyBlock,
  type FeedRowContent,
  FeedRowContentProvider,
  type FeedRowContentReader,
} from './content.js';
import type { FeedSingleView } from './define.js';
import { feedReadingState } from './reading-state.js';
import {
  FEED_EMPTY,
  FEED_LABEL,
  FEED_LOAD_MORE,
  FEED_SHOW_LESS,
  FEED_SHOW_MORE,
} from './translations.js';

/**
 * The feed preset (Dashboard V3, lot E): one post per row the view shows, in
 * the view's order, after its filter and the source's rights, as a table
 * would list them. A post reads its title, the view's visible properties,
 * then the first lines of the row's page with its author and date, which the
 * host's reader answers (`FeedRowContentProvider`); it unfolds in place and
 * opens whole through the same path as every preset. "Discuss" goes to the
 * row's discussion through the caller's `discussRow`, as the row menu's.
 *
 * Nothing a reader does here is written: unfolding, paging and the place
 * they left from live in memory (`reading-state.ts`), and no view is counted.
 *
 * Keyboard, after the WAI-ARIA feed pattern: each post is an `article` in a
 * `feed`; Page Down and Page Up move between posts from anywhere in one;
 * on a post itself, the arrows do too, Home and End go to the first and the
 * last drawn, Enter opens the page (Ctrl or Cmd: in a new tab).
 *
 * ponytail: the feed draws ungrouped, in the view's order; a stored
 * `groupBy` is kept for a switch back to a table. Draw groups through
 * `renderGrouped` if a recette asks for a grouped feed.
 */
export class FeedViewUILogic extends FlatViewUILogic<FeedSingleView> {
  renderer = createUniComponentFromWebComponent(FeedViewUI);

  readonly reading = feedReadingState(this.view.id);

  /** Every open passes here, so the feed knows where its reader left from. */
  override openRow = (rowId: string, newTab = false) => {
    if (!newTab) this.reading.anchor = rowId;
    this.root.openDetailPanel({ view: this.view, rowId, newTab });
  };
}

type ContentState =
  | { status: 'loading' }
  | { status: 'ready'; content: FeedRowContent | null };

/** Blocks a folded post draws before "Show more". */
export const FEED_EXCERPT_BLOCKS = 3;
/** Characters past which a folded post offers "Show more" anyway. */
export const FEED_EXCERPT_CHARS = 280;

/** Whether a body reads longer than its folded excerpt. */
export const feedBodyOverflows = (blocks: readonly FeedBodyBlock[]) =>
  blocks.length > FEED_EXCERPT_BLOCKS ||
  blocks.reduce((sum, block) => sum + block.text.length, 0) >
    FEED_EXCERPT_CHARS;

/** Numbers the feeds of a page, for their element ids. */
let feedCount = 0;

/** Keys a post handles only when it holds the focus itself. */
const POST_KEYS: Record<string, (index: number, last: number) => number> =
  Object.assign(
    Object.create(null) as Record<
      string,
      (index: number, last: number) => number
    >,
    {
      ArrowDown: (index: number) => index + 1,
      ArrowUp: (index: number) => index - 1,
      Home: () => 0,
      End: (_index: number, last: number) => last,
    }
  );

/** Keys a post handles from anywhere inside it. */
const FEED_KEYS: Record<string, (index: number) => number> = Object.assign(
  Object.create(null) as Record<string, (index: number) => number>,
  {
    PageDown: (index: number) => index + 1,
    PageUp: (index: number) => index - 1,
  }
);

export class FeedViewUI extends FlatViewUI<FeedViewUILogic> {
  static override styles = [
    flatOpenButtonStyles,
    css`
      dv-feed-view-ui {
        display: block;
      }

      .dv-feed {
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-width: 720px;
        margin: 0 auto;
        padding: 4px 0 8px;
      }

      .dv-feed-post {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        padding: 16px;
        box-sizing: border-box;
        border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        border-radius: 8px;
        background-color: var(--affine-background-primary-color);
      }

      .dv-feed-post:focus-visible {
        outline: 2px solid
          var(--affine-focus-ring-color, var(--affine-primary-color));
        outline-offset: 2px;
      }

      .dv-feed-post:focus-within .dv-flat-ops {
        visibility: visible;
      }

      .dv-feed-byline {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 24px;
        padding-right: 64px;
        color: ${unsafeCSS(cssVarV2.text.secondary)};
        font-size: 12px;
        line-height: 20px;
      }

      .dv-feed-avatar {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background-color: ${unsafeCSS(cssVarV2.layer.background.secondary)};
        color: ${unsafeCSS(cssVarV2.text.primary)};
        font-weight: 600;
      }

      .dv-feed-author {
        overflow: hidden;
        color: ${unsafeCSS(cssVarV2.text.primary)};
        font-weight: 500;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .dv-feed-title {
        margin: 0;
        padding-right: 64px;
        font-size: 18px;
        font-weight: 600;
        line-height: 26px;
        cursor: pointer;
        overflow: hidden;
      }

      .dv-feed-byline + .dv-feed-title {
        padding-right: 0;
      }

      .dv-feed-properties {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 12px;
      }

      .dv-feed-property {
        display: flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
        max-width: 100%;
        min-height: 28px;
        border-radius: 4px;
      }

      .dv-feed-property-icon {
        display: flex;
        flex-shrink: 0;
        color: var(--affine-icon-color);
      }

      .dv-feed-property-icon svg {
        width: 16px;
        height: 16px;
      }

      .dv-feed-body {
        display: flex;
        flex-direction: column;
        gap: 8px;
        color: ${unsafeCSS(cssVarV2.text.primary)};
        font-size: 15px;
        line-height: 24px;
        overflow-wrap: anywhere;
      }

      .dv-feed-body[data-folded] {
        max-height: calc(24px * 6);
        overflow: hidden;
      }

      .dv-feed-body[data-folded][data-overflows] {
        mask-image: linear-gradient(to bottom, black 60%, transparent);
      }

      .dv-feed-body p {
        margin: 0;
        white-space: pre-wrap;
      }

      .dv-feed-body [data-kind='heading'] {
        font-weight: 600;
      }

      .dv-feed-body [data-kind='list'] {
        padding-left: 16px;
        position: relative;
      }

      .dv-feed-body [data-kind='list']::before {
        content: '•';
        position: absolute;
        left: 2px;
        color: ${unsafeCSS(cssVarV2.text.secondary)};
      }

      .dv-feed-body [data-kind='quote'] {
        padding-left: 12px;
        border-left: 2px solid
          ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        color: ${unsafeCSS(cssVarV2.text.secondary)};
      }

      .dv-feed-body [data-kind='code'] {
        font-family: var(--affine-font-code-family);
        font-size: 13px;
      }

      .dv-feed-loading {
        display: flex;
        height: 24px;
        color: var(--affine-icon-color);
      }

      .dv-feed-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .dv-feed-action,
      .dv-feed-more {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-height: 28px;
        padding: 0 8px;
        border: none;
        border-radius: 4px;
        background: transparent;
        color: ${unsafeCSS(cssVarV2.text.secondary)};
        font-family: inherit;
        font-size: 14px;
        cursor: pointer;
      }

      .dv-feed-action svg {
        width: 16px;
        height: 16px;
      }

      .dv-feed-action:focus-visible,
      .dv-feed-more:focus-visible {
        outline: 2px solid
          var(--affine-focus-ring-color, var(--affine-primary-color));
        outline-offset: 1px;
      }

      .dv-feed-more {
        align-self: center;
        border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
      }

      .dv-feed-empty {
        padding: 24px 0;
        color: ${unsafeCSS(cssVarV2.text.secondary)};
        text-align: center;
      }

      @media (hover: hover) {
        .dv-feed-post:hover .dv-flat-ops {
          visibility: visible;
        }

        .dv-feed-action:hover,
        .dv-feed-more:hover,
        .dv-feed-property:hover {
          background-color: var(--affine-hover-color);
        }
      }

      /* No hover on a touch screen: open and "⋯" stay drawn. */
      @media (hover: none) {
        .dv-feed-post .dv-flat-ops {
          visibility: visible;
        }
      }

      @media (pointer: coarse) {
        .dv-feed-action,
        .dv-feed-more,
        .dv-feed-property {
          min-height: 44px;
        }
      }
    `,
  ];

  /** One subscription per drawn post. Dropping one row must not interrupt
   * a neighbouring card or retain an editor that is no longer visible. */
  private readonly contents = new Map<
    string,
    {
      state: Signal<ContentState>;
      controller: AbortController;
    }
  >();

  /** A post to bring into view once drawn: the one a page was opened from. */
  private restoring: string | undefined;

  /** Ties each toggle to its body and "Load more" to its feed. */
  private readonly feedId = `dv-feed-${++feedCount}`;

  override connectedCallback() {
    super.connectedCallback();
    this.dataset.testid = 'dv-feed-view';
    const anchor = this.logic.reading.takeAnchor();
    const index = anchor ? this.rowIds().indexOf(anchor) : -1;
    if (anchor && index >= 0) {
      this.logic.reading.reveal(index);
      this.restoring = anchor;
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.contents.forEach(card => card.controller.abort());
    this.contents.clear();
  }

  protected override readonly rowNoun = 'card';

  private rowIds() {
    return this.view.rows$.peek().map(row => row.rowId);
  }

  /**
   * A row the view no longer shows (filtered out, or its right revoked)
   * forgets what its page said, so nothing of it lingers (PRD A4).
   */
  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    const shown = new Set(
      this.view.rows$
        .peek()
        .slice(0, this.logic.reading.shown$.peek())
        .map(row => row.rowId)
    );
    this.contents.forEach(({ controller }, rowId) => {
      if (shown.has(rowId)) return;
      this.contents.delete(rowId);
      controller.abort();
    });
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const rowId = this.restoring;
    if (!rowId) return;
    this.restoring = undefined;
    const post = this.postElement(rowId);
    post?.focus({ preventScroll: true });
    post?.scrollIntoView?.({ block: 'center' });
  }

  private contentOf(rowId: string): ContentState {
    const reader = this.view.manager.dataSource.serviceGet(
      FeedRowContentProvider
    );
    if (!reader) return { status: 'ready', content: null };
    const existing = this.contents.get(rowId);
    if (existing) return existing.state.value;
    const state = signal<ContentState>({ status: 'loading' });
    const controller = new AbortController();
    this.contents.set(rowId, { state, controller });
    const settle = (content: FeedRowContent | null) => {
      // A row forgotten meanwhile (or the element gone) takes no answer.
      if (
        !controller.signal.aborted &&
        this.contents.get(rowId)?.state === state
      ) {
        state.value = { status: 'ready', content };
      }
    };
    void this.load(reader, rowId, controller.signal, settle);
    return state.value;
  }

  /** Never rejects: a reader that throws reads as a page it cannot read. */
  private async load(
    reader: FeedRowContentReader,
    rowId: string,
    signal: AbortSignal,
    settle: (content: FeedRowContent | null) => void
  ) {
    let updated = false;
    const onChange = (content: FeedRowContent | null) => {
      updated = true;
      settle(content);
    };
    try {
      const first = await reader({ rowId, signal, onChange });
      if (!updated) settle(first ?? null);
    } catch {
      if (!updated) settle(null);
    }
  }

  private postElement(rowId: string) {
    return [...this.querySelectorAll<HTMLElement>('.dv-feed-post')].find(
      post => post.dataset.rowId === rowId
    );
  }

  private focusPost(index: number) {
    const rows = this.view.rows$.peek();
    const reading = this.logic.reading;
    const target = rows[Math.max(0, Math.min(index, rows.length - 1))];
    if (!target) return;
    reading.reveal(rows.indexOf(target));
    void this.afterRender(() => {
      const post = this.postElement(target.rowId);
      post?.focus({ preventScroll: true });
      post?.scrollIntoView?.({ block: 'nearest' });
    });
  }

  /** Runs `then` once the posts are drawn; a failed render is logged. */
  private async afterRender(then: () => void) {
    try {
      await this.updateComplete;
      then();
    } catch (error) {
      console.error(error);
    }
  }

  private readonly onKeydown = (event: KeyboardEvent) => {
    const post = (event.target as HTMLElement).closest<HTMLElement>(
      '.dv-feed-post'
    );
    if (!post || event.altKey) return;
    const rowId = post.dataset.rowId;
    const index = this.view.rows$.peek().findIndex(row => row.rowId === rowId);
    if (!rowId || index < 0) return;
    const onPost = event.target === post;
    const move =
      FEED_KEYS[event.key] ?? (onPost ? POST_KEYS[event.key] : undefined);
    if (move) {
      event.preventDefault();
      event.stopPropagation();
      this.focusPost(move(index, this.logic.reading.shown$.peek() - 1));
      return;
    }
    if (onPost && event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      this.logic.openRow(rowId, event.ctrlKey || event.metaKey);
    }
  };

  private toggle(rowId: string) {
    const expanded = this.logic.reading.toggle(rowId);
    if (expanded) return;
    // Folding a long post keeps the reader at it, not pages below.
    void this.afterRender(() => {
      const post = this.postElement(rowId);
      if (post && post.getBoundingClientRect().top < 0) {
        post.scrollIntoView?.({ block: 'start' });
      }
    });
  }

  private formatDate(date: number) {
    const locale = this.std ? hostLocale(this.std) : undefined;
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
        date
      );
    } catch {
      return new Date(date).toDateString();
    }
  }

  private renderByline(content: FeedRowContent | null) {
    const author = content?.author?.trim();
    const date = content?.date;
    const hasDate = typeof date === 'number' && Number.isFinite(date);
    if (!author && !hasDate) return nothing;
    return html`<div class="dv-feed-byline" data-testid="dv-feed-byline">
      ${
        author
          ? html`<span class="dv-feed-avatar" aria-hidden="true"
              >${[...author][0]?.toLocaleUpperCase()}</span
            ><span class="dv-feed-author">${author}</span>`
          : nothing
      }
      ${author && hasDate ? html`<span aria-hidden="true">·</span>` : nothing}
      ${
        hasDate
          ? html`<time datetime="${new Date(date).toISOString()}"
              >${this.formatDate(date)}</time
            >`
          : nothing
      }
    </div>`;
  }

  private renderBody(rowId: string, state: ContentState, expanded: boolean) {
    const bodyId = `${this.feedId}-body-${rowId}`;
    if (state.status === 'loading') {
      return html`<div class="dv-feed-loading" data-testid="dv-feed-loading">
        ${LoadingIcon()}
      </div>`;
    }
    const blocks = state.content?.blocks ?? [];
    if (!blocks.length) return nothing;
    const overflows = feedBodyOverflows(blocks);
    const folded = overflows && !expanded;
    const drawn = folded ? blocks.slice(0, FEED_EXCERPT_BLOCKS) : blocks;
    return html`<div
        class="dv-feed-body"
        id="${bodyId}"
        data-testid="dv-feed-body"
        ?data-folded="${folded}"
        ?data-overflows="${folded}"
      >
        ${drawn.map(
          block =>
            html`<p data-kind="${block.kind ?? 'paragraph'}">${block.text}</p>`
        )}
      </div>
      ${
        overflows
          ? html`<div class="dv-feed-actions">
            <button
              class="dv-feed-action"
              data-testid="dv-feed-toggle"
              aria-expanded="${expanded ? 'true' : 'false'}"
              aria-controls="${bodyId}"
              @click="${() => this.toggle(rowId)}"
            >
              ${this.wording(expanded ? FEED_SHOW_LESS : FEED_SHOW_MORE)}
            </button>
          </div>`
          : nothing
      }`;
  }

  private renderDiscuss(rowId: string) {
    const discussRow = this.logic.root.config.discussRow;
    if (!discussRow) return nothing;
    return html`<div class="dv-feed-actions">
      <button
        class="dv-feed-action"
        data-testid="dv-feed-discuss"
        @click="${() => discussRow({ view: this.view, rowId })}"
      >
        ${CommentIcon()}<span>${this.wording(THREAD_DISCUSS)}</span>
      </button>
    </div>`;
  }

  private renderPost(rowId: string, index: number, total: number) {
    const view = this.view;
    const title = view.titleProperty$.value;
    const titleId = `${this.feedId}-title-${rowId}`;
    const state = this.contentOf(rowId);
    const expanded = this.logic.reading.expanded$.value.has(rowId);
    const content = state.status === 'ready' ? state.content : null;
    return html`<article
      class="dv-feed-post"
      data-testid="dv-feed-post"
      data-row-id="${rowId}"
      tabindex="0"
      aria-posinset="${index + 1}"
      aria-setsize="${total}"
      aria-labelledby="${titleId}"
      aria-busy="${state.status === 'loading' ? 'true' : 'false'}"
    >
      ${this.renderByline(content)}
      ${
        title
          ? html`<h3
            class="dv-feed-title"
            id="${titleId}"
            data-testid="dv-feed-title"
            @click="${(event: MouseEvent) => {
              if (clickFollowsLink(event)) return;
              this.logic.openRow(rowId, isNewTabClick(event));
            }}"
            @mousedown="${this.onRowMiddleClick}"
            @auxclick="${this.onRowMiddleClick}"
          >
            ${this.renderCell(title, rowId, true)}
          </h3>`
          : nothing
      }
      ${
        view.bodyProperties$.value.length
          ? html`<div class="dv-feed-properties">
            ${repeat(
              view.bodyProperties$.value,
              property => property.id,
              property =>
                html`<div class="dv-feed-property">
                  <uni-lit
                    class="dv-feed-property-icon"
                    .uni="${property.icon}"
                  ></uni-lit>
                  ${this.renderCell(property, rowId)}
                </div>`
            )}
          </div>`
          : nothing
      }
      ${this.renderBody(rowId, state, expanded)} ${this.renderDiscuss(rowId)}
      ${this.renderRowOps(rowId)}
    </article>`;
  }

  override render() {
    const rows = this.view.rows$.value;
    const reading = this.logic.reading;
    const drawn = rows.slice(0, reading.shown$.value);
    const label = this.wording(FEED_LABEL);
    return html`${this.renderHeaderWidget()}
      ${
        rows.length
          ? html`<div
              class="dv-feed"
              id="${this.feedId}"
              role="feed"
              aria-label="${label}"
              @keydown="${this.onKeydown}"
            >
              ${repeat(
                drawn,
                row => row.rowId,
                (row, index) => this.renderPost(row.rowId, index, rows.length)
              )}
              ${
                drawn.length < rows.length
                  ? html`<button
                    class="dv-feed-more"
                    data-testid="dv-feed-load-more"
                    aria-controls="${this.feedId}"
                    @click="${() => reading.showMore(rows.length)}"
                  >
                    ${this.wording(FEED_LOAD_MORE)}
                  </button>`
                  : nothing
              }
            </div>`
          : html`<div
              class="dv-feed-empty"
              role="status"
              data-testid="dv-feed-empty"
            >
              ${this.wording(FEED_EMPTY)}
            </div>`
      }`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'dv-feed-view-ui': FeedViewUI;
  }
}
