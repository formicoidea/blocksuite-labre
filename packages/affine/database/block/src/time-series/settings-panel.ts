import { LoadingIcon } from '@labre/affine-components/icons';
import type { PopupTarget } from '@labre/affine-components/context-menu';
import type { SeriesAxis, SeriesStep } from '@labre/affine-database-engine';
import { html, LitElement, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';

import {
  CALENDAR_UNITS,
  FIXED_UNITS,
  fromInputValue,
  isFixed,
  localTimeZone,
  periodText,
  positionInput,
  toInputValue,
  type Unit,
} from './format.js';
import type { SeriesViewState } from './host.js';
import {
  outcomeError,
  OUTCOME_WORDING,
  popSeriesPanel,
  runSafely,
  type SeriesChrome,
} from './new-period-panel.js';
import { seriesPanelStyles } from './styles.js';
import {
  DATABASE_SERIES_CANCEL,
  DATABASE_SERIES_NEW_SCOPE,
  DATABASE_SERIES_SETTINGS,
  DATABASE_SERIES_SETTINGS_AXIS,
  DATABASE_SERIES_SETTINGS_CLOCK,
  DATABASE_SERIES_SETTINGS_FIRST,
  DATABASE_SERIES_SETTINGS_FIRST_HINT,
  DATABASE_SERIES_SETTINGS_NONE,
  DATABASE_SERIES_SETTINGS_PROPERTIES,
  DATABASE_SERIES_SETTINGS_PROPERTIES_HINT,
  DATABASE_SERIES_SETTINGS_RELATIVE,
  DATABASE_SERIES_SETTINGS_SAVE,
  DATABASE_SERIES_SETTINGS_START,
  DATABASE_SERIES_SETTINGS_STEP,
  DATABASE_SERIES_UNITS,
} from './translations.js';

/** A new series: one week, on the viewer's clock. */
const DEFAULT_STEP: SeriesStep = { amount: 1, unit: 'week' };

/**
 * Track a source over time (PRD J, « Saisie », criteria J2 and J3): which
 * properties vary, the clock or a relative axis, the default step, and the
 * reading the current values belong to. Nothing is written before « Start
 * tracking »; a property newly made variable on an enabled series must name
 * the existing reading its current value goes to, so no past value is
 * invented. The axis of an enabled series is not offered again: changing it
 * would reinterpret every stored position (PRD J8).
 */
export class DatabaseSeriesSettings extends LitElement {
  static override styles = seriesPanelStyles;

  @property({ attribute: false })
  accessor chrome!: SeriesChrome;

  @property({ attribute: false })
  accessor series!: SeriesViewState;

  @property({ attribute: false })
  accessor onDone: () => void = () => {};

  @property({ attribute: false })
  accessor onCancel: () => void = () => {};

  @state()
  accessor temporal = new Set<string>();

  @state()
  accessor axis: SeriesAxis = { kind: 'absolute', timeZone: localTimeZone() };

  @state()
  accessor step: SeriesStep = DEFAULT_STEP;

  @state()
  accessor first: number | undefined = Date.now();

  @state()
  accessor busy = false;

  @state()
  accessor error:
    | (typeof OUTCOME_WORDING)[keyof typeof OUTCOME_WORDING]
    | undefined = undefined;

  private readonly requestId = crypto.randomUUID();

  override connectedCallback() {
    super.connectedCallback();
    this.setAttribute('role', 'dialog');
    const series = this.series;
    this.temporal = new Set(
      series.properties.filter(p => p.temporal).map(p => p.id)
    );
    if (series.enabled) {
      this.axis = series.axis;
      this.step = series.step;
      this.first = series.periods.at(-1)?.position;
    }
  }

  override firstUpdated() {
    this.setAttribute('aria-label', this.chrome.t(DATABASE_SERIES_SETTINGS));
    this.renderRoot.querySelector<HTMLElement>('input')?.focus();
  }

  private toggle(id: string, on: boolean) {
    const next = new Set(this.temporal);
    if (on) next.add(id);
    else next.delete(id);
    this.temporal = next;
  }

  private setAxis(kind: SeriesAxis['kind']) {
    if (kind === this.axis.kind) return;
    this.axis =
      kind === 'relative' ? { kind } : { kind, timeZone: localTimeZone() };
    if (kind === 'relative' && !isFixed(this.step.unit)) {
      this.step = { amount: 1, unit: 'millisecond' };
    }
    this.first = kind === 'relative' ? 0 : Date.now();
  }

  private readonly submit = async (event: Event) => {
    event.preventDefault();
    const first = this.first;
    if (this.busy || !this.temporal.size || first === undefined) return;
    if (!(this.step.amount > 0)) return;
    this.busy = true;
    this.error = undefined;
    const { host, ref } = this.chrome;
    const outcome = await runSafely(host, {
      type: 'configure',
      ref,
      requestId: this.requestId,
      axis: this.axis,
      step: this.step,
      propertyIds: [...this.temporal],
      first: { position: first },
    });
    this.busy = false;
    this.error = outcomeError(outcome);
    if (!this.error) this.onDone();
  };

  private renderFirst() {
    const { t, locale } = this.chrome;
    const { enabled, periods } = this.series;
    if (enabled) {
      // An existing reading, never a new date: J2.
      return html`<select
        id="series-first"
        data-testid="series-settings-first"
        @change=${(event: Event) => {
          this.first = Number((event.target as HTMLSelectElement).value);
        }}
      >
        ${[...periods].reverse().map(
          period =>
            html`<option
              value=${String(period.position)}
              ?selected=${period.position === this.first}
            >
              ${periodText(t, locale, period, this.axis, this.step)}
            </option>`
        )}
      </select>`;
    }
    const input = positionInput(this.axis, this.step);
    return html`<input
      id="series-first"
      data-testid="series-settings-first"
      type=${input.type}
      step=${input.step}
      min=${input.type === 'number' ? '0' : nothing}
      .value=${
        this.first === undefined
          ? ''
          : toInputValue(this.first, this.axis, this.step)
      }
      aria-invalid=${this.first === undefined ? 'true' : 'false'}
      @change=${(event: Event) => {
        this.first = fromInputValue(
          (event.target as HTMLInputElement).value,
          this.axis,
          this.step
        );
      }}
    />`;
  }

  override render() {
    const { t } = this.chrome;
    const { enabled, properties } = this.series;
    const units: readonly Unit[] =
      this.axis.kind === 'relative'
        ? FIXED_UNITS
        : [...CALENDAR_UNITS, ...FIXED_UNITS];
    const zone =
      this.axis.kind === 'absolute' ? this.axis.timeZone : localTimeZone();
    return html`<form @submit=${this.submit} novalidate>
      <h2>${t(DATABASE_SERIES_SETTINGS)}</h2>
      <fieldset class="field">
        <legend class="label">${t(DATABASE_SERIES_SETTINGS_PROPERTIES)}</legend>
        <div class="choices">
          ${properties.map(
            p => html`<label>
              <input
                type="checkbox"
                data-testid=${`series-settings-property-${p.id}`}
                .checked=${this.temporal.has(p.id)}
                @change=${(event: Event) =>
                  this.toggle(p.id, (event.target as HTMLInputElement).checked)}
              />
              ${p.name}
            </label>`
          )}
        </div>
        <p class="hint">${t(DATABASE_SERIES_SETTINGS_PROPERTIES_HINT)}</p>
        ${
          this.temporal.size
            ? nothing
            : html`<p class="error">${t(DATABASE_SERIES_SETTINGS_NONE)}</p>`
        }
      </fieldset>
      ${
        enabled
          ? nothing
          : html`<fieldset class="field">
            <legend class="label">${t(DATABASE_SERIES_SETTINGS_AXIS)}</legend>
            <div class="choices">
              <label>
                <input
                  type="radio"
                  name="axis"
                  data-testid="series-settings-clock"
                  .checked=${this.axis.kind === 'absolute'}
                  @change=${() => this.setAxis('absolute')}
                />
                ${t(DATABASE_SERIES_SETTINGS_CLOCK, { zone })}
              </label>
              <label>
                <input
                  type="radio"
                  name="axis"
                  data-testid="series-settings-relative"
                  .checked=${this.axis.kind === 'relative'}
                  @change=${() => this.setAxis('relative')}
                />
                ${t(DATABASE_SERIES_SETTINGS_RELATIVE)}
              </label>
            </div>
          </fieldset>`
      }
      <div class="field">
        <label for="series-step-amount">${t(DATABASE_SERIES_SETTINGS_STEP)}</label>
        <div class="row">
          <input
            id="series-step-amount"
            data-testid="series-settings-step-amount"
            type="number"
            min="1"
            step="1"
            class="narrow"
            .value=${String(this.step.amount)}
            @change=${(event: Event) => {
              const amount = Number((event.target as HTMLInputElement).value);
              this.step = { ...this.step, amount };
            }}
          />
          <select
            data-testid="series-settings-step-unit"
            aria-label=${t(DATABASE_SERIES_SETTINGS_STEP)}
            @change=${(event: Event) => {
              const unit = (event.target as HTMLSelectElement).value as Unit;
              this.step = { ...this.step, unit };
            }}
          >
            ${units.map(
              unit =>
                html`<option value=${unit} ?selected=${unit === this.step.unit}>
                  ${t(DATABASE_SERIES_UNITS[unit], { count: this.step.amount })}
                </option>`
            )}
          </select>
        </div>
      </div>
      <div class="field">
        <label for="series-first">${t(DATABASE_SERIES_SETTINGS_FIRST)}</label>
        ${this.renderFirst()}
        <p class="hint">${t(DATABASE_SERIES_SETTINGS_FIRST_HINT)}</p>
      </div>
      <p class="hint scope">${t(DATABASE_SERIES_NEW_SCOPE)}</p>
      ${this.error ? html`<p class="error" role="alert">${t(this.error)}</p>` : nothing}
      <div class="actions">
        <button type="button" data-testid="series-settings-cancel" @click=${() => this.onCancel()}>
          ${t(DATABASE_SERIES_CANCEL)}
        </button>
        <button
          type="submit"
          class="primary"
          data-testid="series-settings-save"
          ?disabled=${this.busy || !this.temporal.size || this.first === undefined || !(this.step.amount > 0)}
          aria-busy=${this.busy ? 'true' : 'false'}
        >
          ${this.busy ? LoadingIcon() : nothing}
          ${t(enabled ? DATABASE_SERIES_SETTINGS_SAVE : DATABASE_SERIES_SETTINGS_START)}
        </button>
      </div>
    </form>`;
  }
}

/** Open the configuration at `at`; `onDone` once the host accepted it. */
export function popSeriesSettings(
  at: HTMLElement | PopupTarget,
  chrome: SeriesChrome,
  series: SeriesViewState,
  onDone: () => void = () => {}
) {
  const panel = document.createElement(
    'affine-series-settings'
  ) as DatabaseSeriesSettings;
  panel.chrome = chrome;
  panel.series = series;
  const popup = popSeriesPanel(at, panel);
  panel.onCancel = () => popup.close();
  panel.onDone = () => {
    popup.close();
    onDone();
  };
  return popup;
}
