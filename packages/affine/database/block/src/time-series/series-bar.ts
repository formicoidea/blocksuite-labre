import {
  menu,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import type { SeriesPeriod } from '@labre/affine-database-engine';
import { SignalWatcher } from '@labre/global/lit';
import {
  ArrowDownSmallIcon,
  ArrowLeftSmallIcon,
  ArrowRightSmallIcon,
  CloseIcon,
  EditIcon,
  HistoryIcon,
  LockIcon,
  PlusIcon,
} from '@blocksuite/icons/lit';
import type { ReadonlySignal } from '@preact/signals-core';
import { css, html, LitElement, nothing, type PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';

import { periodText } from './format.js';
import {
  type SeriesCommand,
  type SeriesViewState,
  shownPeriod,
  temporalPropertyIds,
} from './host.js';
import {
  outcomeError,
  OUTCOME_WORDING,
  popNewPeriodPanel,
  runSafely,
  type SeriesChrome,
} from './new-period-panel.js';
import {
  DATABASE_SERIES_BAR,
  DATABASE_SERIES_COMPARE_STOP,
  DATABASE_SERIES_COMPARE_WITH,
  DATABASE_SERIES_CORRECT,
  DATABASE_SERIES_CORRECT_DONE,
  DATABASE_SERIES_CORRECTING,
  DATABASE_SERIES_LATEST,
  DATABASE_SERIES_NEW,
  DATABASE_SERIES_NEXT,
  DATABASE_SERIES_PAST_READ_ONLY,
  DATABASE_SERIES_PICK,
  DATABASE_SERIES_PREVIOUS,
} from './translations.js';

/** Two readings at least: one shown, one to compare it with. */
const COMPARABLE = 2;

type Distribute<T> = T extends unknown ? Omit<T, 'ref'> : never;

/**
 * The readings of a view (PRD J, « Navigation »), as one capsule in the
 * view's toolbar row, beside the base's own tools (PO recette of P2: a
 * second row under the toolbar read as part of the base, and a third once
 * the filters showed). The capsule holds what the viewer must always see:
 * Previous, the reading shown (a lock when it is an older one, read only),
 * Next, and the two states that change what a gesture does, comparing and
 * correcting, each with its way out. Everything else is one menu on the
 * reading: « New reading », Latest, « Correct this reading », « Compare
 * with », then every reading. So a view without « New » (a chart, a locked
 * source, an inline table without the host's menu) still reaches all of
 * it; the host's menu beside « New » offers « New reading » too
 * (`DatabaseNewRowMenuRequest.newReading`).
 *
 * The host element is `display: contents`: the capsule is an item of the
 * toolbar row, and the comparison or an error, when there is one, a full
 * line after it (`order: 1`), never a permanent row.
 *
 * Every gesture is a command to the host, which keeps this viewer's
 * position: the capsule holds nothing but the open state of its own menus.
 * Drawn only on a source whose series is enabled.
 */
export class DatabaseSeriesBar extends SignalWatcher(LitElement) {
  static override styles = css`
    :host {
      display: contents;
      font-family: var(--affine-font-family);
      font-size: 14px;
      color: var(--affine-text-primary-color);
    }
    * {
      box-sizing: border-box;
    }
    .capsule {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      min-width: 0;
      max-width: 100%;
      min-height: 32px;
      padding: 2px;
      border: 1px solid var(--affine-border-color);
      border-radius: 8px;
      background: var(--affine-background-secondary-color);
    }
    .capsule[data-correcting] {
      border-color: var(--affine-primary-color);
    }
    button {
      font: inherit;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      height: 26px;
      padding: 0 6px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: inherit;
      white-space: nowrap;
      cursor: pointer;
    }
    button.icon {
      flex: none;
      width: 26px;
      padding: 0;
      justify-content: center;
    }
    button:hover:not(:disabled),
    button[aria-expanded='true'] {
      background: var(--affine-hover-color);
    }
    button:disabled {
      color: var(--affine-text-disable-color);
      cursor: default;
    }
    button:focus-visible {
      outline: 2px solid
        var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -2px;
    }
    svg {
      flex: none;
      width: 20px;
      height: 20px;
    }
    .period {
      font-weight: 500;
    }
    .period > svg:first-child,
    .lock {
      color: var(--affine-icon-color);
    }
    .lock {
      display: inline-flex;
    }
    .text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .period .text {
      max-width: 20ch;
    }
    .segment {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      min-width: 0;
      margin-left: 2px;
      padding-left: 8px;
      border-left: 1px solid var(--affine-border-color);
      color: var(--affine-text-secondary-color);
    }
    .segment .text {
      max-width: 24ch;
    }
    .segment button {
      color: var(--affine-text-primary-color);
    }
    .below {
      flex: 1 0 100%;
      order: 1;
      min-width: 0;
    }
    .error {
      margin: 0;
      font-size: 12px;
      color: var(--affine-error-color);
    }
    /* Narrow, the arrows go first: the reading's menu lists every reading. */
    @media (max-width: 640px) {
      .step {
        display: none;
      }
    }
    /* A finger needs 44px: the host's touch-target floor (P7). */
    @media (pointer: coarse) {
      button {
        height: 44px;
      }
      button.icon {
        width: 44px;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      button {
        transition: background-color 150ms;
      }
    }
  `;

  /** Absent: no host series, nothing drawn. */
  @property({ attribute: false })
  accessor chrome: SeriesChrome | undefined = undefined;

  /** Focus the first cell to enter, once « Create and enter » shows a period. */
  @property({ attribute: false })
  accessor onEnter: (period: SeriesPeriod, propertyIds: string[]) => void =
    () => {};

  @state()
  accessor error:
    | (typeof OUTCOME_WORDING)[keyof typeof OUTCOME_WORDING]
    | undefined = undefined;

  private state$: ReadonlySignal<SeriesViewState | null> | undefined;
  private stateKey = '';

  override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('chrome')) return;
    const ref = this.chrome?.ref;
    const key = ref ? JSON.stringify(ref) : '';
    if (key === this.stateKey) return;
    this.stateKey = key;
    this.state$ = ref && this.chrome?.host.state(ref);
  }

  private async send(command: Distribute<SeriesCommand>) {
    const chrome = this.chrome;
    if (!chrome) return;
    this.error = undefined;
    const outcome = await runSafely(chrome.host, {
      ...command,
      ref: chrome.ref,
    } as SeriesCommand);
    this.error = outcomeError(outcome);
  }

  private show(periodId: string | undefined) {
    void this.send({ type: 'show', ...(periodId ? { periodId } : {}) });
  }

  private text(series: SeriesViewState, period: SeriesPeriod | undefined) {
    const chrome = this.chrome;
    if (!chrome) return '';
    return periodText(
      chrome.t,
      chrome.locale,
      period,
      series.axis,
      series.step
    );
  }

  /** Latest first: the reading one looks for most. */
  private periodItems(
    series: SeriesViewState,
    periods: readonly SeriesPeriod[],
    current: string | undefined,
    pick: (period: SeriesPeriod) => void
  ) {
    return [...periods].reverse().map(period =>
      menu.action({
        name: this.text(series, period),
        isSelected: period.id === current,
        testId: `series-period-${period.id}`,
        select: () => pick(period),
      })
    );
  }

  /**
   * The reading's menu. « New reading » opens its panel once the menu has
   * closed, so the menu's own close never takes the anchor's state from it.
   */
  private openMenu(anchor: HTMLElement, series: SeriesViewState) {
    const chrome = this.chrome;
    if (!chrome) return;
    const { t } = chrome;
    const { periods, rights } = series;
    const shown = shownPeriod(series);
    const latest = periods.at(-1);
    const past = shown !== undefined && shown !== latest;
    const search = { placeholder: t(DATABASE_SERIES_PICK) };
    let afterClose: (() => void) | undefined;
    anchor.setAttribute('aria-expanded', 'true');
    popMenu(popupTargetFromElement(anchor), {
      options: {
        title: { text: t(DATABASE_SERIES_BAR) },
        search,
        testId: 'series-period-menu',
        onClose: () => {
          anchor.setAttribute('aria-expanded', 'false');
          if (afterClose) queueMicrotask(afterClose);
        },
        items: [
          menu.group({
            items: [
              menu.action({
                name: t(DATABASE_SERIES_NEW),
                prefix: PlusIcon(),
                testId: 'series-new',
                hide: () => !rights.createPeriod,
                select: () => {
                  afterClose = () => this.openNewPeriod(anchor, series);
                },
              }),
              menu.action({
                name: t(DATABASE_SERIES_LATEST),
                testId: 'series-latest',
                hide: () => !past,
                select: () => this.show(undefined),
              }),
              menu.action({
                name: t(DATABASE_SERIES_CORRECT),
                prefix: EditIcon(),
                testId: 'series-correct',
                hide: () => !past || series.correcting || !rights.correct,
                select: () =>
                  void this.send({ type: 'correct', correcting: true }),
              }),
              menu.subMenu({
                name: t(DATABASE_SERIES_COMPARE_WITH),
                testId: 'series-compare',
                hide: () => periods.length < COMPARABLE,
                options: {
                  title: { text: t(DATABASE_SERIES_COMPARE_WITH) },
                  search,
                  items: this.periodItems(
                    series,
                    periods.filter(p => p !== shown),
                    series.compareId,
                    period =>
                      void this.send({ type: 'compare', periodId: period.id })
                  ),
                },
              }),
            ],
          }),
          menu.group({
            items: this.periodItems(series, periods, shown?.id, period =>
              this.show(period === latest ? undefined : period.id)
            ),
          }),
        ],
      },
    });
  }

  private openNewPeriod(anchor: HTMLElement, series: SeriesViewState) {
    const chrome = this.chrome;
    if (!chrome || !anchor.isConnected) return;
    popNewPeriodPanel(anchor, chrome, series, period =>
      this.onEnter(period, temporalPropertyIds(series))
    );
  }

  private renderCapsule(series: SeriesViewState) {
    const chrome = this.chrome;
    if (!chrome) return nothing;
    const { t } = chrome;
    const { periods, rights } = series;
    const shown = shownPeriod(series);
    const index = shown ? periods.indexOf(shown) : -1;
    const latest = periods.at(-1);
    const past = shown !== undefined && shown !== latest;
    const correcting = past && series.correcting;
    const compared = periods.find(p => p.id === series.compareId);
    const showAt = (period: SeriesPeriod | undefined) =>
      this.show(period === latest ? undefined : period?.id);

    return html`<div
      class="capsule"
      role="toolbar"
      aria-label=${t(DATABASE_SERIES_BAR)}
      data-testid="series-bar"
      ?data-correcting=${correcting}
    >
      <button
        class="icon step"
        data-testid="series-previous"
        aria-label=${t(DATABASE_SERIES_PREVIOUS)}
        title=${t(DATABASE_SERIES_PREVIOUS)}
        ?disabled=${index <= 0}
        @click=${() => showAt(periods[index - 1])}
      >
        ${ArrowLeftSmallIcon()}
      </button>
      <button
        class="period"
        data-testid="series-period"
        aria-haspopup="menu"
        aria-expanded="false"
        title=${t(DATABASE_SERIES_PICK)}
        ?disabled=${!periods.length && !rights.createPeriod}
        @click=${(event: MouseEvent) =>
          this.openMenu(event.currentTarget as HTMLElement, series)}
      >
        ${HistoryIcon()}
        ${
          past && !correcting
            ? html`<span
              class="lock"
              role="img"
              data-testid="series-past"
              aria-label=${t(DATABASE_SERIES_PAST_READ_ONLY)}
              title=${t(DATABASE_SERIES_PAST_READ_ONLY)}
              >${LockIcon()}</span
            >`
            : nothing
        }
        <span class="text">${this.text(series, shown)}</span>
        ${ArrowDownSmallIcon()}
      </button>
      <button
        class="icon step"
        data-testid="series-next"
        aria-label=${t(DATABASE_SERIES_NEXT)}
        title=${t(DATABASE_SERIES_NEXT)}
        ?disabled=${index < 0 || index >= periods.length - 1}
        @click=${() => showAt(periods[index + 1])}
      >
        ${ArrowRightSmallIcon()}
      </button>
      ${
        compared
          ? html`<span class="segment" data-testid="series-compared">
            <span class="text" title=${`${t(DATABASE_SERIES_COMPARE_WITH)} ${this.text(series, compared)}`}
              >${t(DATABASE_SERIES_COMPARE_WITH)}
              ${this.text(series, compared)}</span
            >
            <button
              class="icon"
              aria-label=${t(DATABASE_SERIES_COMPARE_STOP)}
              title=${t(DATABASE_SERIES_COMPARE_STOP)}
              data-testid="series-compare-stop"
              @click=${() => void this.send({ type: 'compare' })}
            >
              ${CloseIcon()}
            </button>
          </span>`
          : nothing
      }
      ${
        correcting
          ? html`<span class="segment">
            <span
              class="text"
              role="status"
              data-testid="series-correcting"
              title=${t(DATABASE_SERIES_CORRECTING)}
              >${t(DATABASE_SERIES_CORRECTING)}</span
            >
            <button
              data-testid="series-correct-done"
              @click=${() =>
                void this.send({ type: 'correct', correcting: false })}
            >
              ${t(DATABASE_SERIES_CORRECT_DONE)}
            </button>
          </span>`
          : nothing
      }
    </div>`;
  }

  override render() {
    const series = this.state$?.value;
    if (!this.chrome || !series?.enabled) return nothing;
    const below = this.error || series.compareId;
    return html`${this.renderCapsule(series)}
    ${
      below
        ? html`<div class="below">
          ${
            this.error
              ? html`<p class="error" role="alert">${this.chrome.t(this.error)}</p>`
              : nothing
          }
          ${
            series.compareId
              ? html`<affine-series-comparison
                .chrome=${this.chrome}
                .series=${series}
              ></affine-series-comparison>`
              : nothing
          }
        </div>`
        : nothing
    }`;
  }
}
