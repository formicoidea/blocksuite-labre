import {
  type MenuHandler,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import {
  DATE_MODE_DATE,
  DATE_MODE_PAST,
  DATE_MODE_WORDINGS,
  formatLocale,
  translateKey,
  UserProvider,
} from '@labre/affine-shared/services';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import { isDatePast } from '@labre/affine-shared/utils';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import type { BlockComponent, BlockStdScope } from '@labre/std';
import { ShadowlessElement } from '@labre/std';
import {
  type InlineEditor,
  ZERO_WIDTH_FOR_EMBED_NODE,
  ZERO_WIDTH_FOR_EMPTY_LINE,
} from '@labre/std/inline';
import type { DeltaInsert } from '@labre/store';
import { css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';

import { popMentionDateMenu, readMentionDate } from './mention-date.js';
import {
  MENTION_INACTIVE_MEMBER,
  MENTION_LOADING,
  MENTION_UNKNOWN_MEMBER,
  MENTION_UNKNOWN_NAME_FALLBACK,
} from './translations.js';

export class AffineMention extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    .affine-mention {
      color: ${unsafeCSSVarV2('text/primary')};
      font-feature-settings:
        'liga' off,
        'clig' off;
      /* Client/baseMedium */
      font-family: Inter;
      font-size: var(--affine-font-size-base);
      font-style: normal;
      font-weight: 500;
      line-height: 24px; /* 160% */
      padding: 0 4px;
      border-radius: 4px;
      user-select: none;
    }
    .affine-mention:hover {
      background: var(--affine-hover-color);
    }
    .affine-mention[data-selected='true'] {
      background: var(--affine-hover-color);
    }
    .affine-mention[data-type='default'] {
      color: ${unsafeCSSVarV2('text/primary')};
    }
    .affine-mention[data-type='removed'] {
      color: ${unsafeCSSVarV2('text/disable')};
    }
    .affine-mention[data-type='error'] {
      color: ${unsafeCSSVarV2('text/disable')};
    }
    /* A past date turns the whole chip Error Red (DESIGN.md), after the
       type rules so it wins over them at equal specificity (ADR 0061). */
    .affine-mention[data-past='true'] {
      color: var(--affine-error-color);
    }
    .affine-mention[data-type='loading'] {
      color: ${unsafeCSSVarV2('text/placeholder')};
      background: ${unsafeCSSVarV2('skeleton/skeleton')};
    }
    .loading-text {
      display: inline-block;
    }
    .dots {
      display: inline-block;
    }
    .dot {
      display: inline-block;
      opacity: 0;
      animation: pulse 1.2s infinite;
    }
    .dots > .dot:nth-child(2) {
      animation-delay: 0.4s;
    }
    .dots > .dot:nth-child(3) {
      animation-delay: 0.8s;
    }
    @keyframes pulse {
      0% {
        opacity: 0;
      }
      33.333% {
        opacity: 1;
      }
      66.666% {
        opacity: 1;
      }
      100% {
        opacity: 0;
      }
    }
  `;

  private _dateMenu: MenuHandler | undefined = undefined;

  override connectedCallback() {
    super.connectedCallback();
    this.disposables.addFromEvent(this, 'click', event => {
      if (this.std.store.readonly || !this.editor) return;
      event.preventDefault();
      event.stopPropagation();
      this.openDateMenu();
    });
    // A chip that leaves the DOM (its mention deleted, or the line redrawn
    // around a peer's edit) takes its popover with it, never leaving one
    // that writes on a char it no longer stands for.
    this.disposables.add(() => {
      this._dateMenu?.menu.close();
      this._dateMenu = undefined;
    });
  }

  /** Opens the date popover on this chip (ADR 0061); readonly opens nothing. */
  openDateMenu() {
    const member = this.delta.attributes?.mention?.member;
    if (this.std.store.readonly || !this.editor || !member) return;
    const block = this.closest<BlockComponent>('[data-block-id]');
    if (!block) return;
    const chip = this;
    this._dateMenu?.menu.close();
    this._dateMenu = popMentionDateMenu(popupTargetFromElement(this), {
      std: this.std,
      editor: this.editor,
      // A hint read at each write, checked against the text there.
      get index() {
        return chip.startOffset;
      },
      blockId: block.blockId,
      member,
    });
    return this._dateMenu;
  }

  /**
   * ` · <day>` after the name of a dated mention, and whether it shows as
   * past (`isDatePast`). The stored day is a UTC day, formatted in UTC so
   * every collaborator reads the same day, in the host's locale, and past
   * when it is before the viewer's local today. The title names the mode,
   * and says "Past" for a reader who cannot see red.
   */
  private _date() {
    const { date, dateMode } = readMentionDate(this.delta.attributes?.mention);
    if (date === undefined) return { past: false, suffix: nothing, title: '' };
    const day = new Intl.DateTimeFormat(formatLocale(this.std), {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(date);
    // ponytail: "now" is read at render, so a chip left open across midnight
    // turns red at its next render, not at midnight. A timer per chip if a
    // host ever shows a document all day long.
    const past = isDatePast(date, dateMode, Date.now(), 'utc');
    const say = (wording: readonly [string, string]) =>
      translateKey(this.std, ...wording);
    const mode = say(dateMode ? DATE_MODE_WORDINGS[dateMode] : DATE_MODE_DATE);
    const title = [`${mode}: ${day}`, past ? say(DATE_MODE_PAST) : '']
      .filter(Boolean)
      .join(' · ');
    return {
      past,
      suffix: html`<span class="affine-mention-date"> · ${day}</span>`,
      title,
    };
  }

  override render() {
    const { past, suffix, title } = this._date();
    const errorContent = html`<span
      data-selected=${this.selected}
      data-type="error"
      data-past=${past}
      title=${title || nothing}
      class="affine-mention"
      >${translateKey(this.std, ...MENTION_UNKNOWN_MEMBER)}${suffix}<v-text
        .str=${ZERO_WIDTH_FOR_EMBED_NODE}
      ></v-text
    ></span>`;

    const userService = this.std.getOptional(UserProvider);
    const memberId = this.delta.attributes?.mention?.member;
    if (!userService || !memberId) {
      return errorContent;
    }

    userService.revalidateUserInfo(memberId);
    const isLoading$ = userService.isLoading$(memberId);
    const userInfo$ = userService.userInfo$(memberId);

    if (userInfo$.value) {
      if (userInfo$.value.removed) {
        return html`<span
          data-selected=${this.selected}
          data-type="removed"
          data-past=${past}
          title=${title || nothing}
          class="affine-mention"
          >${translateKey(this.std, ...MENTION_INACTIVE_MEMBER)}${suffix}<v-text
            .str=${ZERO_WIDTH_FOR_EMBED_NODE}
          ></v-text
        ></span>`;
      } else {
        return html`<span
          data-selected=${this.selected}
          data-type="default"
          data-past=${past}
          title=${title || nothing}
          class="affine-mention"
          >@${userInfo$.value.name ??
          translateKey(
            this.std,
            ...MENTION_UNKNOWN_NAME_FALLBACK
          )}${suffix}<v-text .str=${ZERO_WIDTH_FOR_EMBED_NODE}></v-text
        ></span>`;
      }
    }

    if (isLoading$.value) {
      return html`<span
        data-selected=${this.selected}
        data-type="loading"
        class="affine-mention"
        >${translateKey(this.std, ...MENTION_LOADING)}<span class="dots"
          ><span class="dot">.</span><span class="dot">.</span
          ><span class="dot">.</span></span
        ><v-text .str=${ZERO_WIDTH_FOR_EMBED_NODE}></v-text
      ></span>`;
    }

    return errorContent;
  }

  @property({ type: Object })
  accessor delta: DeltaInsert<AffineTextAttributes> = {
    insert: ZERO_WIDTH_FOR_EMPTY_LINE,
    attributes: {},
  };

  @property({ type: Boolean })
  accessor selected = false;

  /** The inline editor the chip renders in: the date popover writes through it. */
  @property({ attribute: false })
  accessor editor: InlineEditor<AffineTextAttributes> | undefined = undefined;

  /** The index of the chip's embed char in `editor`'s text. */
  @property({ attribute: false })
  accessor startOffset = 0;

  @property({ attribute: false })
  accessor std!: BlockStdScope;
}
