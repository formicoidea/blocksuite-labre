import type { Menu, MenuConfig } from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, unsafeCSS } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ref } from 'lit/directives/ref.js';

import type { ChartThreshold } from '../../core/chart/types.js';
import type { Wording } from '../../core/utils/wording.js';
import {
  CHART_THRESHOLD_CANCEL,
  CHART_THRESHOLD_INVALID,
  CHART_THRESHOLD_LABEL,
  CHART_THRESHOLD_SAVE,
  CHART_THRESHOLD_VALUE,
} from './translations.js';

/**
 * What a locale groups digits with: space, no-break and narrow no-break
 * space, apostrophe. Matches each separator of "1 250" and "1'250", nothing
 * in "1250".
 * https://regex101.com/?regex=%5B%5Cs%5Cu00a0%5Cu202f'%5D&testString=1%20250%201'250%201250
 */
const GROUPING = /[\s  ']/g;
/**
 * A leading minus sign as typography writes it (U+2212): matches "−3",
 * rejects "-3" and "3−".
 * https://regex101.com/?regex=%5E%5Cu2212&testString=%E2%88%923
 */
const TYPOGRAPHIC_MINUS = /^−/;
/**
 * Digits with an optional fraction, no exponent, hexadecimal nor Infinity:
 * matches "-12.5", "0" and ".5", rejects "1e3", "0x10", "1.2.3" and "".
 * https://regex101.com/?regex=%5E%5B%2B-%5D%3F(%3F%3A%5Cd%2B(%3F%3A%5C.%5Cd*)%3F%7C%5C.%5Cd%2B)%24&testString=-12.5
 */
const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
/** Preserve the complete decimal, including small fractional targets. */
const ALL_DIGITS = 21;

/**
 * A threshold as a person types it, French decimals included ("12,5",
 * "−3", "1 250,75"); undefined when it is not a plain decimal.
 */
export function parseThresholdValue(text: string): number | undefined {
  const compact = text.replace(GROUPING, '').replace(TYPOGRAPHIC_MINUS, '-');
  const decimal = compact.includes('.') ? compact : compact.replace(',', '.');
  if (!DECIMAL.test(decimal)) return;
  // `+ 0` reads "-0" as 0.
  const value = Number(decimal) + 0;
  return Number.isFinite(value) ? value : undefined;
}

export const formatThresholdValue = (
  value: number,
  locale: string,
  useGrouping = false
) =>
  new Intl.NumberFormat(locale, {
    useGrouping,
    maximumSignificantDigits: ALL_DIGITS,
  }).format(value);

/** Global once the chart view is defined (light DOM): the menu has no shadow root. */
export const thresholdFormStyles = css`
  .dv-chart-threshold-form {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 240px;
    padding: 4px;
    margin: 0;
  }

  .dv-chart-threshold-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
    line-height: 20px;
    color: var(--affine-text-secondary-color);
  }

  .dv-chart-threshold-error {
    margin: 0;
    font-size: 12px;
    line-height: 20px;
    color: var(--affine-error-color);
  }

  .dv-chart-threshold-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .dv-chart-threshold-button {
    min-height: 28px;
    padding: 0 12px;
    border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
    border-radius: 4px;
    background: transparent;
    color: var(--affine-text-primary-color);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }

  .dv-chart-threshold-button.primary {
    border-color: var(--affine-primary-color);
    background: var(--affine-primary-color);
    color: var(--affine-pure-white, white);
  }

  .dv-chart-threshold-button:focus-visible {
    outline: 2px solid
      var(--affine-focus-ring-color, var(--affine-primary-color));
    outline-offset: 2px;
  }

  @media (hover: hover) {
    .dv-chart-threshold-button:not(.primary):hover {
      background: var(--affine-hover-color);
    }
  }

  @media (pointer: coarse) {
    .dv-chart-threshold-form {
      width: auto;
    }

    .dv-chart-threshold-button {
      min-height: 44px;
    }
  }
`;

let forms = 0;

/**
 * The threshold's value and label, saved together and only on purpose (P3
 * recette 2026-12-16): Save or Enter writes, Cancel or Escape leaves the
 * chart as it was, an emptied value removes the threshold. It reads the
 * stored threshold each time it opens: the two fields of the menu inputs it
 * replaces each saved alone against the threshold the menu opened with, so
 * a label typed after a first value was refused. Its own events stop here:
 * the menu's container would take the focus back on a click.
 */
export function thresholdForm(config: {
  current: () => ChartThreshold | undefined;
  save: (threshold: ChartThreshold | undefined) => void;
  /** The accent a new threshold takes. */
  accent: string;
  locale: string;
  wording: Wording;
}): MenuConfig {
  const { wording } = config;
  const invalid$ = signal(false);
  const errorId = `dv-chart-threshold-error-${++forms}`;

  const field = (form: HTMLFormElement, name: string) =>
    form.querySelector<HTMLInputElement>(`input[name="${name}"]`);

  const commit = (form: HTMLFormElement, menu: Menu) => {
    const text = field(form, 'value')?.value.trim() ?? '';
    const current = config.current();
    if (!text) {
      if (current) config.save(undefined);
      menu.close();
      return;
    }
    const value = parseThresholdValue(text);
    if (value === undefined) {
      invalid$.value = true;
      field(form, 'value')?.focus();
      return;
    }
    config.save({
      value,
      label: field(form, 'label')?.value.trim() ?? '',
      accent: current?.accent ?? config.accent,
    });
    menu.close();
  };

  // Stable, so Lit calls it once per opening, not on every render.
  const focusValue = (element?: Element) => {
    if (!(element instanceof HTMLInputElement)) return;
    // After the menu's own focus on its hidden search field (one frame).
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        invalid$.value = false;
        element.focus();
        element.select();
      })
    );
  };

  return menu => {
    const threshold = config.current();
    const invalid = invalid$.value;
    const onKeydown = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.isComposing) return;
      const form = event.currentTarget as HTMLFormElement;
      const target = event.target as HTMLElement;
      if (event.key === 'Escape') {
        event.preventDefault();
        menu.close();
        return;
      }
      if (event.key === 'Enter' && target instanceof HTMLInputElement) {
        event.preventDefault();
        commit(form, menu);
        return;
      }
      // From the buttons, the arrows go on to the entries below (accent, remove).
      if (event.key === 'ArrowDown' && target instanceof HTMLButtonElement) {
        event.preventDefault();
        menu.focusNext();
      }
    };
    return html`<form
      class="dv-chart-threshold-form"
      data-testid="dv-chart-threshold-form"
      novalidate
      @click="${(event: Event) => event.stopPropagation()}"
      @keydown="${onKeydown}"
      @input="${() => {
        invalid$.value = false;
      }}"
      @submit="${(event: SubmitEvent) => {
        event.preventDefault();
        commit(event.currentTarget as HTMLFormElement, menu);
      }}"
    >
      <label class="dv-chart-threshold-field">
        ${wording(CHART_THRESHOLD_VALUE)}
        <input
          ${ref(focusValue)}
          class="affine-menu-input"
          name="value"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          data-testid="dv-chart-threshold-value"
          aria-invalid="${invalid ? 'true' : 'false'}"
          aria-describedby="${ifDefined(invalid ? errorId : undefined)}"
          value="${threshold ? formatThresholdValue(threshold.value, config.locale) : ''}"
        />
      </label>
      <label class="dv-chart-threshold-field">
        ${wording(CHART_THRESHOLD_LABEL)}
        <input
          class="affine-menu-input"
          name="label"
          type="text"
          autocomplete="off"
          data-testid="dv-chart-threshold-label"
          value="${threshold?.label ?? ''}"
        />
      </label>
      ${
        invalid
          ? html`<p
              id="${errorId}"
              class="dv-chart-threshold-error"
              role="alert"
              data-testid="dv-chart-threshold-error"
            >
              ${wording(CHART_THRESHOLD_INVALID)}
            </p>`
          : nothing
      }
      <div class="dv-chart-threshold-actions">
        <button
          type="button"
          class="dv-chart-threshold-button"
          data-testid="dv-chart-threshold-cancel"
          @click="${() => menu.close()}"
        >
          ${wording(CHART_THRESHOLD_CANCEL)}
        </button>
        <button
          type="button"
          class="dv-chart-threshold-button primary"
          data-testid="dv-chart-threshold-save"
          @click="${(event: MouseEvent) => {
            const form = (event.currentTarget as HTMLElement).closest('form');
            if (form) commit(form, menu);
          }}"
        >
          ${wording(CHART_THRESHOLD_SAVE)}
        </button>
      </div>
    </form>`;
  };
}
