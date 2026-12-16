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
  DATABASE_SERIES_COMPARE,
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
 * The readings of a view (PRD J, « Navigation »): Previous, a searchable
 * period picker, Next, Latest, Compare, « Correct this reading » on an older
 * one, and « New reading ». Every gesture is a command to the host, which
 * keeps this viewer's position: the bar holds nothing but the open state of
 * its own menus. Drawn only on a source whose series is enabled.
 */
export class DatabaseSeriesBar extends SignalWatcher(LitElement) {
  static override styles = css`
    :host {
      display: block;
      font-family: var(--affine-font-family);
      font-size: 14px;
      color: var(--affine-text-primary-color);
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
      min-height: 40px;
      padding: 4px 0;
    }
    .group {
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }
    .spacer {
      flex: 1;
    }
    button {
      font: inherit;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-height: 28px;
      padding: 0 8px;
      border: 1px solid transparent;
      border-radius: 4px;
      background: transparent;
      color: inherit;
      cursor: pointer;
    }
    button.icon {
      padding: 0 2px;
      min-width: 28px;
      justify-content: center;
    }
    button:hover:not(:disabled),
    button.active,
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
      outline-offset: 1px;
    }
    button.outlined {
      border-color: var(--affine-border-color);
    }
    button.primary {
      background: var(--affine-primary-color);
      color: var(--affine-white);
    }
    button.primary:hover {
      background: var(--affine-primary-color);
      opacity: 0.9;
    }
    svg {
      width: 20px;
      height: 20px;
    }
    .badge {
      padding: 0 6px;
      border-radius: 4px;
      font-size: 12px;
      line-height: 20px;
      color: var(--affine-text-secondary-color);
      background: var(--affine-hover-color);
    }
    .compare {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding-left: 6px;
      border-radius: 4px;
      background: var(--affine-hover-color);
    }
    .error {
      flex-basis: 100%;
      margin: 0;
      font-size: 12px;
      color: var(--affine-error-color);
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

  private pickPeriod(
    anchor: HTMLElement,
    series: SeriesViewState,
    current: string | undefined,
    pick: (period: SeriesPeriod) => void,
    title: string,
    extra: ReturnType<typeof menu.action>[] = []
  ) {
    const chrome = this.chrome;
    if (!chrome) return;
    const { t, locale } = chrome;
    anchor.setAttribute('aria-expanded', 'true');
    popMenu(popupTargetFromElement(anchor), {
      options: {
        title: { text: title },
        search: { placeholder: t(DATABASE_SERIES_PICK) },
        testId: 'series-period-menu',
        onClose: () => anchor.setAttribute('aria-expanded', 'false'),
        items: [
          ...extra,
          // Latest first: the reading one looks for most.
          ...[...series.periods].reverse().map(period =>
            menu.action({
              name: periodText(t, locale, period, series.axis, series.step),
              isSelected: period.id === current,
              testId: `series-period-${period.id}`,
              select: () => pick(period),
            })
          ),
        ],
      },
    });
  }

  private renderBar(series: SeriesViewState) {
    const chrome = this.chrome;
    if (!chrome) return nothing;
    const { t, locale } = chrome;
    const { periods, rights } = series;
    const shown = shownPeriod(series);
    const index = shown ? periods.indexOf(shown) : -1;
    const latest = periods.at(-1);
    const past = shown !== undefined && shown !== latest;
    const compared = periods.find(p => p.id === series.compareId);
    const text = (period: SeriesPeriod | undefined) =>
      periodText(t, locale, period, series.axis, series.step);
    const temporal = series.properties.filter(p => p.temporal).map(p => p.id);

    return html`<div
      class="bar"
      role="toolbar"
      aria-label=${t(DATABASE_SERIES_BAR)}
      data-testid="series-bar"
    >
      <div class="group">
        <button
          class="icon"
          data-testid="series-previous"
          aria-label=${t(DATABASE_SERIES_PREVIOUS)}
          title=${t(DATABASE_SERIES_PREVIOUS)}
          ?disabled=${index <= 0}
          @click=${() => this.show(periods[index - 1]?.id)}
        >
          ${ArrowLeftSmallIcon()}
        </button>
        <button
          class="outlined"
          data-testid="series-period"
          aria-haspopup="menu"
          aria-expanded="false"
          ?disabled=${!periods.length}
          @click=${(event: MouseEvent) =>
            this.pickPeriod(
              event.currentTarget as HTMLElement,
              series,
              shown?.id,
              period => this.show(period === latest ? undefined : period.id),
              t(DATABASE_SERIES_PICK)
            )}
        >
          ${text(shown)} ${ArrowDownSmallIcon()}
        </button>
        <button
          class="icon"
          data-testid="series-next"
          aria-label=${t(DATABASE_SERIES_NEXT)}
          title=${t(DATABASE_SERIES_NEXT)}
          ?disabled=${index < 0 || index >= periods.length - 1}
          @click=${() => {
            const next = periods[index + 1];
            this.show(next === latest ? undefined : next?.id);
          }}
        >
          ${ArrowRightSmallIcon()}
        </button>
        <button
          data-testid="series-latest"
          ?disabled=${!past}
          @click=${() => this.show(undefined)}
        >
          ${t(DATABASE_SERIES_LATEST)}
        </button>
      </div>
      ${
        compared
          ? html`<span class="compare" data-testid="series-compared">
            ${t(DATABASE_SERIES_COMPARE_WITH)} ${text(compared)}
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
          : html`<button
            data-testid="series-compare"
            aria-haspopup="menu"
            aria-expanded="false"
            ?disabled=${periods.length < COMPARABLE}
            @click=${(event: MouseEvent) =>
              this.pickPeriod(
                event.currentTarget as HTMLElement,
                { ...series, periods: periods.filter(p => p !== shown) },
                undefined,
                period =>
                  void this.send({ type: 'compare', periodId: period.id }),
                t(DATABASE_SERIES_COMPARE_WITH)
              )}
          >
            ${t(DATABASE_SERIES_COMPARE)}
          </button>`
      }
      ${
        past && !series.correcting
          ? html`<span class="badge" data-testid="series-past"
              >${t(DATABASE_SERIES_PAST_READ_ONLY)}</span
            >
            ${
              rights.correct
                ? html`<button
                  class="outlined"
                  data-testid="series-correct"
                  @click=${() =>
                    void this.send({ type: 'correct', correcting: true })}
                >
                  ${t(DATABASE_SERIES_CORRECT)}
                </button>`
                : nothing
            }`
          : nothing
      }
      ${
        past && series.correcting
          ? html`<span class="badge" role="status" data-testid="series-correcting"
              >${t(DATABASE_SERIES_CORRECTING)}</span
            >
            <button
              class="outlined"
              data-testid="series-correct-done"
              @click=${() =>
                void this.send({ type: 'correct', correcting: false })}
            >
              ${t(DATABASE_SERIES_CORRECT_DONE)}
            </button>`
          : nothing
      }
      <span class="spacer"></span>
      ${
        rights.createPeriod
          ? html`<button
            class="primary"
            data-testid="series-new"
            aria-haspopup="dialog"
            aria-expanded="false"
            @click=${(event: MouseEvent) =>
              popNewPeriodPanel(
                event.currentTarget as HTMLElement,
                chrome,
                series,
                period => this.onEnter(period, temporal)
              )}
          >
            ${PlusIcon()} ${t(DATABASE_SERIES_NEW)}
          </button>`
          : nothing
      }
      ${
        this.error
          ? html`<p class="error" role="alert">${t(this.error)}</p>`
          : nothing
      }
    </div>`;
  }

  override render() {
    const series = this.state$?.value;
    if (!this.chrome || !series?.enabled) return nothing;
    return html`${this.renderBar(series)}
    ${
      series.compareId
        ? html`<affine-series-comparison
          .chrome=${this.chrome}
          .series=${series}
        ></affine-series-comparison>`
        : nothing
    }`;
  }
}
