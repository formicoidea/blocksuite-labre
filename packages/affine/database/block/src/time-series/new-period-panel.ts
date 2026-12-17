import { LoadingIcon } from '@labre/affine-components/icons';
import {
  createPopup,
  type PopupTarget,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import type { SeriesPeriod, Wording } from '@labre/affine-database-engine';
import { flip, offset, shift } from '@floating-ui/dom';
import { html, LitElement, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';

import {
  amountText,
  fromInputValue,
  periodText,
  positionInput,
  positionText,
  toInputValue,
} from './format.js';
import type {
  DatabaseSeriesHost,
  SeriesDraft,
  SeriesOutcome,
  SeriesViewRef,
  SeriesViewState,
} from './host.js';
import { seriesPanelStyles } from './styles.js';
import {
  DATABASE_SERIES_CANCEL,
  DATABASE_SERIES_CONFLICT,
  DATABASE_SERIES_FAILED,
  DATABASE_SERIES_NEW,
  DATABASE_SERIES_NEW_CREATE,
  DATABASE_SERIES_NEW_DATE,
  DATABASE_SERIES_NEW_EXCEPTION,
  DATABASE_SERIES_NEW_EXISTS,
  DATABASE_SERIES_NEW_INTACT,
  DATABASE_SERIES_NEW_INVALID,
  DATABASE_SERIES_NEW_KEPT,
  DATABASE_SERIES_NEW_KEPT_ROWS,
  DATABASE_SERIES_NEW_LABEL,
  DATABASE_SERIES_NEW_OPEN,
  DATABASE_SERIES_NEW_POSITION,
  DATABASE_SERIES_NEW_SCOPE,
  DATABASE_SERIES_NEW_STEP,
  DATABASE_SERIES_NEW_TO_ENTER,
  DATABASE_SERIES_REFUSED,
} from './translations.js';

/** What every series panel needs: the seam, the view, the words. */
export type SeriesChrome = {
  readonly host: DatabaseSeriesHost;
  readonly ref: SeriesViewRef;
  readonly t: Wording;
  /** `Intl` locale for dates and numbers (`hostLocale(std)`). */
  readonly locale: string;
};

export const OUTCOME_WORDING = {
  refused: DATABASE_SERIES_REFUSED,
  conflict: DATABASE_SERIES_CONFLICT,
  failed: DATABASE_SERIES_FAILED,
} as const;

/** The outcome's error wording, or `undefined` when it succeeded. */
export function outcomeError(outcome: SeriesOutcome) {
  return outcome.status in OUTCOME_WORDING
    ? OUTCOME_WORDING[outcome.status as keyof typeof OUTCOME_WORDING]
    : undefined;
}

/** A thrown host call reads as a failure: the panel stays, nothing moved. */
export async function runSafely(
  host: DatabaseSeriesHost,
  command: Parameters<DatabaseSeriesHost['run']>[0]
): Promise<SeriesOutcome> {
  try {
    return await host.run(command);
  } catch (error) {
    console.error(error);
    return { status: 'failed' };
  }
}

const newRequestId = () => crypto.randomUUID();

/**
 * « New reading » (PRD J, « Fenêtre Nouveau relevé »; plan P2 contract 2):
 * the small panel anchored to its button. The proposed position first and
 * editable, an optional label, what is kept, what is to enter, the previous
 * reading left intact, the step. « Cancel » or Escape writes nothing;
 * « Create and enter » asks the host for exactly the position shown (two
 * people creating the same date meet on one reading), then shows it.
 *
 * The request id is the intent: kept across retries of the same position
 * and label (a replay after a network cut finds the reading it created),
 * renewed when either changes.
 */
export class DatabaseSeriesNewPeriod extends LitElement {
  static override styles = seriesPanelStyles;

  @property({ attribute: false })
  accessor chrome!: SeriesChrome;

  @property({ attribute: false })
  accessor series!: SeriesViewState;

  /** Told the period shown once it exists; the opener then focuses a cell. */
  @property({ attribute: false })
  accessor onDone: (period: SeriesPeriod) => void = () => {};

  @property({ attribute: false })
  accessor onCancel: () => void = () => {};

  @state()
  accessor draft: SeriesDraft | undefined = undefined;

  @state()
  accessor proposed: number | undefined = undefined;

  /** `undefined` while the field cannot be read. */
  @state()
  accessor position: number | undefined = undefined;

  @state()
  accessor label = '';

  @state()
  accessor busy = false;

  @state()
  accessor error:
    | (typeof OUTCOME_WORDING)[keyof typeof OUTCOME_WORDING]
    | undefined = undefined;

  @query('#series-position')
  accessor positionField!: HTMLInputElement | null;

  private requestId = newRequestId();
  private asked = 0;

  override connectedCallback() {
    super.connectedCallback();
    this.setAttribute('role', 'dialog');
    this.setAttribute('aria-modal', 'false');
    this.ask(undefined);
  }

  override firstUpdated() {
    this.setAttribute('aria-label', this.chrome.t(DATABASE_SERIES_NEW));
  }

  /** The host's draft for `position`; a later ask wins over an earlier one. */
  /** Never rejects: a failed draft shows the failure wording. */
  private ask(position: number | undefined) {
    void this.askDraft(position);
  }

  private async askDraft(position: number | undefined) {
    const asked = ++this.asked;
    try {
      const draft = await this.chrome.host.draft(this.chrome.ref, position);
      if (asked !== this.asked) return;
      this.draft = draft;
      if (this.proposed !== undefined) return;
      this.proposed = draft.position;
      this.position = draft.position;
      await this.updateComplete;
      this.positionField?.focus();
    } catch (error) {
      console.error(error);
      if (asked === this.asked) this.error = OUTCOME_WORDING.failed;
    }
  }

  private readonly onPosition = (event: Event) => {
    const { axis, step } = this.series;
    const value = (event.target as HTMLInputElement).value;
    this.position = fromInputValue(value, axis, step);
    this.requestId = newRequestId();
    this.error = undefined;
    if (this.position !== undefined) this.ask(this.position);
  };

  private readonly onLabel = (event: Event) => {
    this.label = (event.target as HTMLInputElement).value;
    this.requestId = newRequestId();
  };

  private readonly submit = async (event: Event) => {
    event.preventDefault();
    const { host, ref } = this.chrome;
    const position = this.position;
    if (this.busy || position === undefined || !this.draft) return;
    this.busy = true;
    this.error = undefined;
    // A draft of the previous position may still be the last one answered
    // (a date typed then Enter in one tick): its reading is not this one.
    // Creating is safe then, the host meets an existing position on it.
    const existing =
      this.draft.position === position ? this.draft.existing : undefined;
    const outcome: SeriesOutcome = existing
      ? { status: 'existing', period: existing }
      : await runSafely(host, {
          type: 'create-period',
          ref,
          requestId: this.requestId,
          position,
          ...(this.label.trim() ? { label: this.label.trim() } : {}),
        });
    if (outcome.status !== 'created' && outcome.status !== 'existing') {
      this.busy = false;
      this.error = outcomeError(outcome);
      return;
    }
    const shown = await runSafely(host, {
      type: 'show',
      ref,
      periodId: outcome.period.id,
    });
    this.busy = false;
    if (shown.status !== 'done') {
      this.error = outcomeError(shown);
      return;
    }
    this.onDone(outcome.period);
  };

  private readonly cancel = () => {
    this.onCancel();
  };

  override render() {
    const { t, locale } = this.chrome;
    const { axis, step, properties } = this.series;
    const draft = this.draft;
    const input = positionInput(axis, step);
    const stepText = amountText(t, step.amount, step.unit);
    const edited =
      this.position !== undefined && this.position !== this.proposed;
    const temporal = properties.filter(p => p.temporal);
    const common = properties.filter(p => !p.temporal).map(p => p.name);
    const unitHint =
      axis.kind === 'relative' && this.position !== undefined
        ? positionText(t, locale, this.position, axis, step)
        : undefined;
    return html`<form @submit=${this.submit} novalidate>
      <h2>${t(DATABASE_SERIES_NEW)}</h2>
      <div class="field">
        <label for="series-position"
          >${t(
            axis.kind === 'relative'
              ? DATABASE_SERIES_NEW_POSITION
              : DATABASE_SERIES_NEW_DATE
          )}</label
        >
        <input
          id="series-position"
          data-testid="series-new-position"
          type=${input.type}
          step=${input.step}
          min=${input.type === 'number' ? '0' : nothing}
          .value=${
            this.proposed === undefined
              ? ''
              : toInputValue(this.position ?? this.proposed, axis, step)
          }
          ?disabled=${this.proposed === undefined}
          aria-invalid=${this.position === undefined ? 'true' : 'false'}
          aria-describedby="series-step"
          @change=${this.onPosition}
        />
        ${unitHint ? html`<p class="hint">${unitHint}</p>` : nothing}
        <p class="hint" id="series-step">
          ${t(
            edited ? DATABASE_SERIES_NEW_EXCEPTION : DATABASE_SERIES_NEW_STEP,
            {
              step: stepText,
            }
          )}
        </p>
        ${
          this.position === undefined && this.proposed !== undefined
            ? html`<p class="error" role="alert">
              ${t(DATABASE_SERIES_NEW_INVALID)}
            </p>`
            : nothing
        }
      </div>
      ${
        draft?.existing
          ? html`<p class="summary" role="status" data-testid="series-new-exists">
            ${t(DATABASE_SERIES_NEW_EXISTS, {
              period: periodText(t, locale, draft.existing, axis, step),
            })}
          </p>`
          : nothing
      }
      <div class="field">
        <label for="series-label">${t(DATABASE_SERIES_NEW_LABEL)}</label>
        <input
          id="series-label"
          data-testid="series-new-label"
          .value=${this.label}
          ?disabled=${Boolean(draft?.existing)}
          @input=${this.onLabel}
        />
      </div>
      ${
        draft
          ? html`<div class="summary" data-testid="series-new-summary">
            <p>
              ${
                common.length
                  ? t(DATABASE_SERIES_NEW_KEPT, {
                      count: draft.rows,
                      properties: common.join(', '),
                    })
                  : t(DATABASE_SERIES_NEW_KEPT_ROWS, { count: draft.rows })
              }
            </p>
            <div>
              <span class="label">${t(DATABASE_SERIES_NEW_TO_ENTER)}</span>
              <div class="chips">
                ${temporal.map(p => html`<span class="chip">${p.name}</span>`)}
              </div>
            </div>
            ${
              draft.previous
                ? html`<p>
                  ${t(DATABASE_SERIES_NEW_INTACT, {
                    period: periodText(t, locale, draft.previous, axis, step),
                  })}
                </p>`
                : nothing
            }
            <p class="hint">${t(DATABASE_SERIES_NEW_SCOPE)}</p>
          </div>`
          : nothing
      }
      ${
        this.error
          ? html`<p class="error" role="alert">${t(this.error)}</p>`
          : nothing
      }
      <div class="actions">
        <button type="button" data-testid="series-new-cancel" @click=${this.cancel}>
          ${t(DATABASE_SERIES_CANCEL)}
        </button>
        <button
          type="submit"
          class="primary"
          data-testid="series-new-create"
          ?disabled=${this.busy || !draft || this.position === undefined}
          aria-busy=${this.busy ? 'true' : 'false'}
        >
          ${this.busy ? LoadingIcon() : nothing}
          ${t(draft?.existing ? DATABASE_SERIES_NEW_OPEN : DATABASE_SERIES_NEW_CREATE)}
        </button>
      </div>
    </form>`;
  }
}

/** Panel offset from its anchor and window margin, in px (DESIGN.md). */
const ANCHOR_GAP = 4;
const WINDOW_MARGIN = 8;

/**
 * Open a series panel under `anchor`, flipping above near the bottom of the
 * window. Closing (Escape, a click outside, `close()`) gives the focus back
 * to the anchor unless the panel moved it on purpose (`keepFocus`).
 */
export function popSeriesPanel<T extends HTMLElement>(
  at: HTMLElement | PopupTarget,
  panel: T,
  onClose?: () => void
): { close: (keepFocus?: boolean) => void } {
  const target = at instanceof HTMLElement ? popupTargetFromElement(at) : at;
  const anchor = target.element;
  const end = target.popupStart();
  anchor?.setAttribute('aria-expanded', 'true');
  let keep = false;
  const close = createPopup(target, panel, {
    middleware: [
      offset(ANCHOR_GAP),
      flip(),
      shift({ crossAxis: true, padding: WINDOW_MARGIN }),
    ],
    onClose: () => {
      end();
      anchor?.setAttribute('aria-expanded', 'false');
      onClose?.();
      if (!keep && anchor?.isConnected) anchor.focus();
    },
  });
  return {
    close: (keepFocus = false) => {
      keep = keepFocus;
      close();
    },
  };
}

export function popNewPeriodPanel(
  anchor: HTMLElement,
  chrome: SeriesChrome,
  series: SeriesViewState,
  onDone: (period: SeriesPeriod) => void
) {
  const panel = document.createElement(
    'affine-series-new-period'
  ) as DatabaseSeriesNewPeriod;
  panel.chrome = chrome;
  panel.series = series;
  const popup = popSeriesPanel(anchor, panel);
  panel.onCancel = () => popup.close();
  panel.onDone = period => {
    popup.close(true);
    onDone(period);
  };
  return popup;
}
