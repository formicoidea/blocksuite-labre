import { LoadingIcon } from '@labre/affine-components/icons';
import {
  menu,
  popMenu,
  type PopupTarget,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import type { SeriesAxis, SeriesStep } from '@labre/affine-database-engine';
import {
  ArrowDownSmallIcon,
  CheckBoxCheckSolidIcon,
  CheckBoxUnIcon,
} from '@blocksuite/icons/lit';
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
} from './translations.js';

/** A new series: one week, on the viewer's clock. */
const DEFAULT_STEP: SeriesStep = { amount: 1, unit: 'week' };

type Choice<T> = {
  readonly value: T;
  readonly name: string;
  readonly testId: string;
};

/**
 * Track a source over time (PRD J, « Saisie », criteria J2 and J3): which
 * properties vary, the clock or a relative axis, the default step, and the
 * reading the current values belong to. Nothing is written before « Start
 * tracking »; a property newly made variable on an enabled series must name
 * the existing reading its current value goes to, so no past value is
 * invented. The axis of an enabled series is not offered again: changing it
 * would reinterpret every stored position (PRD J8).
 *
 * Drawn as the editor's own popups (PO recette, « like View settings »):
 * properties are menu checkbox rows, and every choice from a list (axis,
 * unit, the existing reading) is a field that opens the editor menu, never
 * a native select. A menu closing gives the focus back to its field.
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
    this.renderRoot.querySelector<HTMLElement>('.item, input')?.focus();
  }

  /**
   * The choices in the editor menu, hung in this panel's own popup so it
   * stacks above the panel and Escape closes the menu alone.
   */
  private pick<T>(
    anchor: HTMLElement,
    title: string,
    testId: string,
    choices: readonly Choice<T>[],
    current: T | undefined,
    select: (value: T) => void
  ) {
    const target = popupTargetFromElement(anchor);
    const root = this.parentElement;
    anchor.setAttribute('aria-expanded', 'true');
    popMenu(root ? { ...target, root } : target, {
      options: {
        title: { text: title },
        testId,
        onClose: () => {
          anchor.setAttribute('aria-expanded', 'false');
          if (anchor.isConnected) anchor.focus();
        },
        items: choices.map(choice =>
          menu.action({
            name: choice.name,
            isSelected: choice.value === current,
            testId: choice.testId,
            select: () => select(choice.value),
          })
        ),
      },
    });
  }

  /** `testId` names the field; its menu is `${testId}-menu`. */
  private picker<T>(
    testId: string,
    text: string,
    title: string,
    choices: readonly Choice<T>[],
    current: T | undefined,
    select: (value: T) => void,
    id?: string
  ) {
    return html`<button
      type="button"
      class="picker"
      id=${id ?? nothing}
      data-testid=${testId}
      aria-haspopup="menu"
      aria-expanded="false"
      @click=${(event: MouseEvent) =>
        this.pick(
          event.currentTarget as HTMLElement,
          title,
          `${testId}-menu`,
          choices,
          current,
          select
        )}
    >
      <span class="text">${text}</span>${ArrowDownSmallIcon()}
    </button>`;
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
      const choices = [...periods].reverse().map(period => ({
        value: period.position,
        name: periodText(t, locale, period, this.axis, this.step),
        testId: `series-settings-first-${period.id}`,
      }));
      return this.picker(
        'series-settings-first',
        choices.find(c => c.value === this.first)?.name ?? '',
        t(DATABASE_SERIES_SETTINGS_FIRST),
        choices,
        this.first,
        position => {
          this.first = position;
        },
        'series-first'
      );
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
    const axes: Choice<SeriesAxis['kind']>[] = [
      {
        value: 'absolute',
        name: t(DATABASE_SERIES_SETTINGS_CLOCK, { zone }),
        testId: 'series-settings-clock',
      },
      {
        value: 'relative',
        name: t(DATABASE_SERIES_SETTINGS_RELATIVE),
        testId: 'series-settings-relative',
      },
    ];
    const amount = this.step.amount;
    // The amount is already shown in the adjacent editable field.
    const unitName = (unit: Unit) =>
      new Intl.NumberFormat(this.chrome.locale, {
        style: 'unit',
        unit,
        unitDisplay: 'long',
      })
        .formatToParts(amount)
        .find(part => part.type === 'unit')?.value ?? unit;
    const unitChoices = units.map(unit => ({
      value: unit,
      name: unitName(unit),
      testId: `series-settings-unit-${unit}`,
    }));
    return html`<form @submit=${this.submit} novalidate>
      <h2>${t(DATABASE_SERIES_SETTINGS)}</h2>
      <hr />
      <div class="field" role="group" aria-labelledby="series-properties">
        <span class="label" id="series-properties"
          >${t(DATABASE_SERIES_SETTINGS_PROPERTIES)}</span
        >
        <div class="choices">
          ${properties.map(p => {
            const on = this.temporal.has(p.id);
            return html`<button
              type="button"
              class="item"
              role="checkbox"
              aria-checked=${on ? 'true' : 'false'}
              data-testid=${`series-settings-property-${p.id}`}
              @click=${() => this.toggle(p.id, !on)}
            >
              ${on ? CheckBoxCheckSolidIcon() : CheckBoxUnIcon()}
              <span class="text">${p.name}</span>
            </button>`;
          })}
        </div>
        <p class="hint">${t(DATABASE_SERIES_SETTINGS_PROPERTIES_HINT)}</p>
        ${
          this.temporal.size
            ? nothing
            : html`<p class="error">${t(DATABASE_SERIES_SETTINGS_NONE)}</p>`
        }
      </div>
      <hr />
      ${
        enabled
          ? nothing
          : html`<div class="field">
            <label for="series-axis">${t(DATABASE_SERIES_SETTINGS_AXIS)}</label>
            ${this.picker(
              'series-settings-axis',
              axes.find(a => a.value === this.axis.kind)?.name ?? '',
              t(DATABASE_SERIES_SETTINGS_AXIS),
              axes,
              this.axis.kind,
              kind => this.setAxis(kind),
              'series-axis'
            )}
          </div>`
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
            .value=${String(amount)}
            @change=${(event: Event) => {
              const value = Number((event.target as HTMLInputElement).value);
              this.step = { ...this.step, amount: value };
            }}
          />
          ${this.picker(
            'series-settings-step-unit',
            unitName(this.step.unit),
            t(DATABASE_SERIES_SETTINGS_STEP),
            unitChoices,
            this.step.unit,
            unit => {
              this.step = { ...this.step, unit };
            }
          )}
        </div>
      </div>
      <div class="field">
        <label for="series-first">${t(DATABASE_SERIES_SETTINGS_FIRST)}</label>
        ${this.renderFirst()}
        <p class="hint">${t(DATABASE_SERIES_SETTINGS_FIRST_HINT)}</p>
      </div>
      <hr />
      <p class="hint">${t(DATABASE_SERIES_NEW_SCOPE)}</p>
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
