import { LoadingIcon } from '@labre/affine-components/icons';
import { css, html, LitElement, nothing, type PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';

import { periodText } from './format.js';
import {
  type SeriesComparisonTable,
  type SeriesViewState,
  canCompare,
  shownPeriod,
} from './host.js';
import { OUTCOME_WORDING, type SeriesChrome } from './new-period-panel.js';
import {
  DATABASE_SERIES_COMPARE_CHANGE,
  DATABASE_SERIES_COMPARE_COMPLETE,
  DATABASE_SERIES_COMPARE_NO_MEASURE,
  DATABASE_SERIES_COMPARE_ROW,
} from './translations.js';

/**
 * Two readings side by side (PRD J, « Comparer dans la grille »): one row per
 * readable row, the shown value, the compared one and the change, for one
 * variable property at a time. A blank is no measure, never a zero; the
 * count of measured rows is shown. The values are asked from the host each
 * time and kept only while drawn.
 */
export class DatabaseSeriesComparison extends LitElement {
  static override styles = css`
    :host {
      display: block;
      margin: 4px 0 8px;
      font-family: var(--affine-font-family);
      font-size: 14px;
      color: var(--affine-text-primary-color);
    }
    .head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
      font-size: 12px;
      color: var(--affine-text-secondary-color);
    }
    select {
      font: inherit;
      min-height: 28px;
      border-radius: 4px;
      border: 1px solid var(--affine-border-color);
      background: var(--affine-white);
      color: var(--affine-text-primary-color);
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: 4px 8px;
      border-bottom: 1px solid var(--affine-border-color);
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    th:first-child,
    td:first-child {
      text-align: left;
    }
    th {
      font-weight: 500;
      font-size: 12px;
      color: var(--affine-text-secondary-color);
    }
    .none {
      color: var(--affine-text-secondary-color);
    }
    .error {
      color: var(--affine-error-color);
    }
  `;

  @property({ attribute: false })
  accessor chrome!: SeriesChrome;

  @property({ attribute: false })
  accessor series!: SeriesViewState;

  @state()
  accessor propertyId: string | undefined = undefined;

  @state()
  accessor result: SeriesComparisonTable | 'loading' | 'failed' | null = null;

  private asked = '';

  override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('series') && !changed.has('propertyId')) return;
    const temporal = this.series.properties.filter(canCompare);
    if (!temporal.some(p => p.id === this.propertyId)) {
      this.propertyId = temporal[0]?.id;
    }
    const key = JSON.stringify([
      this.series.shownId,
      this.series.compareId,
      this.series.revision,
      this.series.periods,
      this.propertyId,
    ]);
    if (key === this.asked || this.propertyId === undefined) return;
    this.asked = key;
    void this.load(key, this.propertyId);
  }

  private async load(key: string, propertyId: string) {
    this.result = 'loading';
    try {
      const result = await this.chrome.host.compare(
        this.chrome.ref,
        propertyId
      );
      if (key === this.asked) this.result = result;
    } catch (error) {
      console.error(error);
      if (key === this.asked) this.result = 'failed';
    }
  }

  override render() {
    const { t, locale } = this.chrome;
    const { axis, step, periods } = this.series;
    const temporal = this.series.properties.filter(canCompare);
    const result = this.result;
    const number = new Intl.NumberFormat(locale);
    const change = new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' });
    const cell = (value: number | null, format: Intl.NumberFormat) =>
      value === null
        ? html`<span class="none">${t(DATABASE_SERIES_COMPARE_NO_MEASURE)}</span>`
        : format.format(value);
    const shown = shownPeriod(this.series);
    const compared = periods.find(p => p.id === this.series.compareId);
    const select =
      temporal.length > 1
        ? html`<select
            aria-label=${t(DATABASE_SERIES_COMPARE_ROW)}
            @change=${(event: Event) => {
              this.propertyId = (event.target as HTMLSelectElement).value;
            }}
          >
            ${temporal.map(
              p =>
                html`<option value=${p.id} ?selected=${p.id === this.propertyId}>
                  ${p.name}
                </option>`
            )}
          </select>`
        : nothing;
    if (result === 'loading' || result === null) {
      return html`<div class="head">${select} ${LoadingIcon()}</div>`;
    }
    if (result === 'failed') {
      return html`<div class="head">${select}</div>
        <p class="error" role="alert">${t(OUTCOME_WORDING.failed)}</p>`;
    }
    const measured = result.rows.filter(row => row.shown !== null).length;
    return html`<div class="head" data-testid="series-comparison">
        ${select}
        <span
          >${t(DATABASE_SERIES_COMPARE_COMPLETE, {
            count: measured,
            expected: result.expected,
          })}</span
        >
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">${t(DATABASE_SERIES_COMPARE_ROW)}</th>
            <th scope="col">${periodText(t, locale, shown, axis, step)}</th>
            <th scope="col">${periodText(t, locale, compared, axis, step)}</th>
            <th scope="col">${t(DATABASE_SERIES_COMPARE_CHANGE)}</th>
          </tr>
        </thead>
        <tbody>
          ${result.rows.map(
            row => html`<tr data-row-id=${row.rowId}>
              <th scope="row">${row.title}</th>
              <td>${cell(row.shown, number)}</td>
              <td>${cell(row.compared, number)}</td>
              <td>${cell(row.change, change)}</td>
            </tr>`
          )}
        </tbody>
      </table>`;
  }
}
