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
  ArrowLeftBigIcon,
  ArrowRightSmallIcon,
  CheckBoxCheckSolidIcon,
  CheckBoxUnIcon,
  InformationIcon,
} from '@blocksuite/icons/lit';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';

import { DATABASE_ROLLUP_PROPERTY } from '../translations.js';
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
import type { SeriesCommand, SeriesViewState } from './host.js';
import {
  outcomeError,
  OUTCOME_WORDING,
  popSeriesPanel,
  runSafely,
  type SeriesChrome,
} from './new-period-panel.js';
import { SETTINGS_WORDINGS } from './settings-wordings.js';
import { seriesPanelStyles } from './styles.js';
import {
  DATABASE_SERIES_MANAGE_BACK,
  DATABASE_SERIES_MANAGE_COMMON,
  DATABASE_SERIES_MANAGE_KEPT,
  DATABASE_SERIES_MANAGE_PAUSE,
  DATABASE_SERIES_MANAGE_RESUME,
  DATABASE_SERIES_MANAGE_SCOPE,
  DATABASE_SERIES_MANAGE_TRACK,
  DATABASE_SERIES_MANAGE_TRACK_HINT,
  DATABASE_SERIES_NEW_SCOPE,
  DATABASE_SERIES_SETTINGS,
  DATABASE_SERIES_SETTINGS_AXIS,
  DATABASE_SERIES_SETTINGS_CLOCK,
  DATABASE_SERIES_SETTINGS_FIRST,
  DATABASE_SERIES_SETTINGS_FIRST_HINT,
  DATABASE_SERIES_SETTINGS_NONE,
  DATABASE_SERIES_SETTINGS_PROPERTIES_HINT,
  DATABASE_SERIES_SETTINGS_RELATIVE,
  DATABASE_SERIES_SETTINGS_SAVE,
  DATABASE_SERIES_SETTINGS_START,
  DATABASE_SERIES_SETTINGS_STEP,
} from './translations.js';

/** A new series: one week, on the viewer's clock. */
const DEFAULT_STEP: SeriesStep = { amount: 1, unit: 'week' };

/**
 * Now as the field shows it: a calendar step shows the day alone, so the
 * time of day is dropped, or a date later typed for the same day (read as
 * midnight) would make a second reading of it.
 */
const shownNow = (axis: SeriesAxis, step: SeriesStep) =>
  fromInputValue(toInputValue(Date.now(), axis, step), axis, step);

type Choice<T> = {
  readonly value: T;
  readonly name: string;
  readonly testId: string;
};

/** A configured series: its summary, or one action's sub-panel. */
type ManageView = 'main' | 'step' | 'track' | 'pause';

/**
 * Track a source over time (PRD J, « Saisie », criteria J2 and J3): which
 * properties vary, the clock or a relative axis, the default step, and the
 * reading the current values belong to. Nothing is written before « Start
 * tracking »; a property newly made variable on an enabled series must name
 * the existing reading its current value goes to, so no past value is
 * invented. The axis of an enabled series is not offered again: changing it
 * would reinterpret every stored position (PRD J8).
 *
 * A host that tells `management` splits that form. Unconfigured, it is the
 * first activation, which shows its scope (the readable rows of the whole
 * source, whatever the view filters). Configured, `configure` is never sent
 * again: each change is its own command from its own sub-panel (the step,
 * one more tracked property, a pause with its preview), so nothing is saved
 * partially, and no tracked property can be dropped. Paused, the only
 * gesture is to resume, with the history kept. Each command carries the
 * revision shown when the panel opened; a conflict reloads the state.
 * Without `management`, an older host keeps the single form.
 *
 * Drawn as the editor's own popups (PO recette, « like View settings »):
 * properties are menu checkbox rows, and every choice from a list (axis,
 * unit, the existing reading) is a field that opens the editor menu, never
 * a native select. A menu closing gives the focus back to its field. Like
 * « Source », a back arrow left of the title returns to the view settings
 * without writing (no « Cancel »), and the explanations sit in (i) tooltips.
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
  accessor onBack: () => void = () => {};

  @state()
  accessor temporal = new Set<string>();

  @state()
  accessor axis: SeriesAxis = { kind: 'absolute', timeZone: localTimeZone() };

  @state()
  accessor step: SeriesStep = DEFAULT_STEP;

  @state()
  accessor first: number | undefined = shownNow(this.axis, this.step);

  @state()
  accessor view: ManageView = 'main';

  @state()
  accessor trackProperty: string | undefined = undefined;

  @state()
  accessor trackPeriod: string | undefined = undefined;

  @state()
  accessor busy = false;

  @state()
  accessor error:
    | (typeof OUTCOME_WORDING)[keyof typeof OUTCOME_WORDING]
    | undefined = undefined;

  private readonly requestId = crypto.randomUUID();

  /**
   * One sub-panel's intent: kept across retries of the same choice (a
   * replay finds what it did), renewed when a choice changes.
   */
  private intent = crypto.randomUUID();

  /** The revision shown when the panel opened, sent with every change. */
  private revision: number | undefined;

  /** The (i) whose tooltip focus or a tap opened, for Escape. */
  private shownTip: HTMLElement | undefined;

  override connectedCallback() {
    super.connectedCallback();
    this.setAttribute('role', 'dialog');
    this.reset();
  }

  override firstUpdated() {
    this.setAttribute('aria-label', this.chrome.t(DATABASE_SERIES_SETTINGS));
    this.focusFirst();
  }

  private reset() {
    const series = this.series;
    this.revision = series.revision;
    this.temporal = new Set(
      series.properties.filter(p => p.temporal).map(p => p.id)
    );
    if (series.enabled) {
      this.axis = series.axis;
      this.step = series.step;
      this.first = series.periods.at(-1)?.position;
    }
  }

  private focusFirst() {
    this.renderRoot
      .querySelector<HTMLElement>('.item, input, .picker, .actions button')
      ?.focus();
  }

  private get configured() {
    return this.series.management?.configured === true;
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

  private showTip(button: HTMLElement) {
    this.shownTip = button;
    button.dispatchEvent(new MouseEvent('mouseenter'));
  }

  private hideTip(button: HTMLElement) {
    if (this.shownTip === button) this.shownTip = undefined;
    button.dispatchEvent(new MouseEvent('mouseleave'));
  }

  /**
   * An (i) and the editor's tooltip (`affine-tooltip`), which opens on hover
   * only: focus and a tap open it too, through the hover it listens to. The
   * tooltip is portalled out of this shadow root, so the button is named by
   * the explanation itself. Escape hides an open tooltip before the panel
   * (the popup's Escape skips a prevented key).
   */
  private info(text: string, testId: string) {
    const button = (event: Event) => event.currentTarget as HTMLElement;
    // The tooltip is portalled to body. Keep it above createPopup's modal
    // without changing the order of popovers elsewhere in the editor.
    const modalLayer = Number(this.parentElement?.style.zIndex);
    const tipLayer = modalLayer
      ? modalLayer + 1
      : 'var(--affine-z-index-popover)';
    return html`<button
      type="button"
      class="icon-button info"
      data-testid=${testId}
      aria-label=${text}
      @focus=${(event: FocusEvent) => this.showTip(button(event))}
      @click=${(event: MouseEvent) => this.showTip(button(event))}
      @blur=${(event: FocusEvent) => this.hideTip(button(event))}
      @mouseleave=${(event: MouseEvent) => {
        if (this.shownTip === button(event)) this.shownTip = undefined;
      }}
      @keydown=${(event: KeyboardEvent) => {
        if (event.key !== 'Escape' || this.shownTip !== button(event)) return;
        event.preventDefault();
        this.hideTip(button(event));
      }}
    >
      ${InformationIcon()}<affine-tooltip tip-position="top" .zIndex=${tipLayer}>${text}</affine-tooltip>
    </button>`;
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
    this.first = kind === 'relative' ? 0 : shownNow(this.axis, this.step);
  }

  private setStep(step: SeriesStep) {
    // A new series' first reading stays the instant its field shows (an
    // hour step, then a week step showing the day alone).
    if (
      !this.series.enabled &&
      this.axis.kind === 'absolute' &&
      this.first !== undefined
    ) {
      this.first = fromInputValue(
        toInputValue(this.first, this.axis, step),
        this.axis,
        step
      );
    }
    this.step = step;
    this.intent = crypto.randomUUID();
  }

  /** Runs one command; done closes the panel, a conflict reloads it. */
  private async send(command: SeriesCommand) {
    if (this.busy) return;
    this.busy = true;
    this.error = undefined;
    const outcome = await runSafely(this.chrome.host, command);
    this.busy = false;
    this.error = outcomeError(outcome);
    if (!this.error) {
      this.onDone();
      return;
    }
    // An older host's form keeps what was typed, as before.
    if (outcome.status !== 'conflict' || !this.series.management) return;
    const fresh = this.chrome.host.state(this.chrome.ref).peek();
    if (fresh) this.series = fresh;
    this.reset();
    this.view = 'main';
    await this.updateComplete;
    this.focusFirst();
  }

  private readonly submit = async (event: Event) => {
    event.preventDefault();
    const first = this.first;
    if (this.configured || !this.temporal.size || first === undefined) return;
    if (!this.validAmount()) return;
    const { ref } = this.chrome;
    await this.send({
      type: 'configure',
      ref,
      requestId: this.requestId,
      axis: this.axis,
      step: this.step,
      propertyIds: [...this.temporal],
      first: { position: first },
    });
  };

  /** Opens a sub-panel afresh: its choices start from the stored series. */
  private async open(view: ManageView) {
    const from = this.view;
    const { step, periods, properties } = this.series;
    this.step = step;
    this.trackProperty = properties.find(p => !p.temporal)?.id;
    this.trackPeriod = periods.at(-1)?.id;
    this.intent = crypto.randomUUID();
    this.error = undefined;
    this.view = view;
    await this.updateComplete;
    if (view !== 'main') {
      this.focusFirst();
      return;
    }
    this.renderRoot
      .querySelector<HTMLElement>(`[data-testid="series-manage-${from}"]`)
      ?.focus();
  }

  private readonly manage = async (event: Event) => {
    event.preventDefault();
    const { ref } = this.chrome;
    const base = {
      ref,
      requestId: this.intent,
      expectedRevision: this.revision,
    };
    if (this.view === 'step') {
      if (!this.stepChanged()) return;
      await this.send({ ...base, type: 'set-step', step: this.step });
      return;
    }
    if (this.view === 'track') {
      const propertyId = this.trackProperty;
      const periodId = this.trackPeriod;
      if (propertyId === undefined || periodId === undefined) return;
      await this.send({ ...base, type: 'track', propertyId, periodId });
      return;
    }
    // Pausing from its preview, or resuming a paused series.
    await this.send({
      ...base,
      type: 'set-enabled',
      enabled: !this.series.enabled,
    });
  };

  private validAmount() {
    return Number.isSafeInteger(this.step.amount) && this.step.amount > 0;
  }

  private stepChanged() {
    const { amount, unit } = this.series.step;
    const step = this.step;
    return this.validAmount() && (step.amount !== amount || step.unit !== unit);
  }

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

  /** The default step: an amount and a unit the axis allows. */
  private renderStep() {
    const { t, locale } = this.chrome;
    const units: readonly Unit[] =
      this.axis.kind === 'relative'
        ? FIXED_UNITS
        : [...CALENDAR_UNITS, ...FIXED_UNITS];
    const amount = this.step.amount;
    // The amount is already shown in the adjacent editable field.
    const unitName = (unit: Unit) =>
      new Intl.NumberFormat(locale, {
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
    return html`<div class="field">
      ${this.view === 'step' ? nothing : html`<label for="series-step-amount">${t(DATABASE_SERIES_SETTINGS_STEP)}</label>`}
      <div class="row">
        <input
          id="series-step-amount"
          data-testid="series-settings-step-amount"
          type="number"
          min="1"
          step="1"
          class="narrow"
          aria-label=${t(DATABASE_SERIES_SETTINGS_STEP)}
          .value=${Number.isFinite(amount) ? String(amount) : ''}
          @input=${(event: Event) => {
            const amount = (event.target as HTMLInputElement).valueAsNumber;
            this.setStep({ ...this.step, amount });
          }}
        />
        ${this.picker(
          'series-settings-step-unit',
          unitName(this.step.unit),
          t(DATABASE_SERIES_SETTINGS_STEP),
          unitChoices,
          this.step.unit,
          unit => this.setStep({ ...this.step, unit })
        )}
      </div>
    </div>`;
  }

  /** The panel's title: the view settings' back arrow, its (i). */
  private renderTitle() {
    const { t } = this.chrome;
    return html`<div class="title">
      <button
        type="button"
        class="icon-button"
        data-testid="series-settings-back"
        aria-label=${t(SETTINGS_WORDINGS.back)}
        @click=${() => this.onBack()}
      >
        ${ArrowLeftBigIcon()}
      </button>
      <h2>${t(DATABASE_SERIES_SETTINGS)}</h2>
      ${this.info(t(DATABASE_SERIES_NEW_SCOPE), 'series-settings-scope-info')}
    </div>`;
  }

  /** A sub-panel's title: back to the summary, never a write. */
  private renderSubTitle(text: string) {
    const { t } = this.chrome;
    return html`<div class="title">
      <button
        type="button"
        class="icon-button"
        data-testid="series-manage-back"
        aria-label=${t(DATABASE_SERIES_MANAGE_BACK)}
        @click=${() => this.open('main')}
      >
        ${ArrowLeftBigIcon()}
      </button>
      <h2>${text}</h2>
    </div>`;
  }

  private renderError() {
    return this.error
      ? html`<p class="error" role="alert">${this.chrome.t(this.error)}</p>`
      : nothing;
  }

  private renderSubmit(text: string, testId: string, disabled: boolean) {
    return html`<div class="actions">
      <button
        type="submit"
        class="outline"
        data-testid=${testId}
        ?disabled=${this.busy || disabled}
        aria-busy=${this.busy ? 'true' : 'false'}
      >
        ${this.busy ? LoadingIcon() : nothing}${text}
      </button>
    </div>`;
  }

  private scopeText() {
    return this.chrome.t(DATABASE_SERIES_MANAGE_SCOPE, {
      count: this.series.management?.rowCount ?? 0,
    });
  }

  /** The tracked properties, read only: none can be dropped from here. */
  private renderTracked(label = this.chrome.t(SETTINGS_WORDINGS.tracked)) {
    const tracked = this.series.properties.filter(p => p.temporal);
    if (!tracked.length) return nothing;
    return html`<div class="field">
      <span class="label" id="series-tracked">${label}</span>
      <ul
        class="chips"
        aria-labelledby="series-tracked"
        data-testid="series-manage-tracked"
      >
        ${tracked.map(p => html`<li class="chip">${p.name}</li>`)}
      </ul>
    </div>`;
  }

  /** A row that opens one action's sub-panel. */
  private renderAction(view: ManageView, text: string, value?: string) {
    return html`<button
      type="button"
      class="item"
      data-testid=${`series-manage-${view}`}
      @click=${() => this.open(view)}
    >
      <span class="text">${text}</span>
      ${value ? html`<span class="value">${value}</span>` : nothing}
      ${ArrowRightSmallIcon()}
    </button>`;
  }

  private renderManage() {
    const { t } = this.chrome;
    const { step, properties } = this.series;
    return html`${this.renderTitle()}
      <hr />
      ${this.renderTracked()}
      <div class="choices">
        ${this.renderAction(
          'step',
          t(DATABASE_SERIES_SETTINGS_STEP),
          new Intl.NumberFormat(this.chrome.locale, {
            style: 'unit',
            unit: step.unit,
            unitDisplay: 'long',
          }).format(step.amount)
        )}
        ${
          properties.some(p => !p.temporal)
            ? this.renderAction('track', t(DATABASE_SERIES_MANAGE_TRACK))
            : nothing
        }
        ${this.renderAction('pause', t(DATABASE_SERIES_MANAGE_PAUSE))}
      </div>
      ${this.renderError()}`;
  }

  private renderStepPanel() {
    const { t } = this.chrome;
    return html`<form @submit=${this.manage} novalidate>
      ${this.renderSubTitle(t(DATABASE_SERIES_SETTINGS_STEP))}
      <hr />
      ${this.renderStep()} ${this.renderError()}
      ${this.renderSubmit(
        t(DATABASE_SERIES_SETTINGS_SAVE),
        'series-manage-save',
        !this.stepChanged()
      )}
    </form>`;
  }

  private renderTrackPanel() {
    const { t, locale } = this.chrome;
    const { properties, periods } = this.series;
    const common = properties
      .filter(p => !p.temporal)
      .map(p => ({
        value: p.id,
        name: p.name,
        testId: `series-manage-property-${p.id}`,
      }));
    // An existing reading, never a new date: J2.
    const readings = [...periods].reverse().map(period => ({
      value: period.id,
      name: periodText(t, locale, period, this.axis, this.step),
      testId: `series-manage-reading-${period.id}`,
    }));
    const choose =
      (set: (id: string) => void) =>
      (id: string): void => {
        set(id);
        this.intent = crypto.randomUUID();
      };
    return html`<form @submit=${this.manage} novalidate>
      ${this.renderSubTitle(t(DATABASE_SERIES_MANAGE_TRACK))}
      <hr />
      <div class="field">
        <label for="series-track-property"
          >${t(DATABASE_ROLLUP_PROPERTY)}</label
        >
        ${this.picker(
          'series-manage-property',
          common.find(c => c.value === this.trackProperty)?.name ?? '',
          t(DATABASE_ROLLUP_PROPERTY),
          common,
          this.trackProperty,
          choose(id => {
            this.trackProperty = id;
          }),
          'series-track-property'
        )}
      </div>
      <div class="field">
        <div class="label-row">
          <label for="series-track-reading"
            >${t(SETTINGS_WORDINGS.current)}</label
          >
          ${this.info(
            t(DATABASE_SERIES_MANAGE_TRACK_HINT),
            'series-manage-reading-info'
          )}
        </div>
        ${this.picker(
          'series-manage-reading',
          readings.find(r => r.value === this.trackPeriod)?.name ?? '',
          t(DATABASE_SERIES_SETTINGS_FIRST),
          readings,
          this.trackPeriod,
          choose(id => {
            this.trackPeriod = id;
          }),
          'series-track-reading'
        )}
      </div>
      ${this.renderError()}
      ${this.renderSubmit(
        t(DATABASE_SERIES_SETTINGS_START),
        'series-manage-track-save',
        this.trackProperty === undefined || this.trackPeriod === undefined
      )}
    </form>`;
  }

  /** What a pause does, before it is done; also what a resume keeps. */
  private renderPreview(common: boolean) {
    const { t } = this.chrome;
    return html`<div class="summary" data-testid="series-manage-preview">
      <p>${this.scopeText()}</p>
      <p>${t(DATABASE_SERIES_MANAGE_KEPT, { count: this.series.management?.periodCount ?? this.series.periods.length })}</p>
      ${common ? this.renderTracked(t(DATABASE_SERIES_MANAGE_COMMON)) : nothing}
    </div>`;
  }

  private renderPausePanel() {
    const { t } = this.chrome;
    return html`<form @submit=${this.manage} novalidate>
      ${this.renderSubTitle(t(DATABASE_SERIES_MANAGE_PAUSE))}
      <hr />
      ${this.renderPreview(true)} ${this.renderError()}
      ${this.renderSubmit(
        t(DATABASE_SERIES_MANAGE_PAUSE),
        'series-manage-pause-save',
        false
      )}
    </form>`;
  }

  /** A paused series: resume it, history kept; nothing to reconfigure. */
  private renderPaused() {
    const { t } = this.chrome;
    return html`<form @submit=${this.manage} novalidate>
      ${this.renderTitle()}
      <hr />
      ${this.renderTracked()} ${this.renderPreview(false)} ${this.renderError()}
      ${this.renderSubmit(
        t(DATABASE_SERIES_MANAGE_RESUME),
        'series-manage-resume',
        false
      )}
    </form>`;
  }

  /** The first activation, or an older host's single form. */
  private renderSetup() {
    const { t } = this.chrome;
    const { enabled, properties, management } = this.series;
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
    return html`<form @submit=${this.submit} novalidate>
      ${this.renderTitle()}
      ${
        management
          ? html`<p class="hint" data-testid="series-settings-scope">
            ${this.scopeText()}
          </p>`
          : nothing
      }
      <hr />
      <div class="field" role="group" aria-labelledby="series-properties">
        <div class="label-row">
          <span class="label" id="series-properties"
            >${t(SETTINGS_WORDINGS.tracked)}</span
          >
          ${this.info(
            t(DATABASE_SERIES_SETTINGS_PROPERTIES_HINT),
            'series-settings-properties-info'
          )}
        </div>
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
      ${this.renderStep()}
      <div class="field">
        <div class="label-row">
          <label for="series-first">${t(SETTINGS_WORDINGS.current)}</label>
          ${this.info(
            t(DATABASE_SERIES_SETTINGS_FIRST_HINT),
            'series-settings-first-info'
          )}
        </div>
        ${this.renderFirst()}
      </div>
      ${this.renderError()}
      ${this.renderSubmit(
        t(
          enabled
            ? DATABASE_SERIES_SETTINGS_SAVE
            : DATABASE_SERIES_SETTINGS_START
        ),
        'series-settings-save',
        !this.temporal.size || this.first === undefined || !this.validAmount()
      )}
    </form>`;
  }

  override render(): TemplateResult {
    if (!this.configured) return this.renderSetup();
    if (!this.series.enabled) return this.renderPaused();
    const panels = {
      main: () => this.renderManage(),
      step: () => this.renderStepPanel(),
      track: () => this.renderTrackPanel(),
      pause: () => this.renderPausePanel(),
    } satisfies Record<ManageView, () => TemplateResult>;
    return panels[this.view]();
  }
}

/**
 * Open the configuration at `at`; `onDone` once the host accepted it. The
 * back arrow closes it unwritten, then calls `onBack` (the view settings'
 * `reopen`); without one, the focus goes back to `at`.
 */
export function popSeriesSettings(
  at: HTMLElement | PopupTarget,
  chrome: SeriesChrome,
  series: SeriesViewState,
  onDone: () => void = () => {},
  onBack?: () => void
) {
  const panel = document.createElement(
    'affine-series-settings'
  ) as DatabaseSeriesSettings;
  panel.chrome = chrome;
  panel.series = series;
  const popup = popSeriesPanel(at, panel);
  panel.onBack = () => {
    popup.close(onBack !== undefined);
    onBack?.();
  };
  panel.onDone = () => {
    popup.close();
    onDone();
  };
  return popup;
}
