/**
 * Banc de recette P2 (séries temporelles et « Nouveau relevé »; plan
 * « Dashboard V3 », PRD lot J): a page of its own, opened at
 * /examples/p2-recette/.
 *
 * The chrome under test is the library's own (`affine-database-series-bar`,
 * the « Nouveau relevé » panel, « Suivre dans le temps », the comparison),
 * fed by `engine-adapter.ts`, which plays the host over the real engine. The
 * grid below the bar is the bench's stand-in for the host's table: it reads
 * and writes through the same adapter, never the engine directly.
 *
 * French copy is written here on purpose: a dev bench outside every bundle,
 * not library chrome, so no `com.labre.*` key. The library's own words go
 * through `fr.ts`, as the Labre catalogue would serve them.
 */
import {
  periodText,
  popSeriesSettings,
  type SeriesChrome,
  type SeriesOutcome,
  type SeriesValue,
  seriesEffects,
  shownPeriod,
} from '@labre/affine/blocks/database';
import { effects as menuEffects } from '@labre/affine-components/context-menu';
import { fillPlaceholders } from '@labre/affine-shared/services';
import { effect } from '@preact/signals-core';
import '../../style.css';
import { css, html, LitElement, nothing } from 'lit';
import { customElement, state } from 'lit/decorators.js';

import { createBenchHost } from './engine-adapter.js';
import { PROPERTIES, READERS, type ReaderId, SOURCE_TITLE } from './fixture.js';
import { FR } from './fr.js';

menuEffects();
seriesEffects();

const LOCALE = 'fr-FR';
const READER_IDS: readonly ReaderId[] = ['lea', 'sam'];
const OUTCOME_LABEL: Record<SeriesOutcome['status'], string> = {
  done: 'Fait',
  created: 'Créé',
  existing: 'Déjà présent',
  refused: 'Refusé',
  conflict: 'Conflit de révision',
  failed: 'Échec',
};

const STEPS: readonly (readonly [string, string])[] = [
  [
    'Préremplir, puis « Nouveau relevé »',
    'Le 15 déc. est proposé, 8 fiches conservent Produit, Réf., Prix ; Stock et Commentaire à saisir ; le 8 déc. reste intact',
  ],
  ['Annuler, puis Échap', 'Aucun relevé créé, le focus revient au bouton'],
  [
    '« Créer et saisir »',
    'Le 15 déc. s’affiche, cellules temporelles vides, curseur dans Stock de A',
  ],
  [
    'Relevé précédent jusqu’au 1er, sans cadenas, A : 40 → 42 directement',
    'Le 8 reste à 35 ; « Comparer » avec le 1er : écart −7 au lieu de −5 ; le 0 de B reste visible',
  ],
  [
    'Lire en tant que Sam',
    'Sa position est la sienne ; cadenas sur un relevé antérieur, il compare mais ne saisit ni ne crée ; H n’apparaît nulle part',
  ],
  [
    '« Perdre la prochaine réponse », créer, puis réessayer',
    'Un seul relevé : la relance retrouve celui de la première tentative',
  ],
  [
    '« Création concurrente », puis créer la même date',
    'Le panneau propose d’ouvrir le relevé existant ; un seul relevé',
  ],
  [
    'Réinitialiser, « Suivre dans le temps » en relatif, pas 250 ms',
    'Relevés à 0, 250, 500 ; insérer 400 : ordre conservé, prochaine proposition à 750',
  ],
];

@customElement('p2-recette')
export class P2Recette extends LitElement {
  static override styles = css`
    :host {
      display: block;
      max-width: 1040px;
      margin: 0 auto;
      padding: 24px;
      font-family: var(--affine-font-family);
      color: var(--affine-text-primary-color);
    }
    header {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      align-items: center;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 20px;
      margin: 0;
      flex-basis: 100%;
    }
    .tools {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    button {
      font: inherit;
      min-height: 32px;
      padding: 0 12px;
      border-radius: 4px;
      border: 1px solid var(--affine-border-color);
      background: var(--affine-white);
      color: inherit;
      cursor: pointer;
    }
    button[aria-pressed='true'] {
      background: var(--affine-hover-color);
      border-color: var(--affine-primary-color);
    }
    .db {
      padding: 12px 16px;
      border: 1px solid var(--affine-border-color);
      border-radius: 8px;
      background: var(--affine-background-primary-color);
    }
    .db h2 {
      margin: 0 0 4px;
      font-size: 16px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
    }
    th,
    td {
      text-align: left;
      padding: 4px 8px;
      border-bottom: 1px solid var(--affine-border-color);
    }
    th {
      font-weight: 500;
      color: var(--affine-text-secondary-color);
    }
    td input {
      font: inherit;
      width: 100%;
      min-height: 28px;
      border: 1px solid var(--affine-border-color);
      border-radius: 4px;
      padding: 0 6px;
      background: var(--affine-white);
      color: inherit;
    }
    .muted {
      color: var(--affine-text-secondary-color);
      font-size: 12px;
    }
    .log {
      font-size: 12px;
      color: var(--affine-text-secondary-color);
      min-height: 18px;
    }
    ol {
      font-size: 14px;
      line-height: 22px;
    }
  `;

  private readonly bench = createBenchHost();

  @state()
  accessor revision = 0;

  @state()
  accessor log = '';

  @state()
  accessor dropping = false;

  private readonly chrome: SeriesChrome = {
    host: this.bench.host,
    ref: {
      docId: 'p2',
      blockId: 'stock-block',
      viewId: 'table',
      sourceId: 'stock',
    },
    t: ([key, fallback], params) =>
      fillPlaceholders(FR[key] ?? fallback, params),
    locale: LOCALE,
  };

  private dispose?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    // Any engine state, source or reader change redraws the stand-in grid.
    this.dispose = effect(() => {
      this.bench.series$.value;
      this.bench.source$.value;
      this.bench.reader$.value;
      this.chrome.host.state(this.chrome.ref).value;
      this.revision++;
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.dispose?.();
  }

  private say(what: string, outcome: SeriesOutcome) {
    this.log = `${what} : ${OUTCOME_LABEL[outcome.status]}`;
  }

  private readonly focusFirst = async () => {
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLInputElement>('td input')?.focus();
  };

  private openSettings(anchor: HTMLElement) {
    const series = this.chrome.host.state(this.chrome.ref).peek();
    if (!series) return;
    if (!series.rights.configure) {
      this.log = 'Suivre dans le temps : réservé à qui gère la source';
      return;
    }
    popSeriesSettings(anchor, this.chrome, series, () => {
      this.log = 'Suivi enregistré';
    });
  }

  private renderCell(
    periodId: string,
    rowId: string,
    propertyId: string,
    editable: boolean
  ) {
    const cell = this.bench.cell(periodId, rowId, propertyId);
    if (cell.status !== 'empty' && cell.status !== 'value') {
      return cell.status === 'absent'
        ? html`<span class="muted">N’existait pas</span>`
        : nothing;
    }
    const value = cell.status === 'value' ? cell.value : null;
    const edit = cell.edit
      ? html`<div class="muted">
          corrigé par ${READERS[cell.edit.actorId as ReaderId]?.name ?? '?'}
          le ${new Date(cell.edit.at).toLocaleString(LOCALE)}
        </div>`
      : nothing;
    if (!editable) {
      return html`${
        value === null ? html`<span class="muted">vide</span>` : String(value)
      }${edit}`;
    }
    const numeric =
      PROPERTIES.find(p => p.id === propertyId)?.type === 'number';
    return html`<input
        aria-label=${`${propertyId} ${rowId}`}
        .value=${value === null ? '' : String(value)}
        @change=${(event: Event) => {
          const raw = (event.target as HTMLInputElement).value.trim();
          const typed: SeriesValue = numeric ? Number(raw) : raw;
          const next = raw === '' ? null : typed;
          this.say(
            'Saisie',
            this.bench.write(periodId, rowId, propertyId, next)
          );
        }}
      />${edit}`;
  }

  private renderGrid() {
    const series = this.chrome.host.state(this.chrome.ref).value;
    if (!series?.enabled) {
      if (series?.management?.configured)
        return html`<p class="muted">
          Le suivi est en pause. Ouvrez « Suivre dans le temps » pour retrouver vos relevés.
        </p>`;
      return html`<p class="muted">
        La source n’est pas suivie dans le temps. « Préremplir » ou « Suivre
        dans le temps ».
      </p>`;
    }
    const shown = shownPeriod(series);
    if (!shown) return nothing;
    // Any reading, older ones included: no mode, the host's right alone.
    const editable = series.rights.correct;
    const temporal = new Set(
      series.properties.filter(p => p.temporal).map(p => p.id)
    );
    const rows = this.bench.view();
    return html`<p class="muted">
        Relevé affiché :
        ${periodText(this.chrome.t, LOCALE, shown, series.axis, series.step)}
        · ${rows.length} fiche(s) lisible(s)
      </p>
      <table data-testid="p2-grid">
        <thead>
          <tr>
            ${PROPERTIES.map(p => html`<th scope="col">${p.name}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${rows.map(
            row => html`<tr>
              ${PROPERTIES.map(p =>
                temporal.has(p.id)
                  ? html`<td>
                      ${this.renderCell(shown.id, row.rowId, p.id, editable)}
                    </td>`
                  : html`<td>${String(row.values[p.id] ?? '')}</td>`
              )}
            </tr>`
          )}
        </tbody>
      </table>`;
  }

  override render() {
    const reader = this.bench.reader$.value;
    return html`<header>
        <h1>Banc P2 · Séries temporelles et Nouveau relevé</h1>
        <div class="tools" role="group" aria-label="Lecteur">
          ${READER_IDS.map(
            id => html`<button
              aria-pressed=${id === reader ? 'true' : 'false'}
              @click=${() => {
                this.bench.reader$.value = id;
              }}
            >
              ${READERS[id].name}
            </button>`
          )}
        </div>
        <div class="tools">
          <button
            @click=${() => {
              this.bench.seed();
              this.log = 'Préremplissage : 1er et 8 déc.';
            }}
          >
            Préremplir 1er et 8 déc.
          </button>
          <button
            @click=${() => {
              this.bench.reset();
              this.log = 'Réinitialisé';
            }}
          >
            Réinitialiser
          </button>
          <button
            aria-haspopup="dialog"
            @click=${(event: MouseEvent) =>
              this.openSettings(event.currentTarget as HTMLElement)}
          >
            Paramètres de la vue › Suivre dans le temps
          </button>
          <button
            aria-pressed=${this.dropping ? 'true' : 'false'}
            @click=${() => {
              this.bench.dropNextResponse();
              this.dropping = true;
              this.log = 'La prochaine réponse de création sera perdue';
            }}
          >
            Perdre la prochaine réponse
          </button>
          <button
            @click=${() =>
              this.say('Création concurrente', this.bench.createConcurrently())}
          >
            Création concurrente
          </button>
        </div>
        <p class="log" role="status">${this.log}</p>
      </header>
      <section class="db">
        <h2>${SOURCE_TITLE}</h2>
        <affine-database-series-bar
          .chrome=${this.chrome}
          .onEnter=${this.focusFirst}
        ></affine-database-series-bar>
        ${this.renderGrid()}
      </section>
      <h2>Parcours</h2>
      <ol>
        ${STEPS.map(
          ([gesture, expected]) =>
            html`<li><strong>${gesture}</strong> : ${expected}</li>`
        )}
      </ol>`;
  }
}

document.body.append(document.createElement('p2-recette'));
