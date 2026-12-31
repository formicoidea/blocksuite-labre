import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { ShadowlessElement } from '@labre/std';
import { css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import type { Group } from '../../../core/group-by/trait.js';
import { STATS_BAR_HEIGHT } from '../consts.js';
import {
  drawnWidth,
  frozenColumn,
  frozenColumnStyle,
  frozenSurface,
} from '../freeze.js';
import type { TableViewUILogic } from '../pc/table-view-ui-logic.js';
import { tableStyle } from '../pc/table-view-style.js';

const styles = css`
  affine-database-column-stats {
    height: ${STATS_BAR_HEIGHT}px;
    display: flex;
  }
`;

export class DataBaseColumnStats extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = styles;

  protected override render() {
    const cols = this.view.properties$.value;
    const frozen = this.tableViewLogic.frozen$.value;
    return html`
      ${
        this.view.readonly$.value
          ? nothing
          : html`<div
            class="${tableStyle.leftToolBarStyle} ${frozen.end ? frozenSurface : ''}"
          ></div>`
      }
      ${repeat(
        cols,
        col => col.id,
        col => {
          return html`<affine-database-column-stats-cell
            class=${frozen.lefts.has(col.id) ? frozenColumn : ''}
            style=${styleMap(frozenColumnStyle(frozen, col.id))}
            .column=${col}
            .width=${drawnWidth(frozen, col)}
            .group=${this.group}
          ></affine-database-column-stats-cell>`;
        }
      )}
    `;
  }

  @property({ attribute: false })
  accessor group: Group | undefined = undefined;

  @property({ attribute: false })
  accessor tableViewLogic!: TableViewUILogic;

  get view() {
    return this.tableViewLogic.view;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-database-column-stats': DataBaseColumnStats;
  }
}
