/**
 * Banc de recette P0 (sources, vues, calculs et droits; plan « Dashboard V3 »,
 * PRD lots A et D): a page of its own, opened at /examples/p0-recette/.
 *
 * It renders what `engine-adapter.ts` returns and compares it with the PRD's
 * numbers (`expectedCount`); it computes nothing itself. Every change starts
 * a new revision and blanks the previous results at once, so a revoked
 * reader never sees a total or a row from before the revocation.
 *
 * French copy is written here on purpose: a dev bench outside every bundle,
 * not library chrome, so no `com.labre.*` key.
 */
import { LoadingIcon } from '@labre/affine-components/icons';
import '../../style.css';
import { css, html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';

import {
  type CountResult,
  createP0Adapter,
  type ReadingContext,
  type RowsResult,
} from './engine-adapter.js';
import {
  type BenchWorld,
  COMMON_OPEN_TICKET,
  type Expected,
  expectedCount,
  INITIAL_WORLD,
  MISSING_SOURCE_PAGE,
  READERS,
  type ReaderId,
  SOURCE_SIZE,
  SOURCE_TITLE,
  type TicketStatus,
  VIEW_PAGE_SIZE,
} from './fixture.js';

type Loading = { kind: 'loading' };
type Tone = 'ok' | 'gap' | 'pending';
type Verdict = { tone: Tone; label: string; detail?: string };

type Handlers<U extends { kind: string }, R> = {
  [K in U['kind']]: (value: Extract<U, { kind: K }>) => R;
};

/** An exhaustive dispatch on `kind`: a missing case is a compile error. */
function match<U extends { kind: string }, R>(
  value: U,
  handlers: Handlers<U, R>
): R {
  return (handlers[value.kind as U['kind']] as (value: U) => R)(value);
}

const READER_IDS: readonly ReaderId[] = ['lea', 'sam'];
const LOADING: Loading = { kind: 'loading' };
const MISSING_PAGE_LABEL = MISSING_SOURCE_PAGE + 1;

const numberFormat = new Intl.NumberFormat('fr-FR');
const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Paris',
});

const STATUS_LABEL: Record<TicketStatus, string> = {
  open: 'Ouvert',
  'in-progress': 'En cours',
  resolved: 'Résolu',
  closed: 'Fermé',
};

const STEPS: readonly (readonly [string, string])[] = [
  ['Lire en tant que Léa, puis Sam', '1 200 et 900 fiches lisibles'],
  ['Activer le filtre « Ouvert »', '240 et 180'],
  ['Changer de page dans la table', 'Aucun total ne bouge'],
  [`Fermer ${COMMON_OPEN_TICKET}, lisible par les deux`, '239 et 179'],
  [
    `Simuler la page ${MISSING_PAGE_LABEL} manquante`,
    'Aucun total définitif, nulle part',
  ],
  [
    'Révoquer l’accès de Sam',
    'Contenu indisponible, sans titre, total ni ligne ; Léa inchangée',
  ],
  ['Réinitialiser', 'Retour à l’état initial'],
];

function describeExpected(expected: Expected): string {
  if (expected.kind === 'unavailable') return 'Contenu indisponible';
  if (expected.kind === 'incomplete') return 'Aucun total définitif';
  return numberFormat.format(expected.value);
}

function verdictOf(
  obtained: CountResult | Loading,
  expected: Expected
): Verdict {
  if (obtained.kind === 'loading') return { tone: 'pending', label: 'Calcul…' };
  if (expected.kind === 'value' && obtained.kind === 'empty') {
    return expected.value === 0
      ? { tone: 'ok', label: 'Conforme' }
      : {
          tone: 'gap',
          label: 'Écart',
          detail: `Obtenu 0, attendu ${numberFormat.format(expected.value)}.`,
        };
  }
  if (expected.kind === 'value' && obtained.kind === 'value') {
    return obtained.value === expected.value
      ? { tone: 'ok', label: 'Conforme' }
      : {
          tone: 'gap',
          label: 'Écart',
          detail: `Obtenu ${numberFormat.format(obtained.value)}, attendu ${numberFormat.format(expected.value)}.`,
        };
  }
  if (obtained.kind === expected.kind) return { tone: 'ok', label: 'Conforme' };
  if (expected.kind === 'unavailable' && obtained.kind === 'value') {
    return {
      tone: 'gap',
      label: 'Fuite',
      detail: 'Un total reste visible après la révocation.',
    };
  }
  if (expected.kind === 'incomplete' && obtained.kind === 'value') {
    return {
      tone: 'gap',
      label: 'Total à tort',
      detail: 'Une page manque : aucun total définitif ne doit paraître.',
    };
  }
  return {
    tone: 'gap',
    label: 'Écart',
    detail: `Attendu : ${describeExpected(expected)}.`,
  };
}

const alertIcon = html`<svg
  class="glyph"
  viewBox="0 0 16 16"
  aria-hidden="true"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
>
  <path d="M8 2.5 14 13H2z" stroke-linejoin="round" />
  <path d="M8 6.5v3M8 11.25v.01" />
</svg>`;

const lockIcon = html`<svg
  class="glyph"
  viewBox="0 0 16 16"
  aria-hidden="true"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
>
  <rect x="3" y="7" width="10" height="7" rx="1.5" />
  <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
</svg>`;

@customElement('p0-recette')
export class P0Recette extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--affine-text-primary-color);
      font-family: var(--affine-font-family);
      font-size: 14px;
      line-height: calc(1em + 8px);
    }
    * {
      box-sizing: border-box;
    }
    .page {
      max-width: 1200px;
      margin: 0 auto;
      padding: 24px 16px 48px;
      display: grid;
      gap: 16px;
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: "top" "controls" "results" "view" "steps";
    }
    @media (min-width: 1040px) {
      .page {
        padding: 32px 24px 64px;
        grid-template-columns: minmax(0, 1fr) 280px;
        grid-template-areas:
          "top top"
          "controls steps"
          "results steps"
          "view steps";
        align-items: start;
      }
      .steps {
        position: sticky;
        top: 24px;
      }
    }
    .top {
      grid-area: top;
      display: flex;
      flex-wrap: wrap;
      gap: 12px 16px;
      align-items: flex-end;
      justify-content: space-between;
    }
    h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.02em;
      line-height: calc(1em + 8px);
    }
    h2 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }
    p {
      margin: 0;
    }
    .muted {
      color: var(--affine-text-secondary-color);
    }
    .caption {
      font-size: 12px;
      color: var(--affine-text-secondary-color);
    }
    .top-actions {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
    }
    .engine-state {
      font-size: 12px;
      color: var(--affine-text-secondary-color);
      padding: 0 8px;
    }

    /* Controls */
    .controls {
      grid-area: controls;
      display: flex;
      flex-wrap: wrap;
      gap: 16px 24px;
      padding: 12px 16px;
      border: 1px solid var(--affine-border-color);
      border-radius: 8px;
    }
    fieldset {
      border: 0;
      margin: 0;
      padding: 0;
      min-width: 0;
      display: grid;
      gap: 4px;
    }
    legend {
      padding: 0;
      margin-bottom: 4px;
      font-size: 12px;
      color: var(--affine-text-secondary-color);
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .segmented {
      display: inline-flex;
      padding: 2px;
      gap: 2px;
      border-radius: 8px;
      background: var(--affine-background-secondary-color);
    }
    .segmented label {
      position: relative;
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      min-height: 28px;
      padding: 4px 12px;
      border-radius: 4px;
      cursor: pointer;
      white-space: nowrap;
    }
    .segmented label:hover {
      background: var(--affine-hover-color);
    }
    .segmented input {
      position: absolute;
      opacity: 0;
      inset: 0;
      margin: 0;
      cursor: pointer;
    }
    .segmented label:has(input:checked) {
      background: var(--affine-background-primary-color);
      box-shadow: 0 0 0 1px var(--affine-border-color);
      font-weight: 600;
    }
    .segmented label:has(input:focus-visible) {
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: 1px;
    }
    .segmented .sub {
      font-weight: 400;
      font-size: 12px;
      color: var(--affine-text-secondary-color);
      font-variant-numeric: tabular-nums;
    }
    button {
      font: inherit;
      color: inherit;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 32px;
      padding: 0 12px;
      border: 1px solid var(--affine-border-color);
      border-radius: 4px;
      background: transparent;
      cursor: pointer;
      white-space: nowrap;
    }
    button:hover:not(:disabled) {
      background: var(--affine-hover-color);
    }
    button:disabled {
      color: var(--affine-text-disable-color);
      cursor: default;
    }
    button:focus-visible {
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: 2px;
    }
    button[aria-pressed] .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      border: 1.5px solid currentColor;
      flex: none;
    }
    button[aria-pressed="true"] {
      border-color: var(--affine-primary-color);
      background: color-mix(in srgb, var(--affine-primary-color) 10%, transparent);
    }
    button[aria-pressed="true"] .dot {
      background: var(--affine-primary-color);
      border-color: var(--affine-primary-color);
    }
    @media (pointer: coarse) {
      button,
      .segmented label {
        min-height: 44px;
      }
    }

    /* Results */
    .results {
      grid-area: results;
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    }
    .card {
      display: grid;
      gap: 12px;
      align-content: start;
      padding: 16px;
      border: 1px solid var(--affine-border-color);
      border-radius: 8px;
      background: var(--affine-background-primary-color);
    }
    .card[data-selected] {
      box-shadow: inset 0 0 0 1px var(--affine-border-color);
      background: var(--affine-background-secondary-color);
    }
    .card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .who {
      font-weight: 600;
    }
    .who .caption {
      font-weight: 400;
      margin-left: 6px;
    }
    .verdict {
      font-size: 12px;
      font-weight: 600;
      padding: 0 8px;
      border-radius: 4px;
      line-height: 22px;
      color: var(--affine-text-secondary-color);
      background: var(--affine-background-tertiary-color);
    }
    .verdict[data-tone="ok"] {
      color: var(--affine-success-color);
      background: color-mix(in srgb, var(--affine-success-color) 14%, transparent);
    }
    .verdict[data-tone="gap"] {
      color: var(--affine-error-color);
      background: color-mix(in srgb, var(--affine-error-color) 14%, transparent);
    }
    .metric {
      display: grid;
      gap: 2px;
      min-height: 76px;
      align-content: center;
    }
    .metric .value {
      font-family: var(--affine-font-number-family), var(--affine-font-family);
      font-variant-numeric: tabular-nums;
      font-size: 40px;
      font-weight: 600;
      letter-spacing: -0.02em;
      line-height: 48px;
    }
    .metric .state {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 17px;
      font-weight: 600;
      line-height: 28px;
    }
    .glyph {
      width: 16px;
      height: 16px;
      flex: none;
    }
    .state[data-kind="incomplete"] .glyph,
    .state[data-kind="error"] .glyph {
      color: var(--affine-warning-color);
    }
    dl {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 20px;
      margin: 0;
      padding-top: 12px;
      border-top: 1px solid var(--affine-border-color);
    }
    dl div {
      display: grid;
    }
    dt {
      font-size: 12px;
      color: var(--affine-text-secondary-color);
    }
    dd {
      margin: 0;
      font-variant-numeric: tabular-nums;
    }
    .detail[data-tone="gap"] {
      color: var(--affine-error-color);
    }
    .loading {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--affine-text-secondary-color);
      /* Silent for the first 300ms: a fast answer shows no spinner. */
      animation: appear 150ms 300ms both;
    }
    .loading-area {
      display: flex;
      justify-content: center;
      padding: 48px 0;
    }
    @keyframes appear {
      from {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .loading {
        animation-duration: 0s;
      }
    }

    /* View */
    .view {
      grid-area: view;
      border: 1px solid var(--affine-border-color);
      border-radius: 8px;
      min-width: 0;
    }
    .view-head {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      align-items: baseline;
      justify-content: space-between;
      padding: 12px 16px;
    }
    .notice {
      display: flex;
      gap: 8px;
      align-items: flex-start;
      margin: 0 16px 12px;
      padding: 8px 12px;
      border-radius: 4px;
      background: var(--affine-background-secondary-color);
    }
    .notice .glyph {
      margin-top: 3px;
      color: var(--affine-warning-color);
    }
    .scroller {
      overflow-x: auto;
      border-top: 1px solid var(--affine-border-color);
    }
    .scroller:focus-visible {
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -2px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
    }
    th {
      text-align: left;
      font-size: 12px;
      font-weight: 500;
      color: var(--affine-text-secondary-color);
      padding: 6px 12px;
      border-bottom: 1px solid var(--affine-border-color);
      white-space: nowrap;
      position: sticky;
      top: 0;
      background: var(--affine-background-primary-color);
    }
    td {
      padding: 6px 12px;
      border-bottom: 1px solid var(--affine-border-color);
      vertical-align: baseline;
    }
    tbody tr:last-child td {
      border-bottom: 0;
    }
    tbody tr:hover {
      background: var(--affine-hover-color);
    }
    .ref,
    .date {
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
      color: var(--affine-text-secondary-color);
    }
    .ref {
      font-family: var(--affine-font-number-family), var(--affine-font-family);
      font-size: 13px;
    }
    th:first-child,
    td:first-child {
      padding-left: 16px;
    }
    th:last-child,
    td:last-child {
      padding-right: 16px;
    }
    .title {
      min-width: 200px;
    }
    .status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
    }
    .status::before {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--affine-text-disable-color);
    }
    .status[data-status="open"]::before {
      background: var(--affine-primary-color);
    }
    .status[data-status="in-progress"]::before {
      background: var(--affine-processing-color);
    }
    .status[data-status="resolved"]::before {
      background: var(--affine-success-color);
    }
    .status[data-status="closed"] {
      color: var(--affine-text-secondary-color);
    }
    .empty {
      padding: 32px 16px;
      text-align: center;
      color: var(--affine-text-secondary-color);
    }
    .empty strong {
      display: block;
      color: var(--affine-text-primary-color);
      font-weight: 600;
      margin-bottom: 4px;
    }
    .pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 16px;
      padding: 12px 16px;
      border-top: 1px solid var(--affine-border-color);
    }
    .pager .row {
      align-items: center;
    }
    .page-label {
      font-variant-numeric: tabular-nums;
      min-width: 96px;
      text-align: center;
    }

    /* Steps */
    .steps {
      grid-area: steps;
      padding: 16px;
      border-radius: 8px;
      background: var(--affine-background-secondary-color);
    }
    ol {
      margin: 12px 0 0;
      padding: 0;
      list-style: none;
      counter-reset: step;
      display: grid;
      gap: 12px;
    }
    li {
      counter-increment: step;
      display: grid;
      grid-template-columns: 20px 1fr;
      gap: 0 8px;
    }
    li::before {
      content: counter(step);
      grid-row: span 2;
      font-size: 12px;
      font-weight: 600;
      color: var(--affine-text-secondary-color);
      font-variant-numeric: tabular-nums;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  `;

  private readonly _adapter = createP0Adapter();

  private _revision = 0;

  private _rowsTicket = 0;

  @state()
  private accessor _reader: ReaderId = 'lea';

  @state()
  private accessor _openOnly = false;

  @state()
  private accessor _world: BenchWorld = INITIAL_WORLD;

  @state()
  private accessor _page = 0;

  @state()
  private accessor _pageCount = 0;

  @state()
  private accessor _counts: Record<ReaderId, CountResult | Loading> = {
    lea: LOADING,
    sam: LOADING,
  };

  @state()
  private accessor _rows: RowsResult | Loading = LOADING;

  @state()
  private accessor _dark = matchMedia('(prefers-color-scheme: dark)').matches;

  override connectedCallback() {
    super.connectedCallback();
    this._applyTheme();
    this._refresh();
  }

  private _context(reader: ReaderId): ReadingContext {
    return { reader, openOnly: this._openOnly, revision: this._revision };
  }

  /** A new revision: blank every result first, so nothing stale stays on screen. */
  private _refresh() {
    this._revision += 1;
    this._counts = { lea: LOADING, sam: LOADING };
    // Both never reject: each turns a failure into an `error` result.
    READER_IDS.forEach(reader => void this._loadCount(reader));
    void this._loadRows();
  }

  private async _loadCount(reader: ReaderId) {
    const revision = this._revision;
    let result: CountResult;
    try {
      result = await this._adapter.count(this._world, this._context(reader));
    } catch {
      result = { kind: 'error', revision };
    }
    if (revision !== this._revision) return;
    this._counts = { ...this._counts, [reader]: result };
  }

  private readonly _loadRows = async () => {
    this._rowsTicket += 1;
    const ticket = this._rowsTicket;
    this._rows = LOADING;
    let result: RowsResult;
    try {
      result = await this._adapter.rows(
        this._world,
        this._context(this._reader),
        this._page
      );
    } catch {
      result = { kind: 'error' };
    }
    if (ticket !== this._rowsTicket) return;
    this._rows = result;
    this._page = result.kind === 'rows' ? result.page : 0;
    this._pageCount = result.kind === 'rows' ? result.pageCount : 0;
  };

  private _applyTheme() {
    document.documentElement.dataset.theme = this._dark ? 'dark' : 'light';
  }

  private readonly _toggleTheme = () => {
    this._dark = !this._dark;
    this._applyTheme();
  };

  private readonly _onReader = (event: Event) => {
    this._reader = (event.target as HTMLInputElement).value as ReaderId;
    this._page = 0;
    void this._loadRows();
  };

  private readonly _toggleOpen = () => {
    this._openOnly = !this._openOnly;
    this._page = 0;
    this._refresh();
  };

  private _changeWorld(change: Partial<BenchWorld>) {
    this._world = { ...this._world, ...change };
    this._refresh();
  }

  private readonly _toggleClose = () => {
    const closed = new Set(this._world.closed);
    if (!closed.delete(COMMON_OPEN_TICKET)) closed.add(COMMON_OPEN_TICKET);
    this._changeWorld({ closed });
  };

  private readonly _toggleMissing = () => {
    this._changeWorld({ missingPage: !this._world.missingPage });
  };

  private readonly _toggleRevoke = () => {
    const revoked = new Set(this._world.revoked);
    if (!revoked.delete('sam')) revoked.add('sam');
    this._changeWorld({ revoked });
  };

  private readonly _reset = () => {
    this._reader = 'lea';
    this._openOnly = false;
    this._world = INITIAL_WORLD;
    this._page = 0;
    this._refresh();
  };

  private readonly _retry = () => this._refresh();

  private readonly _retryRows = () => void this._loadRows();

  private _goTo(page: number) {
    this._page = page;
    void this._loadRows();
  }

  private readonly _previous = () => this._goTo(this._page - 1);

  private readonly _next = () => this._goTo(this._page + 1);

  private _toggle(label: string, pressed: boolean, onClick: () => void) {
    return html`<button type="button" aria-pressed=${pressed ? 'true' : 'false'} @click=${onClick}>
      <span class="dot" aria-hidden="true"></span>${label}
    </button>`;
  }

  private _renderControls() {
    const revoked = this._world.revoked;
    return html`<section class="controls" aria-label="Réglages de la recette">
      <fieldset>
        <legend>Lire en tant que</legend>
        <div class="segmented">
          ${READER_IDS.map(
            reader =>
              html`<label>
                <input
                  type="radio"
                  name="reader"
                  .value=${reader}
                  .checked=${this._reader === reader}
                  @change=${this._onReader}
                />
                ${READERS[reader].name}
                <span class="sub"
                  >${
                    revoked.has(reader)
                      ? 'accès révoqué'
                      : `${numberFormat.format(READERS[reader].readable)} lisibles`
                  }</span
                >
              </label>`
          )}
        </div>
      </fieldset>
      <fieldset>
        <legend>Filtre de la vue</legend>
        <div class="row">
          ${this._toggle('Statut est « Ouvert »', this._openOnly, this._toggleOpen)}
        </div>
      </fieldset>
      <fieldset>
        <legend>Événements sur la source</legend>
        <div class="row">
          ${this._toggle(
            `Fermer ${COMMON_OPEN_TICKET}`,
            this._world.closed.has(COMMON_OPEN_TICKET),
            this._toggleClose
          )}
          ${this._toggle(
            `Page ${MISSING_PAGE_LABEL} manquante`,
            this._world.missingPage,
            this._toggleMissing
          )}
          ${this._toggle('Révoquer l’accès de Sam', revoked.has('sam'), this._toggleRevoke)}
        </div>
      </fieldset>
    </section>`;
  }

  private _renderMetric(result: CountResult | Loading): TemplateResult {
    return match(result, {
      loading: () =>
        html`<div class="loading">
          ${LoadingIcon({
            size: '20px',
            ringColor: 'var(--affine-border-color)',
            strokeColor: 'var(--affine-primary-color)',
          })}
          Calcul sur la source entière…
        </div>`,
      value: result =>
        html`<p class="value">${numberFormat.format(result.value)}</p>
          <p class="caption">
            ${this._openOnly ? 'fiches ouvertes' : 'fiches lisibles'}, source entière
          </p>`,
      empty: () =>
        html`<p class="value">0</p>
          <p class="caption">Aucune fiche lisible ne correspond.</p>`,
      incomplete: result =>
        html`<p class="state" data-kind="incomplete">${alertIcon} Résultat incomplet</p>
          <p class="caption">
            ${
              result.missingPages.length > 0
                ? `Page ${result.missingPages.map(page => page + 1).join(', ')} de la source non chargée`
                : 'Une page de la source n’a pas été chargée'
            }
            : aucun total définitif.
          </p>`,
      unavailable: () =>
        html`<p class="state">${lockIcon} Contenu indisponible</p>`,
      invalid: () =>
        html`<p class="state" data-kind="error">${alertIcon} Configuration à corriger</p>
          <p class="caption">Une propriété de la mesure ou du filtre a disparu ou changé de type.</p>`,
      error: () =>
        html`<p class="state" data-kind="error">${alertIcon} Le calcul a échoué</p>
          <p class="caption">Rien n’est affiché à la place du résultat.</p>`,
    });
  }

  private _renderCard(reader: ReaderId) {
    const result = this._counts[reader];
    const expected = expectedCount(this._world, reader, this._openOnly);
    const verdict = verdictOf(result, expected);
    const canRetry = result.kind === 'error' || result.kind === 'incomplete';
    return html`<article
      class="card"
      ?data-selected=${this._reader === reader}
      aria-labelledby="who-${reader}"
    >
      <div class="card-head">
        <h2 class="who" id="who-${reader}">
          ${READERS[reader].name}${
            this._reader === reader
              ? html`<span class="caption">lignes affichées</span>`
              : nothing
          }
        </h2>
        <span class="verdict" data-tone=${verdict.tone}>${verdict.label}</span>
      </div>
      <div class="metric">${this._renderMetric(result)}</div>
      <dl>
        <div>
          <dt>Attendu</dt>
          <dd>${describeExpected(expected)}</dd>
        </div>
        ${
          result.kind === 'value' && result.readable !== undefined
            ? html`<div>
                <dt>Lisibles</dt>
                <dd>${numberFormat.format(result.readable)}</dd>
              </div>`
            : nothing
        }
        ${
          result.kind === 'incomplete'
            ? html`<div>
                <dt>Lignes lues</dt>
                <dd>${numberFormat.format(result.loadedRows)}</dd>
              </div>`
            : nothing
        }
        ${
          'revision' in result
            ? html`<div>
                <dt>Révision</dt>
                <dd>${result.revision}</dd>
              </div>`
            : nothing
        }
      </dl>
      ${
        verdict.detail
          ? html`<p class="detail" data-tone=${verdict.tone}>${verdict.detail}</p>`
          : nothing
      }
      ${
        canRetry
          ? html`<div><button type="button" @click=${this._retry}>Réessayer</button></div>`
          : nothing
      }
    </article>`;
  }

  private _renderRange(): string {
    const rows = this._rows;
    if (rows.kind !== 'rows') return '';
    if (rows.rows.length === 0) return 'Aucune ligne';
    const from = rows.page * VIEW_PAGE_SIZE + 1;
    const to = from + rows.rows.length - 1;
    const span = `Lignes ${numberFormat.format(from)}–${numberFormat.format(to)}`;
    return rows.total === null
      ? `${span}, total inconnu`
      : `${span} sur ${numberFormat.format(rows.total)}`;
  }

  private _renderBody(): TemplateResult {
    const rows = this._rows;
    return match(rows, {
      loading: () =>
        html`<div class="loading-area">
          <div class="loading">
            ${LoadingIcon({
              size: '20px',
              ringColor: 'var(--affine-border-color)',
              strokeColor: 'var(--affine-primary-color)',
            })}
            Chargement des lignes…
          </div>
        </div>`,
      unavailable: () =>
        html`<p class="empty"><strong>Contenu indisponible</strong></p>`,
      error: () =>
        html`<div class="empty">
          <strong>Les lignes n’ont pas pu être lues</strong>
          <button type="button" @click=${this._retryRows}>Réessayer</button>
        </div>`,
      rows: rows => {
        if (rows.rows.length === 0) {
          return html`<p class="empty">
            <strong>Aucune ligne</strong>Aucune fiche lisible ne correspond au filtre.
          </p>`;
        }
        return html`<div
          class="scroller"
          tabindex="0"
          role="region"
          aria-label="Lignes de la vue, défilement horizontal"
        >
          <table>
            <caption class="sr-only">
              ${SOURCE_TITLE}, lues par ${READERS[this._reader].name}. ${this._renderRange()}
            </caption>
            <thead>
              <tr>
                <th scope="col">Réf.</th>
                <th scope="col">Titre</th>
                <th scope="col">Statut</th>
                <th scope="col">Équipe</th>
                <th scope="col">Mise à jour</th>
              </tr>
            </thead>
            <tbody>
              ${rows.rows.map(
                ticket =>
                  html`<tr>
                    <td class="ref">${ticket.ref}</td>
                    <td class="title">${ticket.title}</td>
                    <td>
                      <span class="status" data-status=${ticket.status}
                        >${STATUS_LABEL[ticket.status]}</span
                      >
                    </td>
                    <td>${ticket.team}</td>
                    <td class="date">${dateFormat.format(ticket.updatedAt)}</td>
                  </tr>`
              )}
            </tbody>
          </table>
        </div>`;
      },
    });
  }

  private _renderView() {
    const rows = this._rows;
    const readable = rows.kind === 'rows';
    const busy = rows.kind === 'loading';
    return html`<section class="view" aria-labelledby="view-title">
      <div class="view-head">
        <div>
          <h2 id="view-title">Vue Tableau</h2>
          <p class="caption">
            ${
              readable
                ? `${SOURCE_TITLE} · lue par ${READERS[this._reader].name} · ${VIEW_PAGE_SIZE} lignes par page`
                : `Lue par ${READERS[this._reader].name}`
            }
          </p>
        </div>
        <p class="caption" aria-live="polite">${this._renderRange()}</p>
      </div>
      ${
        readable && rows.total === null
          ? html`<p class="notice">
              ${alertIcon}<span
                >Une page de la source n’a pas été chargée : les lignes sont partielles et aucun
                total n’est donné.</span
              >
            </p>`
          : nothing
      }
      ${this._renderBody()}
      <nav class="pager" aria-label="Pages de la vue">
        <p class="caption">
          Le résultat porte sur la source entière : changer de page ne le modifie pas.
        </p>
        <div class="row">
          <button type="button" @click=${this._previous} ?disabled=${busy || this._page === 0}>
            Précédente
          </button>
          <span class="page-label" aria-live="polite"
            >${!readable ? nothing : rows.total === null ? `Page ${rows.page + 1}` : `Page ${rows.page + 1} sur ${rows.pageCount}`}</span
          >
          <button
            type="button"
            @click=${this._next}
            ?disabled=${busy || this._page + 1 >= this._pageCount}
          >
            Suivante
          </button>
        </div>
      </nav>
    </section>`;
  }

  override render() {
    const busy = READER_IDS.some(
      reader => this._counts[reader].kind === 'loading'
    );
    return html`<main class="page">
      <header class="top">
        <div>
          <p class="caption">Banc de recette · prérequis du dashboard</p>
          <h1>P0 · Calculs et droits sur une source</h1>
          <p class="muted">
            ${numberFormat.format(SOURCE_SIZE)} tickets fictifs, aucun dashboard ni nouveau type de
            vue.
          </p>
        </div>
        <div class="top-actions">
          <span class="engine-state">Moteur P0 branché</span>
          <button
            type="button"
            aria-pressed=${this._dark ? 'true' : 'false'}
            @click=${this._toggleTheme}
          >
            <span class="dot" aria-hidden="true"></span>Thème sombre
          </button>
          <button type="button" @click=${this._reset}>Réinitialiser</button>
        </div>
      </header>
      ${this._renderControls()}
      <section
        class="results"
        aria-label="Résultats par lecteur"
        aria-live="polite"
        aria-busy=${busy ? 'true' : 'false'}
      >
        ${READER_IDS.map(reader => this._renderCard(reader))}
      </section>
      ${this._renderView()}
      <aside class="steps" aria-labelledby="steps-title">
        <h2 id="steps-title">Parcours de recette</h2>
        <ol>
          ${STEPS.map(
            ([action, expected]) =>
              html`<li>
                <span>${action}</span>
                <span class="caption">${expected}</span>
              </li>`
          )}
        </ol>
      </aside>
    </main>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'p0-recette': P0Recette;
  }
}

document.body.append(document.createElement('p0-recette'));
